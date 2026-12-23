# SYSTEM ARCHITECTURE — HACK ME IF YOU CAN

## 1. Architectural Pattern
Per Blueprint Section 4 and `arch-system-design` anti-overengineering principles, the system uses a **Modular Monolith** for the core learning application, paired with a **separately deployable Lab Control Plane** and an **Isolated Execution Plane** (Stage A simulated adapter for MVP; Stage B isolated container/microVM runtime for production cyber-range workloads).

```
INTERNET
  │
  ▼ (HTTPS / TLS)
Next.js 15 App Router (apps/web)
  │  - Public catalog, auth UI, learner dashboard, split-pane room arena, admin UI
  │  - Zero answer keys, zero service secrets, zero direct DB access
  ▼ (REST + OpenAPI JSON, Bearer JWT)
FastAPI Modular Monolith (apps/api)
  ├── auth       (Registration, login, JWT, RBAC, rate limiting)
  ├── learning   (Paths, modules, rooms, tasks, hints, enrollments)
  ├── assessment (Deterministic grading, submissions, XP ledger, streaks, badges)
  ├── labs       (Session lifecycle state machine, quotas, Stage A simulator)
  └── admin      (User roles, draft/review/publish workflow, audit log viewer, lab kill-switch)
  │
  ├───────────────────────────────┐
  ▼                               ▼
PostgreSQL (Prod) / SQLite (Dev)  Lab Control Plane (apps/lab-controller)
  - Relational domain model         - Private service-authenticated management API
  - Append-only xp_transactions     - Enforces immutable lab_profile manifests
  - Append-only audit_events        - Stage A: Deterministic in-memory/DB sandbox simulator
  - RLS policies (Postgres)         - Stage B: Isolated Docker/gVisor/Firecracker hosts
                                    - Periodic cleanup & orphan reconciler
```

## 2. Explicit Trust Boundaries
1. **Browser <-> Next.js / FastAPI:** Untrusted client boundary. All inputs validated with Pydantic v2. No expected answers, answer hashes, internal host IPs, or lab credentials ever leave the backend.
2. **FastAPI <-> Lab Control Plane:** Authenticated private service boundary (`X-Controller-Token` / mTLS in production). Learners never communicate directly with the lab controller or container daemon.
3. **Lab Execution Plane <-> Internet & Control Plane:** Default-deny egress, cloud metadata (`169.254.169.254`) blocked, private VPC ranges blocked, non-root, read-only rootfs, no host socket mounts.

## 3. Repository Structure
```
hack-me-if-you-can/
├── apps/
│   ├── web/              # Next.js (TypeScript, Tailwind CSS)
│   ├── api/              # FastAPI (Python 3.14, SQLAlchemy 2.0, Alembic, Pydantic v2)
│   └── lab-controller/   # Private lab orchestration & reconciler service
├── content/              # Structured curriculum definitions & seed fixtures
├── infra/
│   ├── docker/           # Hardened local dev & Stage B lab image templates
│   └── postgres/         # Row-Level Security (RLS) policy scripts
├── tests/                # Cross-system & E2E verification scripts
└── docs/                 # Existing Antigravity ecosystem docs (preserved)
```
