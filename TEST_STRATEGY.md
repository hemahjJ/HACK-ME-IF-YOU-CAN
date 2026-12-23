# TEST STRATEGY — HACK ME IF YOU CAN

## 1. Backend Automated Tests (`pytest` in `apps/api`)
- **Unit Tests:**
  - Answer normalization and deterministic grading (`exact`, `normalized`, `regex`).
  - Lab lifecycle state machine valid/invalid transitions.
  - XP ledger idempotency and hint cost clamping.
  - Streak calculation logic.
- **API Integration & Authorization (IDOR) Tests:**
  - Auth flow: register, login, `/me`, invalid credentials (`401`).
  - IDOR checks: Learner B cannot read or stop Learner A's lab session (`403`).
  - RBAC checks: Learner cannot access `/v1/admin/*` (`403`); `content_admin` can create/publish rooms.
  - Answer leakage check: `GET /v1/rooms/{slug}` and `POST /v1/submissions` never include `answer_hash` or `expected_answer`.
  - Rate limit check: Rapid submissions to `/v1/submissions` trigger `429`.
- **Lab Lifecycle & Reconciler Tests:**
  - Concurrent session quota blocks duplicate active sessions.
  - Stage A simulator executes deterministic commands safely without host shell access.
  - Orphan/expired session reconciler transitions expired sessions to `CLEANING` -> `DESTROYED`.

## 2. Frontend Verification (`apps/web`)
- TypeScript strict typecheck (`tsc --noEmit`).
- ESLint (`npm.cmd run lint`).
- Production build verification (`npm.cmd run build`).
- End-to-end smoke test against live FastAPI + Next.js servers (register -> enroll -> open room -> unlock hint -> submit answer -> start/execute/stop lab -> verify progress).
