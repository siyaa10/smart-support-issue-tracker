# Requirement Traceability Matrix & Checklist
**Project:** AI-Powered Smart Support & Issue Tracking Platform  
**Target:** Production Angular 22 + Node.js/Express + PostgreSQL + Gemini AI  
**Authoritative Source:** Assessment_2.docx (All 6 Pages Covered)  
**Status Rule:** All items remain in `Planned` state until hands-on verification and automated test execution.

---

## 1. Functional Requirements Traceability Matrix

| Req ID | Section & Description | Assessment Spec | Implementation Target | Verification Method | Status |
|---|---|---|---|---|---|
| **FR-D01** | Dashboard: Total Tickets | Display total number of tickets | `TicketStore.totalTicketsCount` computed signal | Unit test + KPI card assertion | Planned |
| **FR-D02** | Dashboard: Status Breakdown | Display open, in-progress, resolved, and closed counts | `TicketStore.statusCounts` computed signal (`open`, `in_progress`, `resolved`, `closed`) | Computed signal tests + KPI metrics card | Planned |
| **FR-D03** | Dashboard: High-Priority & Overdue | Display high-priority and overdue tickets (due_date < now && status != resolved/closed) | `TicketStore.highPriorityTickets` & `TicketStore.overdueTickets` computed signals | Test dates past due + Dashboard Alert widgets | Planned |
| **FR-D04** | Dashboard: Recent Activity | Display recently created or updated tickets | `TicketStore.recentTickets` (slice of last 5 updated tickets) | Test sort by updated_at descending + UI list | Planned |
| **FR-D05** | Dashboard: Status & Priority Stats | Show ticket statistics based on status and priority | Dual-dimension breakdown grid/chips | Matrix rendering test in dashboard | Planned |
| **FR-D06** | Dashboard: Monthly Resolution Summary | Display monthly ticket resolution summary | Aggregation of resolved tickets by month (count, avg resolution hours) | `/api/dashboard/summary` query + Dashboard UI section | Planned |
| **FR-D07** | Dashboard: Graphical Trends | Provide graphical representations of ticket trends | Modern SVG charts (Interactive Donut Chart, Priority Bar Chart) | Visual rendering test + Zero-dependency SVG components | Planned |
| **FR-TM01** | Ticket Management: Create Ticket | Users should be able to create new support tickets | `/tickets/new` route, Reactive Form, `POST /api/tickets` | Form validation test, Store update check, PostgreSQL insert test | Planned |
| **FR-TM02** | Ticket Management: View All Tickets | View all tickets in a structured, polished list | `/tickets` route, tabular view with badges, `@for track ticket.id` | List rendering test + Empty state check | Planned |
| **FR-TM03** | Ticket Management: View Details | View individual ticket details | `/tickets/:id` route, full view with meta, assignee, comments, timeline | Routing test + Deep-link check (`/tickets/:id`) | Planned |
| **FR-TM04** | Ticket Management: Edit Ticket | Edit existing ticket attributes | `/tickets/:id/edit` route, Reactive Form pre-populated | Edit submission + Store immutable update test | Planned |
| **FR-TM05** | Ticket Management: Delete Ticket | Delete tickets with confirmation dialog | Delete action triggering modal + `DELETE /api/tickets/:id` | Cascading delete verification + Immediate list eviction | Planned |
| **FR-TM06** | Ticket Management: Assign Ticket | Assign tickets to team members | Assignee dropdown + `PATCH /api/tickets/:id/assignment` | Assignment activity log generated + Store updated | Planned |
| **FR-TM07** | Ticket Management: Change Status | Change ticket status (Open, In Progress, Resolved, Closed) | Status quick-change dropdown + `PATCH /api/tickets/:id/status` | Status transition check + Activity timeline event | Planned |
| **FR-TM08** | Ticket Management: Set Priority | Set ticket priority (Low, Medium, High, Critical) | Priority selector in create/edit & quick update | Priority badge styling + DB update check | Planned |
| **FR-TM09** | Ticket Data Fields | Must include: title, ID (formatted `TCK-XXXX`), description, category, priority, status, assigned user, created date, updated date, due date | PostgreSQL `tickets` table & TypeScript `Ticket` interface | Schema type audit + Form validation enforcement | Planned |
| **FR-CP01** | Category Management | Predefined categories: Technical Issue, Bug Report, Feature Request, Account Issue, General Support | TypeScript enum/type + PostgreSQL `ticket_category` enum | Category filter & selection tests | Planned |
| **FR-CP02** | Priority Management | Predefined priorities: Low, Medium, High, Critical | TypeScript enum/type + PostgreSQL `ticket_priority` enum | Priority filter & sorting tests | Planned |
| **FR-SF01** | Search: Title or Ticket ID | Search tickets by title or human-readable ticket ID | Store computed search filter with case-insensitive matching | Instant filter test typing `TCK-` or partial title | Planned |
| **FR-SF02** | Filter: Category | Filter tickets by category | Category dropdown filter bound to store | Filter change triggers immediate list re-computation | Planned |
| **FR-SF03** | Filter: Status | Filter tickets by status | Status dropdown filter bound to store | Filter change triggers immediate list re-computation | Planned |
| **FR-SF04** | Filter: Priority | Filter tickets by priority | Priority dropdown filter bound to store | Filter change triggers immediate list re-computation | Planned |
| **FR-SF05** | Filter: Assigned User | Filter tickets by assigned team member | Assignee filter dropdown bound to store | Assignee filter test | Planned |
| **FR-SF06** | Filter: Date Range | Filter tickets by created/due date range (from / to inclusive of full end day) | Date range picker/inputs bound to store | Full end-day boundary inclusion test | Planned |
| **FR-SF07** | Multi-Filter Composition | All active filters compose simultaneously | Single evaluated pipeline in `filteredTickets` computed signal | Multi-filter combinations test | Planned |
| **FR-SF08** | Sort: Date, Priority, Status | Sort tickets by creation date, priority weight, or status | Store sort signal (`field`, `order`) | Asc/Desc toggling tests | Planned |
| **FR-SF09** | Persistent UI State | Current search, filter, and sort values preserved when navigating list -> details -> list | Store holds filter signals; not reset on component destroy | Navigate to ticket detail, press back, verify filters remain | Planned |
| **FR-CT01** | Comments: Add Comment | Add comments to tickets | Comment box on ticket detail + `POST /api/tickets/:id/comments` | Form reset, comment posted, store appended, activity logged | Planned |
| **FR-CT02** | Comments: Conversation History | View conversation history chronologically | Chronological comments thread with author avatar & timestamp | Render test with multiple comments | Planned |
| **FR-CT03** | Timeline: Status Changes | Display ticket status changes in timeline | Activity record with `STATUS_CHANGED`, `old_value`, `new_value` | Status update reflects in timeline without page reload | Planned |
| **FR-CT04** | Timeline: Assignment Changes | Track assignment changes in timeline | Activity record with `ASSIGNMENT_CHANGED`, `old_value`, `new_value` | Reassignment reflects in timeline | Planned |
| **FR-CT05** | Timeline: Complete Activity | Show unified chronological activity timeline for each ticket | Activity list aggregating creations, updates, comments, status, assignments | Timeline component visual test | Planned |
| **FR-AI01** | AI: Dedicated Service | Integrated through a dedicated service with loading, error, and response states | `AiAssistantService` with `WritableSignal<AiState>` | Unit test for idle, loading, success, and error states | Planned |
| **FR-AI02** | AI: Ticket Analysis | Suggest ticket category, priority, and summarize description | Gemini API integration with prompt engineering | AI button in ticket create form auto-fills suggestions | Planned |
| **FR-AI03** | AI: Solution Recommendation | Generate resolution summary & suggest solutions based on issue description | Gemini API endpoint `/api/ai/suggest-solution` | AI Solution panel on ticket detail page | Planned |
| **FR-AI04** | AI: Mock Fallback | Offline / missing key fallback | Rule-based semantic heuristic fallback service in backend | Disconnect network or omit key -> fallback activates seamlessly | Planned |
| **FR-UI01** | Commercial SaaS Polish | Professional, modern SaaS interface with sidebar, KPI cards, badges, and responsive SCSS | Reusable SCSS design system, dark slate sidebar, modern table | Visual inspection against SaaS commercial design criteria | Planned |

