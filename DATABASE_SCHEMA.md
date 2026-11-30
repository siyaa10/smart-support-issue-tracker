# PostgreSQL Database Schema & Relationship Specification
**Project:** AI-Powered Smart Support & Issue Tracking Platform  
**Database System:** PostgreSQL (Mandatory Persistent Database - Target PostgreSQL 18)  
**Strict Requirement:** PostgreSQL is the sole persistent store. No SQLite or in-memory alternatives are permitted.

---

## 1. Entity-Relationship Overview

```
 +--------------------+       +-------------------------+       +-------------------------+
 |       users        |       |         tickets         |       |     ticket_comments     |
 +--------------------+       +-------------------------+       +-------------------------+
 | id (PK, UUID)      |1     *| id (PK, UUID)           |1     *| id (PK, UUID)           |
 | email (UNIQUE)     |<------| ticket_code (UNIQUE)    |<------| ticket_id (FK)          |
 | full_name          |       | title                   |       | author_id (FK) -------->| users.id
 | role (ENUM)        |       | description             |       | content                 |
 | avatar_url         |1     *| category (ENUM)         |       | created_at              |
 | created_at         |<------| priority (ENUM)         |       +-------------------------+
 +--------------------+       | status (ENUM)           |
          ^                   | reporter_id (FK)        |
          |                   | assigned_to_id (FK,NULL)|
          |                   | due_date (TIMESTAMPTZ)  |
          |                   | created_at              |
          |                   | updated_at              |
          |                   | resolved_at (NULL)      |
          |                   +-------------------------+
          |                                | 1
          |                                |
          |                                v *
          |                   +-------------------------+
          |                   |    ticket_activities    |
          |                   +-------------------------+
          |                   | id (PK, UUID)           |
          |                   | ticket_id (FK)          |
          +-------------------| actor_id (FK, NULL)     |
                              | action_type (VARCHAR)   |
                              | field_changed (VARCHAR) |
                              | old_value (TEXT)        |
                              | new_value (TEXT)        |
                              | created_at              |
                              +-------------------------+
```

---

## 2. Table Definitions & DDL Scripts (Repeatable & Idempotent)

### A. Custom Enums & Types
```sql
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ticket_category') THEN
        CREATE TYPE ticket_category AS ENUM (
            'Technical Issue',
            'Bug Report',
            'Feature Request',
            'Account Issue',
            'General Support'
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ticket_priority') THEN
        CREATE TYPE ticket_priority AS ENUM (
            'Low',
            'Medium',
            'High',
            'Critical'
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ticket_status') THEN
        CREATE TYPE ticket_status AS ENUM (
            'Open',
            'In Progress',
            'Resolved',
            'Closed'
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
        CREATE TYPE user_role AS ENUM (
            'Admin',
            'Lead',
            'Agent',
            'User'
        );
    END IF;
END $$;
```

### B. Table: `users`
Represents support agents, team leads, administrators, and ticket reporters. All seeded user roles map precisely to the `user_role` enum.
```sql
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL UNIQUE,
    full_name VARCHAR(150) NOT NULL,
    role user_role NOT NULL DEFAULT 'Agent',
    avatar_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
```

### C. Safe Ticket Code Sequence & Generation
To guarantee safe, concurrency-proof, non-colliding ticket identifiers (`TCK-1001`), an atomic sequence is paired with an idempotent insert trigger:
```sql
CREATE SEQUENCE IF NOT EXISTS ticket_seq START WITH 1001 INCREMENT BY 1;

CREATE OR REPLACE FUNCTION generate_ticket_code()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.ticket_code IS NULL OR trim(NEW.ticket_code) = '' THEN
    NEW.ticket_code = 'TCK-' || nextval('ticket_seq');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

### D. Table: `tickets`
Central ticket entity.
```sql
CREATE TABLE IF NOT EXISTS tickets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_code VARCHAR(30) NOT NULL UNIQUE,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    category ticket_category NOT NULL,
    priority ticket_priority NOT NULL DEFAULT 'Medium',
    status ticket_status NOT NULL DEFAULT 'Open',
    reporter_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    assigned_to_id UUID REFERENCES users(id) ON DELETE SET NULL,
    due_date TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMPTZ,
    
    CONSTRAINT chk_title_length CHECK (char_length(trim(title)) >= 5)
);

-- Triggers for Safe Generation & Timestamp Automation
DROP TRIGGER IF EXISTS trg_set_ticket_code ON tickets;
CREATE TRIGGER trg_set_ticket_code
BEFORE INSERT ON tickets
FOR EACH ROW
EXECUTE FUNCTION generate_ticket_code();

