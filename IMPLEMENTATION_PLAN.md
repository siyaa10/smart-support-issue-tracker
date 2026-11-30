# Master Implementation Plan & Execution Roadmap
**Project:** AI-Powered Smart Support & Issue Tracking Platform  
**Target Completion:** Rapid, High-Velocity, Production-Grade Delivery (A Few Hours)  
**Execution Strategy:** Parallel Staged Pipelines, Zero Rework, First-Time-Right Architecture  
**Strict Mandate:** Mandatory persistent PostgreSQL database. Deterministic mock fallback for AI feature only.

---

## 1. Project Overview & Guiding Directives

This project implements a full-stack, enterprise-grade Support and Issue Tracking Platform based on the authoritative `Assessment_2.docx` specification. 

### Critical Execution Rules:
1. **Mandatory Persistent PostgreSQL Database:** All data must originate from and persist to PostgreSQL. No in-memory or SQLite alternatives are permitted for the application layer.
2. **Deterministic AI Mock Fallback:** Google Gemini 2.0 Flash integration with an automated rule-based NLP fallback engine when `GEMINI_API_KEY` is not present or offline.
3. **Signals-First State Architecture:** `TicketStore` as the single source of truth using private writable signals, exposed readonly signals, and computed signals for derived state and client-side filtering.
4. **Persistent UI State:** Search and filter parameters are preserved when navigating between ticket list and details views.
5. **Production Commercial SaaS UI/UX:** High-fidelity, polished styling with a modern sidebar layout, beautiful KPI cards, interactive SVG charts, clean data tables with status/priority badges, and micro-interactions.

---

## 2. Prioritized Implementation Roadmap

```
+---------------------------------------------------------------------------------------------------------------------------------------------------------+
| PHASE 0: Environment, Scaffolding & Design System (25 Mins)                                                                                             |
| Initialize Angular 22 app with SSR + Express backend with PostgreSQL client + Global SCSS design tokens, typography, and layout shell.                 |
+---------------------------------------------------------------------------------------------------------------------------------------------------------+
                                                     |
                                                     v
+---------------------------------------------------------------------------------------------------------------------------------------------------------+
| PHASE 1: PostgreSQL Schema & Backend REST APIs (40 Mins)                                                                                                |
| Idempotent DDL, safe sequence code generator, repeatable seed data, and 13 Express REST endpoints with audit timeline transaction logging.              |
+---------------------------------------------------------------------------------------------------------------------------------------------------------+
                                                     |
                                                     v
+---------------------------------------------------------------------------------------------------------------------------------------------------------+
| PHASE 2: AI Service Integration with Dual-Tier Fallback (20 Mins)                                                                                       |
| Gemini 2.0 Flash integration for ticket classification and solution recommendation + deterministic rule-based heuristic fallback engine.                 |
+---------------------------------------------------------------------------------------------------------------------------------------------------------+
                                                     |
                                                     v
+---------------------------------------------------------------------------------------------------------------------------------------------------------+
| PHASE 3: Frontend Signals Architecture & TicketStore (35 Mins)                                                                                          |
| Centralized TicketStore, private writable signals, readonly exposures, computed KPIs/filters, multi-criteria client-side filter engine, and store tests. |
+---------------------------------------------------------------------------------------------------------------------------------------------------------+
                                                     |
                                                     v
+---------------------------------------------------------------------------------------------------------------------------------------------------------+
| PHASE 4: Core Features - SaaS Dashboard & Polished Ticket Listing (45 Mins)                                                                             |
| Modern dashboard with SVG charts, KPI cards + Ticket list with real-time multi-filter, search, sorting, persistent UI state, and badge styling.         |
+---------------------------------------------------------------------------------------------------------------------------------------------------------+
                                                     |
                                                     v
+---------------------------------------------------------------------------------------------------------------------------------------------------------+
| PHASE 5: Core Features - Ticket Form, Details & Activity Timeline (50 Mins)                                                                             |
| Reactive Forms with validation, AI Smart Suggestion, detail view, comments thread, assignment/status update actions, and audit timeline.                |
+---------------------------------------------------------------------------------------------------------------------------------------------------------+
                                                     |
                                                     v
+---------------------------------------------------------------------------------------------------------------------------------------------------------+
| PHASE 6: Testing, Documentation, Performance & Delivery Validation (25 Mins)                                                                            |
| Unit tests for Store & Services, API verification, README setup guide, Lighthouse performance optimization, and final commit.                           |
+---------------------------------------------------------------------------------------------------------------------------------------------------------+
```

