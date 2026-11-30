# System Architecture & Technical Design Document
**Project:** AI-Powered Smart Support & Issue Tracking Platform  
**Architecture Style:** Modular Clean Architecture (Angular 22 Standalone + Node.js Express REST + PostgreSQL + Gemini AI)  
**Strict Mandate:** PostgreSQL is the sole persistent store. AI feature includes a deterministic mock fallback.

---

## 1. High-Level System Architecture

```
+---------------------------------------------------------------------------------------------------+
|                                        BROWSER / CLIENT                                           |
|                                                                                                   |
|  +---------------------------------------------------------------------------------------------+  |
|  |                           ANGULAR 22 PRODUCTION SAAS FRONTEND                               |  |
|  |                                                                                             |  |
|  |  +--------------------------+  +--------------------------+  +---------------------------+  |  |
|  |  |    DashboardFeature      |  |    TicketListFeature     |  |    TicketDetailFeature    |  |  |
|  |  | (KPIs, SVG Trends, Alert)|  |  (Search, Multi-Filter)  |  |  (Meta, Comments, Log, AI)|  |  |
|  |  +------------+-------------+  +------------+-------------+  +-------------+-------------+  |  |
|  |               |                             |                              |                |  |
|  |               +-----------------------------+------------------------------+                |  |
|  |                                             |                                               |  |
|  |                                             v                                               |  |
|  |                  +------------------------------------------------------+                   |  |
|  |                  |         TicketStore (Angular Signals State)          |                   |  |
|  |                  | - Private Writable Signals (_tickets, _filter, ...)  |                   |  |
|  |                  | - Exposed Readonly Signals (tickets, filter, ...)    |                   |  |
|  |                  | - Computed Signals (filteredTickets, counts, stats)  |                   |  |
|  |                  | - Immutable State Updates (set / update)             |                   |  |
|  |                  +--------------------------+---------------------------+                   |  |
|  |                                             |                                               |  |
|  |                    +------------------------+-------------------------+                     |  |
|  |                    |                                                  |                     |  |
|  |                    v                                                  v                     |  |
|  |         +-----------------------+                         +-----------------------+         |  |
|  |         |   TicketApiService    |                         |  AiAssistantService   |         |  |
|  |         |  (HttpClient REST)    |                         |  (Gemini / Fallback)  |         |  |
|  |         +-----------+-----------+                         +-----------+-----------+         |  |
|  +---------------------|-------------------------------------------------|---------------------+  |
+------------------------|-------------------------------------------------|------------------------+
                         | HTTP JSON                                       | HTTP JSON
                         v                                                 v
+---------------------------------------------------------------------------------------------------+
|                                  NODE.JS & EXPRESS BACKEND (PORT 3000)                            |
|                                                                                                   |
|  +-------------------+  +-------------------+  +-------------------+  +------------------------+  |
|  | TicketController  |  | CommentController |  | DashboardControl. |  |      AiController      |  |
|  +---------+---------+  +---------+---------+  +---------+---------+  +-----------+------------+  |
|            |                      |                      |                        |               |
|            v                      v                      v                        v               |
|  +-----------------------------------------------------------------+  +------------------------+  |
|  |                          TicketService                          |  |     GeminiAiService    |  |
|  |            (PostgreSQL Transactions, Audit Activity Engine)     |  | (API Call + Fallback)  |  |
|  +--------------------------------+--------------------------------+  +-----------+------------+  |
|                                   |                                               |               |
|                                   v                                               v               |
|  +-----------------------------------------------------------------+  +------------------------+  |
|  |                    PostgreSQL Repository Layer                  |  | Google Generative AI   |  |
|  |                 (Parameterized Queries, Connection Pool)        |  |      Gemini API        |  |
|  +--------------------------------+--------------------------------+  +------------------------+  |
+-----------------------------------|---------------------------------------------------------------+
                                    v
                       +-------------------------+
                       |   PostgreSQL Database   |
                       |  (Mandatory Persistence)|
                       +-------------------------+
```

---

## 2. Dashboard Aggregations vs. TicketStore Computed Signals

A critical architectural distinction is maintained between backend aggregations and client-side reactive signals:

```
+-------------------------------------------------+      +-------------------------------------------------+
|          Backend /api/dashboard/summary         |      |           TicketStore Computed Signals          |
+-------------------------------------------------+      +-------------------------------------------------+
| - Aggregates historical metrics                 |      | - Instantaneous reactive UI state               |
| - Computes multi-month ticket resolution trends |      | - Derived real-time from loaded _tickets()      |
| - Calculates average resolution hours per month |      | - Zero-latency status & priority counts         |
| - Provides initial high-level system overview   |      | - Evaluates overdue tickets (due < now & open)  |
| - Ideal for deep reporting & server statistics  |      | - Updates instantly on edit/status/assignment   |
+-------------------------------------------------+      +-------------------------------------------------+
```