-- Performance Indexes for Search & Filter Queries
CREATE INDEX IF NOT EXISTS idx_tickets_status ON tickets(status);
CREATE INDEX IF NOT EXISTS idx_tickets_priority ON tickets(priority);
CREATE INDEX IF NOT EXISTS idx_tickets_category ON tickets(category);
CREATE INDEX IF NOT EXISTS idx_tickets_assigned_to ON tickets(assigned_to_id);
CREATE INDEX IF NOT EXISTS idx_tickets_created_at ON tickets(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tickets_due_date ON tickets(due_date);
CREATE INDEX IF NOT EXISTS idx_tickets_code_title ON tickets(ticket_code, title);
CREATE INDEX IF NOT EXISTS idx_tickets_fts ON tickets USING gin(to_tsvector('english', title || ' ' || description));
```

### E. Table: `ticket_comments`
Chronological discussion history per ticket.
```sql
CREATE TABLE IF NOT EXISTS ticket_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_id UUID NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    author_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_comment_not_empty CHECK (char_length(trim(content)) > 0)
);

CREATE INDEX IF NOT EXISTS idx_comments_ticket_id ON ticket_comments(ticket_id, created_at ASC);
```

### F. Table: `ticket_activities`
Immutable audit log tracking all changes (status, assignments, creation, edits, comments).
```sql
CREATE TABLE IF NOT EXISTS ticket_activities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_id UUID NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action_type VARCHAR(50) NOT NULL, 
    -- 'CREATED', 'STATUS_CHANGED', 'ASSIGNMENT_CHANGED', 'PRIORITY_CHANGED', 'COMMENT_ADDED', 'DETAILS_UPDATED'
    field_changed VARCHAR(50),
    old_value TEXT,
    new_value TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_activities_ticket_id ON ticket_activities(ticket_id, created_at DESC);
```

---

## 3. Database Triggers & Automations

### A. Automatic `updated_at` Refresh
```sql
CREATE OR REPLACE FUNCTION trigger_set_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_tickets_timestamp ON tickets;
CREATE TRIGGER set_tickets_timestamp
BEFORE UPDATE ON tickets
FOR EACH ROW
EXECUTE FUNCTION trigger_set_timestamp();

DROP TRIGGER IF EXISTS set_users_timestamp ON users;
CREATE TRIGGER set_users_timestamp
BEFORE UPDATE ON users
FOR EACH ROW
EXECUTE FUNCTION trigger_set_timestamp();
```

### B. Auto-Management of `resolved_at`
```sql
CREATE OR REPLACE FUNCTION check_resolution_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status IN ('Resolved', 'Closed') AND (OLD.status IS NULL OR OLD.status NOT IN ('Resolved', 'Closed')) THEN
    NEW.resolved_at = NOW();
  ELSIF NEW.status NOT IN ('Resolved', 'Closed') THEN
    NEW.resolved_at = NULL;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_ticket_resolved_at ON tickets;
CREATE TRIGGER set_ticket_resolved_at
BEFORE UPDATE ON tickets
FOR EACH ROW
EXECUTE FUNCTION check_resolution_timestamp();
```

---

## 4. Date Filtering & Overdue Rules

1. **Date Range Inclusivity:**
   When filtering by date range:
   - `dateFrom`: Inclusive of `00:00:00.000` (e.g., `created_at >= '2026-11-01 00:00:00.000+00'`).
   - `dateTo`: Inclusive of the full end date up to `23:59:59.999` (e.g., `created_at <= '2026-11-30 23:59:59.999+00'`).
2. **Overdue Criteria:**
   A ticket is strictly overdue if and only if:
   $$\text{due\_date} < \text{NOW}() \quad \text{AND} \quad \text{status} \notin ('\text{Resolved}', '\text{Closed}')$$
   Tickets marked as `Resolved` or `Closed` are **strictly excluded** from overdue alerts and counts regardless of their historical due date.

---

## 5. Repeatable & Idempotent Seeding Specification

The seeding script uses `ON CONFLICT (email) DO NOTHING` for users and checks for existing ticket codes before insertion, making the seeding completely safe to execute repeatedly without duplicating records or breaking foreign key references:

```sql
-- 1. Seed Team Members (5 Diverse Users)
INSERT INTO users (id, email, full_name, role, avatar_url)
VALUES 
  ('a1111111-1111-1111-1111-111111111111', 'sarah.connor@support.com', 'Sarah Connor', 'Lead', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150'),
  ('a2222222-2222-2222-2222-222222222222', 'alex.miller@support.com', 'Alex Miller', 'Agent', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'),
  ('a3333333-3333-3333-3333-333333333333', 'elena.rostova@support.com', 'Elena Rostova', 'Agent', 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150'),
  ('a4444444-4444-4444-4444-444444444444', 'david.kim@support.com', 'David Kim', 'Agent', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150'),
  ('a5555555-5555-5555-5555-555555555555', 'maria.garcia@support.com', 'Maria Garcia', 'Admin', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150')
ON CONFLICT (email) DO NOTHING;
```
Seeding for tickets, comments, and activities follows the same idempotent pattern using fixed UUIDs and safety checks.