---

## 2. Angular Core Technical Requirements

| Req ID | Angular Topic | Specification | Implementation Pattern | Verification Method | Status |
|---|---|---|---|---|---|
| **AR-01** | AI-Assisted Coding | Generate components, services, models, APIs, and tests | Full documentation of prompts, outputs, and revisions | `AI_DEVELOPMENT_LOG.md` entry | Planned |
| **AR-02** | Agentic Coding | AI agent implements complete end-to-end features | Full end-to-end implementation of ticket workflow & timeline | Step-by-step agentic log & git history | Planned |
| **AR-03** | Validating AI Code | Review, test, and correct AI-generated code | Static analysis, TypeScript strict checking, unit tests | Documented bug catches & security reviews | Planned |
| **AR-04** | Angular Signals | Manage ticket state, filters, and dashboard calculations | `signal()`, `computed()`, `untracked()` | Signal reactive graphs, no manual subscription leaks | Planned |
| **AR-05** | Routing & Lazy Loading | Routes for Dashboard, Ticket list, Details, Create, Edit | `routes.ts` with `loadComponent` | Bundle split audit, route transition tests | Planned |
| **AR-06** | Reactive Forms | Ticket creation and editing with robust validation | `FormGroup`, `FormControl`, custom validators, error helpers | Invalid submit tests, touch/dirty error display | Planned |
| **AR-07** | State Management (TicketStore) | Centralized `providedIn: 'root'`, single source of truth | Private writable signals, exposed readonly signals, immutable updates | Store unit tests verifying immutable reference changes | Planned |
| **AR-08** | HTTP & API Integration | Dedicated API service, typed requests, error handling | `TicketApiService` using `HttpClient`, centralized error handler | Network interceptor & error banner tests | Planned |
| **AR-09** | Performance & SSR | OnPush, `@for` with `track`, hybrid rendering/SSR ready | `ChangeDetectionStrategy.OnPush`, `@for (t of list(); track t.id)` | Profiling / SSR server boot check | Planned |
| **AR-10** | Architecture & Code Quality | Feature-based directory layout, models, reusable UI | Clean separation: `core/`, `shared/`, `features/` | Architecture compliance audit | Planned |