### Harmonized Synchronization Strategy:
1. **Full Collection Ingestion:** On application startup or navigation, `TicketStore.loadTickets()` fetches all tickets via `GET /api/tickets` into `_tickets`.
2. **Instant Local Reactivity:** All dashboard summary cards (Total, Open, In Progress, Resolved, Closed, High Priority, Overdue) bind directly to `TicketStore` computed signals (`statusCounts()`, `priorityCounts()`, `overdueTickets()`).
3. **Cross-Page Consistency:** When a user marks a ticket "Resolved" on the ticket details page:
   - `TicketStore.updateTicketStatus()` updates both `_selectedTicket` and the ticket in `_tickets` immutably.
   - The dashboard computed signals recalculate instantly in memory without triggering a network refetch.
   - When navigating back to the dashboard, the "Resolved" count is already incremented and "Overdue" is already updated.
4. **Historical Trend Ingestion:** The dashboard component fetches `GET /api/dashboard/summary` specifically for the monthly resolution summary and historical trend metrics, which are rendered via responsive SVG charts.

---

## 3. Client-Side Search, Filtering & State Persistence

In accordance with the assessment specifications:
1. **Complete Ticket Loading:** All tickets are loaded into the centralized `TicketStore._tickets` signal.
2. **Multi-Criteria Simultaneous Filter:** The `filteredTickets` computed signal evaluates all active criteria in a single unified pipeline:
   - **Text Search:** Matches `ticketCode` or `title` case-insensitively.
   - **Category:** Filters by specific category or 'ALL'.
   - **Status:** Filters by specific status or 'ALL'.
   - **Priority:** Filters by specific priority or 'ALL'.
   - **Assigned User:** Filters by `assignedTo.id` or 'ALL'.
   - **Date Range:** `dateFrom` (inclusive of `00:00:00`) and `dateTo` (inclusive of `23:59:59.999` end-of-day).
   - **Multi-Field Sort:** Dynamically sorts by creation date, priority weight, status weight, or due date in ascending or descending order.
3. **Persistent UI State:** The filter and sort criteria are stored in `TicketStore._filterCriteria`. When a user filters the list, opens ticket `TCK-1004`, and clicks "Back to Tickets", the list remains exactly as filtered without resetting.

---

## 4. TicketStore Architecture & Immutability Rules

```typescript
@Injectable({ providedIn: 'root' })
export class TicketStore {
  private readonly ticketApi = inject(TicketApiService);

  // --- Private Writable Signals ---
  private readonly _tickets = signal<Ticket[]>([]);
  private readonly _selectedTicket = signal<TicketDetail | null>(null);
  private readonly _users = signal<User[]>([]);
  private readonly _filterCriteria = signal<TicketFilterCriteria>(INITIAL_FILTER_CRITERIA);
  private readonly _isLoading = signal<boolean>(false);
  private readonly _error = signal<string | null>(null);

  // --- Exposed Readonly Signals ---
  readonly tickets = this._tickets.asReadonly();
  readonly selectedTicket = this._selectedTicket.asReadonly();
  readonly users = this._users.asReadonly();
  readonly filterCriteria = this._filterCriteria.asReadonly();
  readonly isLoading = this._isLoading.asReadonly();
  readonly error = this._error.asReadonly();

  // --- Computed Derived States ---
  readonly filteredTickets = computed(() => {
    const list = this._tickets();
    const criteria = this._filterCriteria();
    const query = criteria.search.trim().toLowerCase();

    return list
      .filter(t => {
        if (query && !t.title.toLowerCase().includes(query) && !t.ticketCode.toLowerCase().includes(query)) {
          return false;
        }
        if (criteria.category !== 'ALL' && t.category !== criteria.category) return false;
        if (criteria.status !== 'ALL' && t.status !== criteria.status) return false;
        if (criteria.priority !== 'ALL' && t.priority !== criteria.priority) return false;
        if (criteria.assignedToId !== 'ALL' && t.assignedTo?.id !== criteria.assignedToId) return false;
        
        // Full end-date inclusion
        if (criteria.dateFrom && new Date(t.createdAt).getTime() < new Date(criteria.dateFrom).setHours(0,0,0,0)) {
          return false;
        }
        if (criteria.dateTo && new Date(t.createdAt).getTime() > new Date(criteria.dateTo).setHours(23,59,59,999)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => compareTickets(a, b, criteria.sortBy, criteria.sortOrder));
  });

  readonly totalTicketsCount = computed(() => this._tickets().length);
  readonly statusCounts = computed(() => ({
    open: this._tickets().filter(t => t.status === 'Open').length,
    inProgress: this._tickets().filter(t => t.status === 'In Progress').length,
    resolved: this._tickets().filter(t => t.status === 'Resolved').length,
    closed: this._tickets().filter(t => t.status === 'Closed').length,
  }));
  readonly priorityCounts = computed(() => ({
    low: this._tickets().filter(t => t.priority === 'Low').length,
    medium: this._tickets().filter(t => t.priority === 'Medium').length,
    high: this._tickets().filter(t => t.priority === 'High').length,
    critical: this._tickets().filter(t => t.priority === 'Critical').length,
  }));
  readonly highPriorityTickets = computed(() =>
    this._tickets().filter(t => (t.priority === 'High' || t.priority === 'Critical') && t.status !== 'Resolved' && t.status !== 'Closed')
  );
  readonly overdueTickets = computed(() => {
    const now = Date.now();
    return this._tickets().filter(t => new Date(t.dueDate).getTime() < now && t.status !== 'Resolved' && t.status !== 'Closed');
  });
  readonly recentTickets = computed(() =>
    [...this._tickets()].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()).slice(0, 5)
  );

  // --- Immutable Mutation Actions ---
  // createTicket: this._tickets.update(list => [newTicket, ...list])
  // updateTicket: this._tickets.update(list => list.map(t => t.id === id ? updated : t))
  // deleteTicket: this._tickets.update(list => list.filter(t => t.id !== id))
}
```

