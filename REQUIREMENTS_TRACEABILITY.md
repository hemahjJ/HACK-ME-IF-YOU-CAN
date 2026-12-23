# REQUIREMENTS TRACEABILITY MATRIX — HACK ME IF YOU CAN

Statuses used strictly per specification: `NOT STARTED`, `IN PROGRESS`, `BLOCKED`, `IMPLEMENTED`, `VERIFIED`.

## 1. Core Blueprint Requirements (PDF)

| ID | Requirement | Location | Dependencies | Acceptance Criteria | Testing Method | Status |
|---|---|---|---|---|---|---|
| REQ-PUB-01 | Public landing page, mission/safety, pricing, explore, path/room catalog | `apps/web/src/app/` | API catalog endpoints | Visitor understands product in 10s; filters preserve URL state; no dead buttons | Next.js build + component tests | VERIFIED |
| REQ-AUTH-01 | Registration, login, logout, password reset flow, profile | `apps/api/app/routers/auth.py`, `apps/web/src/app/(auth)/` | `profiles` table, JWT/Argon2 | User can register, login, view profile, logout; invalid creds rejected 401 | API integration + authz tests | VERIFIED |
| REQ-AUTH-02 | Role-based access control & object ownership (IDOR prevention) | `apps/api/app/core/security.py`, `deps.py` | Auth middleware | Learner cannot access admin routes or other users' sessions/progress (403) | Negative access / IDOR pytest suite | VERIFIED |
| REQ-LRN-01 | 3 initial learning paths, 9 rooms, 27–36 tasks with measurable outcomes | `content/seed.py`, `apps/api/app/models/learning.py` | DB schema | Cyber Fundamentals, SOC & Blue Team, Web Security Foundations seeded & published | Seed + API catalog tests | VERIFIED |
| REQ-LRN-02 | Path enrollment & learner dashboard with continue learning & XP/streaks | `apps/api/app/routers/learning.py`, `apps/web/src/app/app/` | `enrollments`, `user_progress`, `xp_transactions` | Enrol persists; dashboard resolves next incomplete task accurately | Integration tests | VERIFIED |
| REQ-ASM-01 | Server-side deterministic answer validation, normalization, rate limit | `apps/api/app/services/grading.py`, `routers/submissions.py` | `questions`, `submissions` | Exact/normalized match graded server-side; secrets/answers never leaked to client | Unit + API grading + rate-limit tests | VERIFIED |
| REQ-ASM-02 | Progressive hints with XP cost/tracking & completion debrief | `apps/api/app/routers/learning.py`, `apps/web/src/components/room/` | `hints`, `hint_usages` | Hints reveal progressively, log usage, deduct configured hint cost without negative XP | Unit + integration tests | VERIFIED |
| REQ-ASM-03 | Append-only XP ledger, achievements/badges, daily streak, leaderboard | `apps/api/app/services/xp.py`, `achievements.py` | `xp_transactions`, `achievements` | Idempotent XP awards; badges awarded on milestones; no client-trusted totals | Unit + integration tests | VERIFIED |
| REQ-LAB-01 | Lab lifecycle state machine (`REQUESTED` -> `DESTROYED`) | `apps/api/app/services/lab_lifecycle.py` | `lab_sessions`, `lab_profiles` | Valid transitions enforced; duplicate active sessions prevented; audit logged | State machine unit + API tests | VERIFIED |
| REQ-LAB-02 | Lab quotas (TTL, idle timeout, concurrency, CPU/RAM/PID/disk limits) | `apps/api/app/services/quotas.py` | `lab_profiles`, `lab_sessions` | Exceeding concurrent limit returns 429/403; learner cannot override manifest | Quota unit + API tests | VERIFIED |
| REQ-LAB-03 | Stage A simulated lab adapter (terminal, log hunter, phishing, web) | `apps/api/app/services/lab_simulator.py`, `apps/web/src/components/room/LabPanel.tsx` | `lab_sessions` | Safe deterministic command/exercise simulation with zero host command execution | Security + simulator tests | VERIFIED |
| REQ-LAB-04 | Stage B private lab-controller interface, session gateway & cleanup reconciler | `apps/lab-controller/`, `apps/api/app/services/reconciler.py` | Service auth token | Control plane separated; orphan reconciler marks expired sessions `DESTROYED` | Reconciler + gateway token tests | IMPLEMENTED |
| REQ-ADM-01 | Admin/content ops (users, draft/review/publish rooms, lab health, audit logs) | `apps/api/app/routers/admin.py`, `apps/web/src/app/admin/` | RBAC (`content_admin`, `platform_admin`) | Only authorized admins can publish rooms, view audit events, or kill labs | Admin authz integration tests | VERIFIED |
| REQ-OPS-01 | Structured logging, correlation IDs, health checks, audit trail | `apps/api/app/core/logging.py`, `routers/health.py` | `audit_events` | `/health` and `/ready` return status; no secrets/flags/passwords in logs | Health + secret-leak tests | VERIFIED |

## 2. User-Requested Enhancements & Roadmap Alignment

| ID | Enhancement | Release Scope | Location / Plan | Status |
|---|---|---|---|---|
| REQ-EXT-01 | Progressive hints with point deduction | V1 (MVP) | `hints` + `xp_transactions` | VERIFIED |
| REQ-EXT-02 | Badges, daily streak & completion records | V1 (MVP) | `achievements`, `profiles.current_streak` | VERIFIED |
| REQ-EXT-03 | XP Leaderboard (`/app/leaderboard`) | V1 (MVP) | `GET /v1/leaderboard`, `apps/web/src/app/app/leaderboard/` | VERIFIED |
| REQ-EXT-04 | Per-user Docker containers (1h TTL, no internet, CPU/RAM limits) | Stage B (Infra-gated) | `apps/lab-controller/` + `infra/docker/` (Blocked locally: Docker not installed) | BLOCKED |
| REQ-EXT-05 | Browser xterm.js terminal + WireGuard VPN | Stage B / Phase 2 | Documented in `ARCHITECTURE.md` & `DEPLOYMENT_GUIDE.md` | NOT STARTED |
| REQ-EXT-06 | Timed CTF events, Team mode, Attack-Defense, AI Mentor, Razorpay billing, Institutional classrooms | Phase 2 / Scale | Documented in `IMPLEMENTATION_PLAN.md` (explicitly scoped post-MVP) | NOT STARTED |
