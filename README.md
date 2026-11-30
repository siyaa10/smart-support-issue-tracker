# AI-Powered Smart Support & Issue Tracking Platform

Full-stack assessment project built with Angular 22, Express, TypeScript and PostgreSQL.

## Prerequisites
- Node.js (LTS)
- npm
- PostgreSQL 18 (or compatible)

## Backend setup
1. Open a terminal in `backend`.
2. Install dependencies: `npm install`.
3. Create `backend/.env` using the example below and set your local PostgreSQL credentials.
4. Create the database `smart_support_db` in PostgreSQL.
5. Run the schema and seed transaction: `npm run db:setup`.
6. Build and start the API: `npm run build` then `npm start`.

Example `backend/.env` (replace values; never commit real secrets):

```env
PORT=3000
PGHOST=127.0.0.1
PGPORT=5433
PGUSER=postgres
PGPASSWORD=YOUR_POSTGRES_PASSWORD
PGDATABASE=smart_support_db
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
```

Health endpoint: `http://localhost:3000/api/health`.

## Frontend setup
1. Open another terminal in `frontend`.
2. Install dependencies: `npm install`.
3. Start development server: `npm start`.
4. Open the local URL printed by Angular CLI (normally `http://localhost:4200`).

Production build: `npm run build`.

## Important
- PostgreSQL is the persistent data store; do not replace it with in-memory data.
- Keep `.env` files private and out of Git. Use `.env.example` with placeholders for sharing.
- Run the backend before using the frontend.
- AI functionality requires a valid Gemini API key; configure it only in the backend environment.

## Assessment documentation
See `IMPLEMENTATION_PLAN.md`, `REQUIREMENT_CHECKLIST.md`, `ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `API_SPECIFICATION.md`, `AI_DEVELOPMENT_LOG.md` and `SUBMISSION_CHECKLIST.md`.
