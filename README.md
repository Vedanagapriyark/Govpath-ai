# GovPath AI — Indian Government Examination Guidance Platform
link: https://govpath-ai.ai.studio/

GovPath AI is a full-stack web platform designed to help Indian citizens discover government examinations across **All India**, all **28 States**, and all **8 Union Territories**, evaluate eligibility with category-based age relaxations, follow step-by-step official portal application guides, and ask questions through a multilingual Gemini AI assistant.

## Architecture & Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4 (Light & Dark themes), Lucide icons, Fraunces + Plus Jakarta Sans + JetBrains Mono typography
- **Backend**: Node.js + Express REST API (`server.ts`) with Zod input validation, rate limiting, and in-memory Bearer token verification
- **Database**: Cloud SQL for PostgreSQL + Drizzle ORM (`src/db/schema.ts`, `src/db/index.ts`, `src/db/repository.ts`)
- **Authentication**: Firebase Google Sign-In (`signInWithPopup` + Firebase Admin verification) + Email/Password registration, login, and recovery code password reset (`crypto.scrypt` + HMAC-SHA256 tokens)
- **AI Assistant**: Server-side `@google/genai` (`gemini-4-hydrogen`) grounded via RAG over the PostgreSQL examination catalog and the user's saved profile, supporting 13 Indian languages

## Database Schema (`src/db/schema.ts`)

1. `users` — Account credentials (`uid`, `name`, `email`, `password_hash`, `role`, password recovery fields)
2. `user_profiles` — Personal info, DOB, gender, state/UT, category, education level, degree stream, marks/CGPA, skills, interests, language, and theme preferences
3. `regions` — All 37 regions (`All India` + 28 States + 8 Union Territories) with verified State PSC / UT Administration portal URLs
4. `examinations` — Verified central, state, and UT examinations with eligibility rules, category age relaxations, indicative fees, document checklists, step-by-step application guides, source attribution, and last verified dates
5. `application_progress` — Per-user step-by-step application guide progress and document checklist persistence
6. `saved_examinations` — Per-user bookmarked examinations
7. `ai_chat_messages` — Per-user multilingual AI conversation history

## Key REST API Endpoints

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register with email & password (scrypt-hashed) |
| `POST` | `/api/auth/login` | Public | Sign in with email & password |
| `POST` | `/api/auth/forgot-password` | Public | Generate a 15-minute 6-digit recovery code |
| `POST` | `/api/auth/reset-password` | Public | Reset password with valid recovery code |
| `GET` | `/api/auth/me` | Bearer | Sync Google/local user & fetch profile |
| `DELETE` | `/api/account` | Bearer | Permanently delete user account & all personal data |
| `GET` / `PUT` | `/api/profile` | Bearer | Fetch or update personal profile & preferences |
| `GET` | `/api/regions` | Public | List all 37 regions (All India + 28 States + 8 UTs) with counts |
| `GET` | `/api/examinations` | Public | Filter examinations by region, category, and search query |
| `GET` | `/api/examinations/:idOrSlug` | Public | Fetch full examination details |
| `POST`/`PUT`/`DELETE` | `/api/admin/examinations` | Admin | Add, update verification dates, or delete examinations |
| `GET`/`POST`/`DELETE` | `/api/saved-exams` | Bearer | Manage bookmarked examinations |
| `GET` / `PUT` | `/api/progress` | Bearer | Persist step-by-step application guide & document checklist |
| `POST` | `/api/ai/chat` | Optional | Send RAG-grounded question to Gemini AI Assistant |
| `GET` / `DELETE` | `/api/ai/history` | Bearer | Load or clear saved AI conversations |

## Environment Variables

Configure these via Secrets / `.env` (see `.env.example`):

- `GEMINI_API_KEY` — Gemini API key (server-side only)
- `SQL_HOST`, `SQL_DB_NAME`, `SQL_USER`, `SQL_PASSWORD` — Cloud SQL runtime PostgreSQL credentials
- `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD` — Drizzle Kit schema migration credentials
- `SESSION_SECRET` (optional) — Custom signing key for email/password session tokens

## Running Locally & Production Deployment

```bash
# Install dependencies
npm install

# Run full-stack development server (Express + Vite on port 3000)
npm run dev

# Build frontend for production
npm run build

# Start production server on port 3000
NODE_ENV=production npm start
```


link: https://govpath-ai.ai.studio/
