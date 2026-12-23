# IMPLEMENTATION PLAN — HACK ME IF YOU CAN

## Phase 0: Audit & Documentation (Current)
- Deliverables: All 10 engineering docs, `.agent/context/project-context.json`, `.agent/context/plan.md`.
- Exit Gate: Scope, trust boundaries, schema, and API contract documented.

## Phase 1: Monorepo, Database & Seed Content
- Scaffold `apps/api` (FastAPI), `apps/lab-controller` (private service), `apps/web` (Next.js App Router + Tailwind), `infra/`.
- Implement SQLAlchemy 2.0 models, Alembic migrations, and idempotent seed script for:
  - **Path 1: Cyber Fundamentals** (`Packet Detective`, `Linux Starter`, `HTTP Explorer`)
  - **Path 2: SOC & Blue Team** (`Log Hunter`, `Suspicious Login`, `Phishing Forensics`)
  - **Path 3: Web Security Foundations** (`Broken Login`, `Session Inspector`, `Input Validation`)
  - 3–4 tasks per room (27–36 tasks total), progressive hints, deterministic answer keys, and milestone badges.

## Phase 2: Authentication, RBAC & Security Controls
- Implement JWT auth, Argon2/PBKDF2 password hashing, registration, login, logout, password reset request, and profile endpoint.
- Implement RBAC dependencies and submission rate-limiting.

## Phase 3: Learning, Assessment, Hints, XP & Leaderboard
- Implement path/room catalog, enrollment, deterministic answer normalization & grading, progressive hint unlocking with XP cost, append-only XP ledger, daily streak tracking, achievement awarding, and leaderboard.

## Phase 4: Lab Control Plane & Stage A Simulator
- Implement strict lab lifecycle state machine (`REQUESTED` -> `AUTHORIZED` -> `QUEUED` -> `PROVISIONING` -> `READY` -> `ACTIVE` -> `STOP_REQUESTED`/`EXPIRED` -> `CLEANING` -> `DESTROYED`).
- Implement concurrency & TTL quotas, Stage A deterministic simulated terminal/log/phishing/web adapter, orphan cleanup reconciler, and audit logging.

## Phase 5: Next.js Frontend & Split-Pane Room Arena
- Implement dark-first cyber design system (`#080B10` background, `#111820` surface, `#B6F09C` primary accent, `#83B2FF` secondary accent).
- Build Landing, Explore, Path Detail, Room Detail, Auth flows, Dashboard, Active Room Workspace (task navigator, Markdown learning panel, answer input, progressive hints, interactive simulated terminal/lab panel), Achievements, Leaderboard, and Admin Console.

## Phase 6: Automated Testing & Quality Release Gate
- Run pytest (unit, integration, authz/IDOR, lab lifecycle, rate limit, secret exposure).
- Run Next.js lint, TypeScript typecheck, and production build.
- Update `PROJECT_STATUS.md` and `REQUIREMENTS_TRACEABILITY.md` with empirical results.

## Post-MVP Roadmap (Phase 2 / Scale — Explicitly Scoped Out of V1)
- Stage B real isolated Docker/gVisor/Firecracker execution hosts + WireGuard VPN + xterm.js WebSocket gateway.
- Timed CTF events, Team mode, Attack-Defense ranges, AI Mentor, Community Writeups, Razorpay billing, Institutional Classrooms.
