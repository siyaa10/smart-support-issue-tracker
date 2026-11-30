# REST API Specification
**Project:** AI-Powered Smart Support & Issue Tracking Platform  
**Base URL:** `http://localhost:3000/api`  
**Protocol:** HTTP/1.1 JSON (RESTful)  
**Database Backend:** PostgreSQL (Mandatory Persistent Store)  
**Standard Error Format:** `{ "statusCode": number, "error": string, "message": string, "details"?: any, "timestamp": string }`

---

## 1. Summary of Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Server and PostgreSQL database health check |
| `GET` | `/users` | List all available team members for ticket assignment |
| `GET` | `/tickets` | Retrieve all tickets (joined with reporter and assignee) |
| `GET` | `/tickets/:id` | Retrieve single ticket details with comments and activity timeline |
| `POST` | `/tickets` | Create a new ticket (auto-logs creation activity in transaction) |
| `PUT` | `/tickets/:id` | Update full ticket attributes (logs update activity in transaction) |
| `DELETE` | `/tickets/:id` | Delete a ticket and cascade delete associated records |
| `PATCH` | `/tickets/:id/status` | Update ticket status and record transition event in activity log |
| `PATCH` | `/tickets/:id/assignment` | Update assigned user and record assignment event in activity log |
| `POST` | `/tickets/:id/comments` | Add a comment to ticket conversation history and log activity |
| `GET` | `/dashboard/summary` | Retrieve monthly resolution summaries and historical trend metrics |
| `POST` | `/ai/analyze-ticket` | Gemini AI (with mock fallback): Suggest category, priority, and summary |
| `POST` | `/ai/suggest-solution` | Gemini AI (with mock fallback): Recommend troubleshooting steps & resolution |

---

## 2. Detailed Endpoint Contracts

### 2.1 Health Check
- **`GET /health`**
- **Response `200 OK`**:
```json
{
  "status": "healthy",
  "database": "postgresql-connected",
  "aiService": "available",
  "timestamp": "2026-11-30T10:00:00.000Z"
}
```

---

### 2.2 Users (Team Members)
- **`GET /users`**
- **Response `200 OK`**:
```json
[
  {
    "id": "a1111111-1111-1111-1111-111111111111",
    "email": "sarah.connor@support.com",
    "fullName": "Sarah Connor",
    "role": "Lead",
    "avatarUrl": "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150"
  }
]
```

---

### 2.3 Tickets

#### A. List All Tickets
- **`GET /tickets`**
- **Query Parameters (Supported by API and mirrored in client-side TicketStore filter engine)**:
  - `search` (string, optional): Case-insensitive match on `ticket_code` or `title`
  - `category` (string, optional): Filter by category
  - `status` (string, optional): Filter by status
  - `priority` (string, optional): Filter by priority
  - `assignedToId` (UUID, optional): Filter by assigned user
  - `dateFrom` (ISO date, optional): Filter by `created_at >= dateFrom 00:00:00.000`
  - `dateTo` (ISO date, optional): Filter by `created_at <= dateTo 23:59:59.999` (includes entire end day)
  - `sortBy` (string, optional, default: `created_at`): `created_at`, `priority`, `status`, `due_date`
  - `sortOrder` (string, optional, default: `desc`): `asc`, `desc`
- **Response `200 OK`**:
```json
{
  "total": 12,
  "data": [
    {
      "id": "b98ecff6-7927-458b-bdc7-06891a12d6ff",
      "ticketCode": "TCK-1004",
      "title": "Payment gateway timeout on checkout page",
      "description": "Users report Stripe timeout errors during peak hours.",
      "category": "Bug Report",
      "priority": "Critical",
      "status": "In Progress",
      "reporter": {
        "id": "a1111111-1111-1111-1111-111111111111",
        "fullName": "Sarah Connor",
        "email": "sarah.connor@support.com"
      },
      "assignedTo": {
        "id": "a4444444-4444-4444-4444-444444444444",
        "fullName": "David Kim",
        "email": "david.kim@support.com",
        "avatarUrl": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150"
      },
      "dueDate": "2026-12-02T18:00:00.000Z",
      "createdAt": "2026-11-28T09:15:00.000Z",
      "updatedAt": "2026-11-29T14:22:00.000Z",
      "resolvedAt": null,
      "commentCount": 3
    }
  ]
}
```