---

## 3. Detailed Work Breakdown Structure (WBS)

### Phase 0: Environment, Scaffolding & Design System
- **Task 0.1: Git Repository & Workspace Setup**
  - *Dependencies:* None
  - *Action:* Initialize git repository with comprehensive `.gitignore`. Create `frontend/` and `backend/` directories.
  - *Expected Output:* Clean repository with git tracking initialized.
  - *Verification:* `git status` executes cleanly.

- **Task 0.2: Backend Project Scaffolding with PostgreSQL**
  - *Dependencies:* Task 0.1
  - *Action:* Initialize Node.js package in `backend/` with TypeScript, `express`, `cors`, `dotenv`, `pg`, `@google/genai`. Configure `tsconfig.json` and build scripts.
  - *Expected Output:* Compilable TypeScript Node.js project.
  - *Verification:* `npm.cmd run build` in `backend/` succeeds.

- **Task 0.3: Frontend Angular 22 Project Scaffolding with SSR & SCSS Design System**
  - *Dependencies:* Task 0.1
  - *Action:* Generate Angular 22 application using Angular CLI with standalone components, SCSS styles, SSR enabled (`@angular/ssr`), and routing. Create global SCSS design tokens (`_variables.scss`, `_mixins.scss`, `_components.scss`) defining the SaaS color palette, typography, shadows, card surfaces, and badge styles.
  - *Expected Output:* Compilable Angular 22 project with a cohesive design system.
  - *Verification:* `ng.cmd build` runs successfully.

---

### Phase 1: PostgreSQL Schema & Backend REST APIs
- **Task 1.1: Idempotent PostgreSQL DDL & Safe Ticket Code Sequence**
  - *Dependencies:* Task 0.2
  - *Action:* Write `backend/src/db/schema.sql` implementing tables (`users`, `tickets`, `ticket_comments`, `ticket_activities`), custom ENUMs (`ticket_category`, `ticket_priority`, `ticket_status`, `user_role`), safe concurrency-proof sequence trigger for `ticket_code` (`TCK-1001`), and automatic `updated_at` / `resolved_at` triggers.
  - *Expected Output:* Repeatable, idempotent SQL migration script.
  - *Verification:* SQL script executes in PostgreSQL without errors.

- **Task 1.2: Repeatable Seeding Script**
  - *Dependencies:* Task 1.1
  - *Action:* Create `backend/src/db/seed.sql` populating 5 diverse team members matching `user_role` enum and 12 rich tickets across all categories, priorities, overdue dates, comments, and activities using idempotent `ON CONFLICT` clauses.
  - *Expected Output:* High-quality realistic seed dataset.
  - *Verification:* Re-running seed script generates zero duplicate records and zero constraint violations.

- **Task 1.3: PostgreSQL Connection Pool & REST Endpoints**
  - *Dependencies:* Task 1.2
  - *Action:* Implement PostgreSQL connection pool (`backend/src/db/pool.ts`) and Express routes:
    - `GET /api/tickets` (fetches all tickets with joined reporter and assignee)
    - `GET /api/tickets/:id` (fetches ticket with full comments and audit activities)
    - `POST /api/tickets` (inserts ticket and logs `CREATED` activity in transaction)
    - `PUT /api/tickets/:id` (updates ticket and logs changes in transaction)
    - `DELETE /api/tickets/:id` (deletes ticket with cascading foreign keys)
    - `PATCH /api/tickets/:id/status` (updates status and logs `STATUS_CHANGED` activity)
    - `PATCH /api/tickets/:id/assignment` (updates assignee and logs `ASSIGNMENT_CHANGED` activity)
    - `POST /api/tickets/:id/comments` (inserts comment and logs `COMMENT_ADDED` activity)
    - `GET /api/users` (retrieves team members)
    - `GET /api/dashboard/summary` (calculates monthly resolution metrics and trends)
    - `GET /api/health`
  - *Expected Output:* Complete 11 REST API endpoints backed by PostgreSQL.
  - *Verification:* Automated API verification tests assert 200/201 responses.

