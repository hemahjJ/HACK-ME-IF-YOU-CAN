# ARCHITECTURE DECISION RECORDS (DECISIONS.md)

## ADR-001: Modular Monolith Backend + Separate Lab Control Plane
- **Context:** The platform requires rapid MVP delivery for learning/assessment while keeping untrusted lab execution strictly isolated from user data and control-plane credentials.
- **Decision:** Build `apps/api` as a FastAPI modular monolith (`auth`, `learning`, `assessment`, `labs`, `admin`) and keep `apps/lab-controller` as a separate service boundary with a typed adapter interface.
- **Consequences:** Low operational overhead for MVP; clean seam to deploy `lab-controller` on dedicated isolated hosts in Stage B without rewriting the core API.

## ADR-002: Two-Stage Lab Execution Strategy (Stage A Simulated First)
- **Context:** Local environment lacks Docker Engine, and Blueprint Section 8.1 explicitly recommends shipping Stage A simulated labs first before provisioning multi-tenant isolated microVM/container infrastructure.
- **Decision:** Implement the complete lab lifecycle state machine, quota engine, audit trail, and deterministic Stage A simulated lab adapter (supporting terminal command simulation, log filtering, phishing header inspection, and HTTP/SQLi scenario responses) with zero host shell execution. Provide the Stage B Docker/gVisor/Firecracker controller interface and hardened manifest schema ready for dedicated hosts.
- **Consequences:** 100% of learning journeys, grading, quotas, and cleanup logic are testable and safe immediately; Stage B requires provisioning isolated Linux hosts with Docker/gVisor/Firecracker.

## ADR-003: Database Portability (PostgreSQL Production + SQLite Dev/Test)
- **Context:** Blueprint specifies PostgreSQL (with RLS), while the local Windows dev environment does not have a local `psql` server running.
- **Decision:** Use SQLAlchemy 2.0 ORM + Alembic migrations with standard SQL types (UUIDs stored as 36-char strings/UUID type, JSON columns) so the exact same schema runs on SQLite for local dev/pytest and PostgreSQL in production, supplemented by `infra/postgres/rls_policies.sql` for PostgreSQL RLS deployment.
- **Consequences:** Immediate local testability and zero-config developer onboarding while maintaining full PostgreSQL production fidelity.

## ADR-004: Self-Contained JWT + Argon2/PBKDF2 Auth with Optional Supabase Adapter
- **Context:** Blueprint mentions Supabase Auth, but external Supabase credentials are not provisioned in this workspace.
- **Decision:** Implement standards-based JWT access tokens (`HS256` with configurable secret, short expiry) and Argon2/PBKDF2 password hashing directly in FastAPI, enforcing RBAC and object ownership on every endpoint.
- **Consequences:** Authentication, registration, role checks, and IDOR negative tests run deterministically offline and in CI.

## ADR-005: Progressive Hints, Streaks, Badges, and Leaderboard in V1
- **Context:** User requested hints with point deduction, badges, daily streaks, and a leaderboard in V1, while deferring WireGuard, Attack-Defense CTFs, AI Mentor, and Razorpay billing.
- **Decision:** Include hints (with configurable XP cost), append-only XP ledger, daily streak calculation, milestone badges, and an opt-in/public XP leaderboard in V1; document advanced features as Phase 2/Scale in `IMPLEMENTATION_PLAN.md`.
- **Consequences:** Delivers a rewarding V1 learning loop without inflating security risk or delaying core quality.