#### B. Get Ticket Details
- **`GET /tickets/:id`**
- **Response `200 OK`**:
```json
{
  "id": "b98ecff6-7927-458b-bdc7-06891a12d6ff",
  "ticketCode": "TCK-1004",
  "title": "Payment gateway timeout on checkout page",
  "description": "Users report Stripe timeout errors during peak hours.",
  "category": "Bug Report",
  "priority": "Critical",
  "status": "In Progress",
  "reporter": { "id": "a1111111-1111-1111-1111-111111111111", "fullName": "Sarah Connor", "email": "sarah.connor@support.com" },
  "assignedTo": { "id": "a4444444-4444-4444-4444-444444444444", "fullName": "David Kim", "email": "david.kim@support.com" },
  "dueDate": "2026-12-02T18:00:00.000Z",
  "createdAt": "2026-11-28T09:15:00.000Z",
  "updatedAt": "2026-11-29T14:22:00.000Z",
  "resolvedAt": null,
  "comments": [
    {
      "id": "c1111111-1111-1111-1111-111111111111",
      "ticketId": "b98ecff6-7927-458b-bdc7-06891a12d6ff",
      "content": "Investigated API gateway logs; socket pool was exhausted.",
      "author": { "id": "a4444444-4444-4444-4444-444444444444", "fullName": "David Kim", "avatarUrl": "..." },
      "createdAt": "2026-11-29T10:00:00.000Z"
    }
  ],
  "activities": [
    {
      "id": "act11111-1111-1111-1111-111111111111",
      "ticketId": "b98ecff6-7927-458b-bdc7-06891a12d6ff",
      "actor": { "id": "a1111111-1111-1111-1111-111111111111", "fullName": "Sarah Connor" },
      "actionType": "STATUS_CHANGED",
      "fieldChanged": "status",
      "oldValue": "Open",
      "newValue": "In Progress",
      "createdAt": "2026-11-28T10:30:00.000Z"
    }
  ]
}
```

#### C. Create Ticket
- **`POST /tickets`**
- **Request Body**:
```json
{
  "title": "Database connection pool exhaustion during batch job",
  "description": "Nightly batch runner hits max connections limit and drops queries.",
  "category": "Technical Issue",
  "priority": "High",
  "assignedToId": "a4444444-4444-4444-4444-444444444444",
  "dueDate": "2026-12-05T23:59:59.000Z",
  "reporterId": "a1111111-1111-1111-1111-111111111111"
}
```
- **Response `201 Created`**: Returns created `Ticket` with generated `ticketCode` (`TCK-1013`).

#### D. Update Ticket
- **`PUT /tickets/:id`**
- **Response `200 OK`**: Returns updated `Ticket` object.

#### E. Delete Ticket
- **`DELETE /tickets/:id`**
- **Response `200 OK`**: `{ "success": true, "deletedId": "..." }`

#### F. Quick Status Update
- **`PATCH /tickets/:id/status`**
- **Request Body**: `{ "status": "Resolved", "actorId": "..." }`
- **Response `200 OK`**: Returns updated status, auto-set `resolvedAt`, and logged activity record.

#### G. Quick Assignment Update
- **`PATCH /tickets/:id/assignment`**
- **Request Body**: `{ "assignedToId": "a2222222-2222-2222-2222-222222222222", "actorId": "..." }`
- **Response `200 OK`**: Returns updated assignee and logged assignment activity record.

#### H. Add Ticket Comment
- **`POST /tickets/:id/comments`**
- **Request Body**: `{ "content": "Applied database pool patch to stage server.", "authorId": "..." }`
- **Response `201 Created`**: Returns created comment entity.

---

### 2.4 Dashboard Summary
- **`GET /dashboard/summary`**
- **Purpose**: Provides historical monthly resolution summaries and server-aggregated metrics to complement `TicketStore` real-time computed signals.
- **Response `200 OK`**:
```json
{
  "totalTickets": 48,
  "byStatus": {
    "open": 14,
    "inProgress": 18,
    "resolved": 12,
    "closed": 4
  },
  "byPriority": {
    "low": 6,
    "medium": 20,
    "high": 15,
    "critical": 7
  },
  "highPriorityCount": 22,
  "overdueCount": 5,
  "monthlyResolutionSummary": [
    { "month": "2026-08", "created": 15, "resolved": 14, "avgResolutionHours": 18.5 },
    { "month": "2026-09", "created": 22, "resolved": 20, "avgResolutionHours": 16.2 },
    { "month": "2026-10", "created": 31, "resolved": 28, "avgResolutionHours": 14.1 },
    { "month": "2026-11", "created": 40, "resolved": 35, "avgResolutionHours": 12.8 }
  ]
}
```

---

### 2.5 AI Assistant Endpoints

#### A. Analyze Ticket (Category, Priority, Summary Suggestion)
- **`POST /api/ai/analyze-ticket`**
- **Request Body**: `{ "title": "...", "description": "..." }`
- **Response `200 OK`**:
```json
{
  "suggestedCategory": "Bug Report",
  "suggestedPriority": "Critical",
  "confidence": 0.96,
  "summary": "Stripe webhook crashes with heap out-of-memory during batch processing.",
  "reasoning": "Direct financial impact and application crash affecting transaction finality.",
  "source": "gemini-2.0-flash" // or "heuristic-mock-fallback"
}
```

#### B. Suggest Solution & Resolution Draft
- **`POST /api/ai/suggest-solution`**
- **Request Body**: `{ "ticketId": "...", "title": "...", "description": "...", "category": "..." }`
- **Response `200 OK`**:
```json
{
  "troubleshootingSteps": [
    "Verify stream parsing in express instead of loading 50MB raw body in memory",
    "Implement an asynchronous message queue to decouple webhook ingestion",
    "Increase Node max-old-space-size as a temporary safeguard"
  ],
  "suggestedResolution": "Buffer the incoming webhook payloads directly to an ingestion queue and respond with 200 OK within 200ms.",
  "source": "gemini-2.0-flash"
}
```