---

### Phase 2: AI Integration Service
- **Task 2.1: Gemini 2.0 Flash Service & Heuristic Fallback Engine**
  - *Dependencies:* Task 0.2
  - *Action:* Implement `backend/src/services/ai.service.ts` integrating Google Generative AI with prompt engineering for:
    1. Ticket classification (`suggestedCategory`, `suggestedPriority`, `summary`, `reasoning`)
    2. Troubleshooting steps & resolution draft
    Build a deterministic rule-based NLP heuristic engine that activates if `GEMINI_API_KEY` is omitted or network is unreachable.
  - *Expected Output:* Dual-tier AI service guaranteeing 100% availability.
  - *Verification:* Test both Gemini live API and simulated fallback modes.

- **Task 2.2: AI Controller Endpoints**
  - *Dependencies:* Task 2.1
  - *Action:* Expose `POST /api/ai/analyze-ticket` and `POST /api/ai/suggest-solution`.
  - *Expected Output:* AI endpoints responding with standardized JSON schema.
  - *Verification:* Test POST with sample issue descriptions; verify category, priority, and summary outputs.

---

### Phase 3: Frontend Signals Architecture & TicketStore
- **Task 3.1: Data Models & API Service Layer**
  - *Dependencies:* Task 0.3
  - *Action:* Define TypeScript interfaces in `frontend/src/app/core/models/` matching the backend contracts. Implement `TicketApiService` using Angular `HttpClient`.
  - *Expected Output:* Strongly-typed API client.
  - *Verification:* TypeScript compilation passes with zero type errors.

- **Task 3.2: Centralized TicketStore Implementation**
  - *Dependencies:* Task 3.1
  - *Action:* Build `TicketStore` (`providedIn: 'root'`) featuring:
    - Private writable signals: `_tickets`, `_selectedTicket`, `_users`, `_filterCriteria`, `_isLoading`, `_error`
    - Exposed readonly signals: `tickets`, `selectedTicket`, `users`, `filterCriteria`, `isLoading`, `error`
    - Computed signals:
      - `filteredTickets`: Multi-criteria client-side filter engine evaluating text search, category, status, priority, assignee, date range (inclusive of full end day), and multi-field sorting.
      - `totalTicketsCount`, `statusCounts`, `priorityCounts`
      - `highPriorityTickets` (High or Critical, not resolved/closed)
      - `overdueTickets` (due_date < now, not resolved/closed)
      - `recentTickets` (last 5 updated)
    - Immutable update actions: `createTicket`, `updateTicket`, `deleteTicket`, `updateTicketStatus`, `updateTicketAssignment`, `addComment`, `setFilter`, `resetFilters`
  - *Expected Output:* Single source of truth state store with persistent filter criteria.
  - *Verification:* Unit test suite verifying signal reactivity and immutable array mutations.

---

### Phase 4: Core Features - SaaS Dashboard & Polished Ticket Listing
- **Task 4.1: Responsive Application Shell & Navigation Layout**
  - *Dependencies:* Task 0.3
  - *Action:* Build modern SaaS navigation shell with a dark slate sidebar, active navigation pills, top bar with breadcrumbs and user avatar, and responsive mobile toggle.
  - *Expected Output:* Polished commercial SaaS application layout.
  - *Verification:* Navigation transitions cleanly between routes without page reload.

- **Task 4.2: Interactive Dashboard Feature**
  - *Dependencies:* Task 3.2, Task 4.1
  - *Action:* Implement `DashboardComponent` consuming `TicketStore` computed signals and backend monthly summary:
    - KPI cards: Total, Open, In Progress, Resolved, Closed with distinct icon backgrounds and typography
    - Alert cards: High-Priority tickets, Overdue tickets with warning accent styling
    - Modern SVG charts: Interactive Status Donut Chart with legend, and Priority Distribution Bar Chart
    - Monthly resolution summary card showing created vs. resolved counts and average resolution hours
    - Recent tickets list with quick-navigation links
  - *Expected Output:* Highly attractive, responsive dashboard updating instantly when tickets change.
  - *Verification:* Modifying a ticket status in the application immediately updates dashboard KPI counters.