---

## 5. Modern Angular 22 & SSR Architecture

1. **Angular 22 Standalone Components:** Modular feature architecture with zero NgModules.
2. **OnPush Change Detection Everywhere:** Enforced on every component (`changeDetection: ChangeDetectionStrategy.OnPush`) ensuring optimal performance and fine-grained signal triggering.
3. **Control Flow Syntax:** Strict use of `@for (ticket of filteredTickets(); track ticket.id)` and `@if (isLoading())`.
4. **SSR / Hybrid Rendering:** Configured with `@angular/ssr` and Express server engine (`server.ts`) for lightning-fast initial rendering.
5. **Zero-Dependency SVG Visual Charts:** Handcrafted, scalable SVG charts for status donuts and resolution bars that render instantly on server and client without bundle bloat.

---

## 6. AI Assistant Architecture (Gemini 2.0 Flash + Mock Fallback)

1. **Integrated Service:** `AiAssistantService` exposing reactive status signals (`idle`, `loading`, `success`, `error`).
2. **Dual-Tier Strategy:**
   - Primary: Google Gemini 2.0 Flash via `@google/genai` or official REST endpoints.
   - Fallback: Deterministic rule-based NLP heuristic engine that parses keywords (e.g. "crash", "billing", "database", "login") to suggest realistic categories, priorities, and summaries.
   - Guaranteed Behavior: The UI behaves identically in both cases with zero runtime failures.

---

## 7. Production SaaS UI/UX Design System Specification

The application will be styled to match the visual fidelity and elegance of leading enterprise SaaS products (e.g., Linear, Stripe, GitHub Issues).

### 7.1 Design Tokens & SCSS Architecture
```
frontend/src/styles/
├── _variables.scss      # Colors, typography, shadows, borders, transitions
├── _mixins.scss         # Flexbox, grid, glassmorphism, responsive breakpoints
├── _typography.scss     # Font weights, line heights, letter spacing
├── _components.scss     # Global button, badge, input, card, modal styles
└── styles.scss          # Root imports and global reset
```

### 7.2 Color System
- **Brand Primary:** Deep Indigo (`#4F46E5`), Hover (`#4338CA`), Light Tint (`#EEF2FF`).
- **Neutrals & Surfaces:**
  - Background: Crisp Light Slate (`#F8FAFC`).
  - Surface / Cards: Pure White (`#FFFFFF`) with subtle border (`#E2E8F0`).
  - Sidebar: Deep Obsidian Slate (`#0F172A`) or Modern Off-White (`#FFFFFF`) with sleek border.
  - Text: Primary (`#0F172A`), Secondary (`#475569`), Muted (`#94A3B8`).
- **Semantic Accents:**
  - `Open`: Sky Blue (`#0284C7`, bg: `#F0F9FF`, border: `#BAE6FD`).
  - `In Progress`: Amber (`#D97706`, bg: `#FFFBEB`, border: `#FDE68A`).
  - `Resolved`: Emerald (`#059669`, bg: `#ECFDF5`, border: `#A7F3D0`).
  - `Closed`: Slate (`#475569`, bg: `#F1F5F9`, border: `#CBD5E1`).
  - `Critical Priority`: Rose / Crimson (`#DC2626`, bg: `#FEF2F2`, border: `#FECACA`).
  - `High Priority`: Orange (`#EA580C`, bg: `#FFF7ED`, border: `#FFEDD5`).

### 7.3 Visual Elements & Micro-Interactions
- **App Layout:** Persistent modern sidebar with sleek active navigation pills, sticky top bar with breadcrumb tracking, search bar shortcut, and user avatar.
- **Statistic Cards:** Elevated cards featuring subtle gradient icon containers, crisp numerical metrics, and percentage trend pills.
- **Visual Charts:** Responsive SVG Donut Chart with hover segment highlight, and clean bar distribution charts with clear axis typography.
- **Polished Data Table:** Elegant table header with subtle sorting carats, clean row hover highlights (`background-color: #F8FAFC`), status/priority badges with subtle colored dot indicators, and quick action icons.
- **Activity Timeline:** Vertical chronological timeline with soft line connectors, distinct event type icons (Status, Assignment, Comment), author avatars, and relative time stamps.
- **State Feedback:**
  - *Loading:* Custom animated pulsing skeleton placeholders matching the exact card and table structures.
  - *Empty State:* Clean illustrative SVG icons with descriptive messages and a prominent "Create Ticket" action button.
  - *Error State:* Modern alert banners with retry buttons.
