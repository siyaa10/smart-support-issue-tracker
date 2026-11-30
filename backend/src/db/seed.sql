-- Idempotent PostgreSQL Seed Data for Smart Support & Issue Tracking Platform

-- 1. Seed Users (5 Team Members)
INSERT INTO users (id, email, full_name, role, avatar_url, created_at)
VALUES 
  ('a1111111-1111-1111-1111-111111111111', 'sarah.connor@support.com', 'Sarah Connor', 'Lead', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150', '2026-08-01 09:00:00+00'),
  ('a2222222-2222-2222-2222-222222222222', 'alex.miller@support.com', 'Alex Miller', 'Agent', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150', '2026-08-01 09:00:00+00'),
  ('a3333333-3333-3333-3333-333333333333', 'elena.rostova@support.com', 'Elena Rostova', 'Agent', 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150', '2026-08-01 09:00:00+00'),
  ('a4444444-4444-4444-4444-444444444444', 'david.kim@support.com', 'David Kim', 'Agent', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', '2026-08-01 09:00:00+00'),
  ('a5555555-5555-5555-5555-555555555555', 'maria.garcia@support.com', 'Maria Garcia', 'Admin', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150', '2026-08-01 09:00:00+00')
ON CONFLICT (email) DO NOTHING;

-- 2. Seed Tickets (12 Rich Diverse Tickets)
-- We insert tickets with explicit IDs so related comments and activities reference them idempotently.

INSERT INTO tickets (id, ticket_code, title, description, category, priority, status, reporter_id, assigned_to_id, due_date, created_at, updated_at, resolved_at)
VALUES
  -- Ticket 1: Critical Bug - In Progress (Payment gateway)
  ('b1111111-1111-1111-1111-111111111101', 'TCK-1001', 
   'Stripe payment gateway timeout during checkout peak', 
   'Customers report 504 Gateway Timeout errors when attempting card checkouts during peak evening traffic. Cart sessions are abandoned without charge.', 
   'Bug Report', 'Critical', 'In Progress', 
   'a1111111-1111-1111-1111-111111111111', 'a4444444-4444-4444-4444-444444444444', 
   '2026-12-05 18:00:00+00', '2026-11-28 09:15:00+00', '2026-11-30 08:30:00+00', NULL),

  -- Ticket 2: High Priority Technical Issue - Overdue! (Due 2 days ago, Open)
  ('b1111111-1111-1111-1111-111111111102', 'TCK-1002', 
   'PostgreSQL replica lag exceeding 15 minutes in US-East', 
   'Read-replica synchronization latency has spiked above 900 seconds. Read traffic is receiving stale state on inventory queries.', 
   'Technical Issue', 'High', 'Open', 
   'a5555555-5555-5555-5555-555555555555', 'a4444444-4444-4444-4444-444444444444', 
   '2026-11-27 12:00:00+00', '2026-11-25 10:00:00+00', '2026-11-25 10:00:00+00', NULL),

  -- Ticket 3: Medium Priority Feature Request - Open
  ('b1111111-1111-1111-1111-111111111103', 'TCK-1003', 
   'Add dark mode toggle to user portal settings', 
   'Enterprise clients request system-preferred dark theme support to reduce eye strain during prolonged monitoring sessions.', 
   'Feature Request', 'Medium', 'Open', 
   'a2222222-2222-2222-2222-222222222222', 'a3333333-3333-3333-3333-333333333333', 
   '2026-12-15 18:00:00+00', '2026-11-29 14:00:00+00', '2026-11-29 14:00:00+00', NULL),

  -- Ticket 4: Critical Account Issue - Overdue! (In Progress, Due yesterday)
  ('b1111111-1111-1111-1111-111111111104', 'TCK-1004', 
   'SAML SSO certificate expiry locking out enterprise tenant', 
   'Acme Corp tenant admins cannot log in via Okta SAML IDP due to expired x509 metadata signature certificate.', 
   'Account Issue', 'Critical', 'In Progress', 
   'a1111111-1111-1111-1111-111111111111', 'a2222222-2222-2222-2222-222222222222', 
   '2026-11-29 09:00:00+00', '2026-11-28 11:00:00+00', '2026-11-29 16:00:00+00', NULL),

  -- Ticket 5: Resolved Bug Report (Resolved today)
  ('b1111111-1111-1111-1111-111111111105', 'TCK-1005', 
   'CSV export truncating special characters in customer names', 
   'Reports exported in CSV format were mangling UTF-8 accented characters like é, ñ, and ü due to missing BOM header.', 
   'Bug Report', 'Low', 'Resolved', 
   'a3333333-3333-3333-3333-333333333333', 'a3333333-3333-3333-3333-333333333333', 
   '2026-11-30 17:00:00+00', '2026-11-26 09:00:00+00', '2026-11-30 10:15:00+00', '2026-11-30 10:15:00+00'),

  -- Ticket 6: Closed General Support (Historical October resolution)
  ('b1111111-1111-1111-1111-111111111106', 'TCK-1006', 
   'Inquiry regarding GDPR data retention policy', 
   'Customer requested official documentation on automated data deletion cycles for inactive accounts.', 
   'General Support', 'Low', 'Closed', 
   'a5555555-5555-5555-5555-555555555555', 'a5555555-5555-5555-5555-555555555555', 
   '2026-10-25 18:00:00+00', '2026-10-20 11:00:00+00', '2026-10-22 15:30:00+00', '2026-10-22 15:30:00+00'),

  -- Ticket 7: Resolved Technical Issue (Historical September resolution)
  ('b1111111-1111-1111-1111-111111111107', 'TCK-1007', 
   'Redis cache eviction policy causing sudden session invalidation', 
   'Sessions were prematurely dropped when memory reached maxmemory limit due to allkeys-lru eviction strategy.', 
   'Technical Issue', 'High', 'Resolved', 
   'a4444444-4444-4444-4444-444444444444', 'a4444444-4444-4444-4444-444444444444', 
   '2026-09-20 18:00:00+00', '2026-09-18 08:30:00+00', '2026-09-19 14:00:00+00', '2026-09-19 14:00:00+00'),

  -- Ticket 8: Resolved Bug Report (Historical August resolution)
  ('b1111111-1111-1111-1111-111111111108', 'TCK-1008', 
   'Mobile layout overlapping action buttons on viewport < 380px', 
   'Action bar on iPhone SE 1st gen overlaps the footer navigation menu making submit unclickable.', 
   'Bug Report', 'Medium', 'Resolved', 
   'a3333333-3333-3333-3333-333333333333', 'a3333333-3333-3333-3333-333333333333', 
   '2026-08-25 18:00:00+00', '2026-08-22 10:00:00+00', '2026-08-24 16:45:00+00', '2026-08-24 16:45:00+00'),

  -- Ticket 9: High Priority Feature Request - In Progress
  ('b1111111-1111-1111-1111-111111111109', 'TCK-1009', 
   'Automated Slack webhook notifications on high-severity tickets', 
   'DevOps team requests real-time webhook broadcasts to #alerts-p1 channel whenever a Critical or High ticket is logged.', 
   'Feature Request', 'High', 'In Progress', 
   'a1111111-1111-1111-1111-111111111111', 'a2222222-2222-2222-2222-222222222222', 
   '2026-12-08 18:00:00+00', '2026-11-27 15:00:00+00', '2026-11-30 09:10:00+00', NULL),

  -- Ticket 10: Medium General Support - Open
  ('b1111111-1111-1111-1111-111111111110', 'TCK-1010', 
   'Webhook signature verification guide and sample code request', 
   'Developer partner needs reference implementations in Python and Node.js for verifying HMAC-SHA256 signatures.', 
   'General Support', 'Medium', 'Open', 
   'a2222222-2222-2222-2222-222222222222', 'a5555555-5555-5555-5555-555555555555', 
   '2026-12-10 18:00:00+00', '2026-11-29 11:00:00+00', '2026-11-29 11:00:00+00', NULL),

  -- Ticket 11: Low Priority Technical Issue - Open
  ('b1111111-1111-1111-1111-111111111111', 'TCK-1011', 
   'Optimize static asset caching headers on CDN', 
   'Static SVG icons and web fonts currently have Cache-Control max-age set to 1 hour instead of 1 year.', 
   'Technical Issue', 'Low', 'Open', 
   'a4444444-4444-4444-4444-444444444444', 'a4444444-4444-4444-4444-444444444444', 
   '2026-12-20 18:00:00+00', '2026-11-29 16:30:00+00', '2026-11-29 16:30:00+00', NULL),

  -- Ticket 12: Account Issue - Resolved
  ('b1111111-1111-1111-1111-111111111112', 'TCK-1012', 
   'Billing contact email address change for invoice routing', 
   'Finance department requested updating AP billing address from finance-old@client.com to invoices@client.com.', 
   'Account Issue', 'Low', 'Resolved', 
   'a5555555-5555-5555-5555-555555555555', 'a5555555-5555-5555-5555-555555555555', 
   '2026-11-28 18:00:00+00', '2026-11-27 13:00:00+00', '2026-11-28 14:00:00+00', '2026-11-28 14:00:00+00')
ON CONFLICT (id) DO NOTHING;

-- Safely set ticket_seq to the highest existing ticket code or at least 1012
SELECT setval('ticket_seq', (SELECT GREATEST(1012, COALESCE(MAX(SUBSTRING(ticket_code FROM 5)::integer), 1012)) FROM tickets), true);

-- 3. Seed Comments
INSERT INTO ticket_comments (id, ticket_id, author_id, content, created_at)
VALUES
  ('c1111111-1111-1111-1111-111111111101', 'b1111111-1111-1111-1111-111111111101', 'a1111111-1111-1111-1111-111111111111', 
   'Investigated API gateway access logs; socket pool connection timeout observed between reverse proxy and Stripe egress.', '2026-11-28 10:00:00+00'),
  ('c1111111-1111-1111-1111-111111111102', 'b1111111-1111-1111-1111-111111111101', 'a4444444-4444-4444-4444-444444444444', 
   'Patch prepared to increase keep-alive pool and enable retry with exponential jitter.', '2026-11-29 11:30:00+00'),
  ('c1111111-1111-1111-1111-111111111103', 'b1111111-1111-1111-1111-111111111102', 'a4444444-4444-4444-4444-444444444444', 
   'Replication thread stalled on heavy batch migration lock in table customer_events.', '2026-11-25 14:00:00+00'),
  ('c1111111-1111-1111-1111-111111111104', 'b1111111-1111-1111-1111-111111111104', 'a2222222-2222-2222-2222-222222222222', 
   'New metadata certificate received from tenant admin. Ready to apply on stage IDP.', '2026-11-29 15:45:00+00')
ON CONFLICT (id) DO NOTHING;

-- 4. Seed Activity Timeline Entries
INSERT INTO ticket_activities (id, ticket_id, actor_id, action_type, field_changed, old_value, new_value, created_at)
VALUES
  ('d1111111-1111-1111-1111-111111111101', 'b1111111-1111-1111-1111-111111111101', 'a1111111-1111-1111-1111-111111111111', 
   'CREATED', NULL, NULL, 'Ticket created', '2026-11-28 09:15:00+00'),
  ('d1111111-1111-1111-1111-111111111102', 'b1111111-1111-1111-1111-111111111101', 'a1111111-1111-1111-1111-111111111111', 
   'ASSIGNMENT_CHANGED', 'assigned_to', 'Unassigned', 'David Kim', '2026-11-28 09:30:00+00'),
  ('d1111111-1111-1111-1111-111111111103', 'b1111111-1111-1111-1111-111111111101', 'a4444444-4444-4444-4444-444444444444', 
   'STATUS_CHANGED', 'status', 'Open', 'In Progress', '2026-11-28 10:05:00+00'),
  ('d1111111-1111-1111-1111-111111111104', 'b1111111-1111-1111-1111-111111111101', 'a4444444-4444-4444-4444-444444444444', 
   'COMMENT_ADDED', 'comment', NULL, 'Comment posted by David Kim', '2026-11-29 11:30:00+00'),
  ('d1111111-1111-1111-1111-111111111105', 'b1111111-1111-1111-1111-111111111105', 'a3333333-3333-3333-3333-333333333333', 
   'STATUS_CHANGED', 'status', 'In Progress', 'Resolved', '2026-11-30 10:15:00+00')
ON CONFLICT (id) DO NOTHING;