---

## 3. Backend & Database Requirements

| Req ID | Requirement | Assessment Spec | Implementation Target | Verification Method | Status |
|---|---|---|---|---|---|
| **BE-01** | Backend Framework | Node.js + Express | Express with TypeScript, CORS, JSON parser | Health check `GET /api/health` returns 200 OK | Planned |
| **BE-02** | Database Storage | Mandatory Persistent PostgreSQL | PostgreSQL schema (`users`, `tickets`, `comments`, `activities`) | SQL migration script + Table foreign key checks | Planned |
| **BE-03** | REST API Suite | 11+ REST endpoints | Full CRUD + PATCH status/assignment + Comments + Summary | Automated API integration tests (curl / supertest) | Planned |
| **BE-04** | AI API Integration | Gemini API endpoint with mock fallback | Google GenAI SDK (`@google/genai`) + Rule engine fallback | AI endpoint response time and schema check | Planned |
| **BE-05** | Data Consistency | Atomic transactions for ticket updates + activity logs | PostgreSQL transactions (`BEGIN`, `COMMIT`, `ROLLBACK`) | Audit log consistency check on status update | Planned |
| **BE-06** | Repeatable Seeding | Idempotent initial seed script | `ON CONFLICT` clauses for users and tickets | Multiple script executions without error or duplication | Planned |