- **Task 4.3: Ticket Listing & Persistent Search/Filter Bar**
  - *Dependencies:* Task 3.2, Task 4.1
  - *Action:* Implement `TicketListComponent` and `TicketFilterBarComponent`:
    - Real-time text search (ticket code or title)
    - Dropdowns/chips for category, status, priority, and assignee
    - Date range picker (from / to inclusive of full end date)
    - Sort controls (date, priority, status)
    - Modern `@for (ticket of filteredTickets(); track ticket.id)` list rendering
    - Status badges (Sky, Amber, Emerald, Slate) and Priority badges (Rose dot for Critical, Orange for High)
    - Quick actions: View details, change status dropdown, delete with modal confirmation
    - Persistent UI state: Retaining filter and sort criteria when navigating between views
    - Loading skeletons and clean empty states
  - *Expected Output:* High-performance, visually polished ticket management interface.
  - *Verification:* Filter by 'Critical' and 'Bug Report', inspect a ticket, return to list, and verify filters remain intact.

---

### Phase 5: Core Features - Ticket Form, Details & Activity Timeline
- **Task 5.1: Ticket Form Component (Create & Edit) with AI Smart Suggest**
  - *Dependencies:* Task 3.2, Task 2.2
  - *Action:* Implement `TicketFormComponent` using Reactive Forms:
    - Form controls: Title, Description, Category, Priority, Assignee, Due Date
    - Validation: Required fields, length constraints (title >= 5, description >= 10), due date constraint
    - Clear validation messages with smooth error transitions
    - **AI Smart Assistant Button:** On click, triggers `AiAssistantService.analyzeTicket()` with current title/description to auto-fill Category, Priority, and suggest an executive summary
    - Reusable for both `/tickets/new` and `/tickets/:id/edit`
  - *Expected Output:* Polished form with integrated AI assistance and validation.
  - *Verification:* Test form validation with empty inputs; test AI auto-fill; test submission updating store.

- **Task 5.2: Ticket Detail View & Action Controls**
  - *Dependencies:* Task 3.2
  - *Action:* Implement `TicketDetailComponent`:
    - Full ticket metadata display (Ticket Code, Title, Description, Category, Priority, Status, Assignee, Dates)
    - Quick-action controls: Change Status dropdown, Reassign Team Member dropdown, Edit button, Delete button
  - *Expected Output:* Comprehensive ticket detail hub.
  - *Verification:* Changing status updates ticket header immediately and synchronizes across store.

- **Task 5.3: Comments Thread, Activity Timeline & AI Solution Recommender**
  - *Dependencies:* Task 5.2
  - *Action:* Implement:
    - `CommentThreadComponent`: Chronological comment history, author avatars, timestamps, and comment input form
    - `ActivityTimelineComponent`: Chronological audit log showing ticket creation, status changes (`old_value` -> `new_value`), assignment transitions, and comment timestamps
    - **AI Solution Recommender Panel:** Action button generating troubleshooting steps and draft resolution notes based on the ticket description
  - *Expected Output:* Complete collaboration and audit tracking system.
  - *Verification:* Post a comment, reassign ticket; confirm new entries appear immediately in conversation history and activity timeline.

---

### Phase 6: Testing, Documentation & Final Verification
- **Task 6.1: Unit Tests for TicketStore & Services**
  - *Dependencies:* Phase 3, Phase 4, Phase 5
  - *Action:* Write tests in `ticket.store.spec.ts` testing computed signals, immutability, filter operations, overdue calculations, and API handling.
  - *Expected Output:* Passing test suite.
  - *Verification:* `npm.cmd test` passes.

- **Task 6.2: README & Evaluation Documentation**
  - *Dependencies:* All phases
  - *Action:* Create comprehensive `README.md` containing architecture overview, prerequisites, PostgreSQL setup instructions, API reference, demo script, and verification commands.
  - *Expected Output:* Clear, beginner-friendly documentation.
  - *Verification:* Documentation reviewed against `SUBMISSION_CHECKLIST.md`.

- **Task 6.3: End-to-End Walkthrough & Git Commit Milestones**
  - *Dependencies:* All tasks
  - *Action:* Perform end-to-end verification of all assessment requirements; verify build passes; create clean, atomic git commits documenting each stage.
  - *Expected Output:* Production-ready, fully compliant project submission.
  - *Verification:* All items in `REQUIREMENT_CHECKLIST.md` verified.
