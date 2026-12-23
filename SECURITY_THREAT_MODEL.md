# SECURITY THREAT MODEL — HACK ME IF YOU CAN

> [!NOTE]
> **Disclaimer:** Privacy and compliance notes in this document are for technical architectural reference only and DO NOT CONSTITUTE LEGAL ADVICE.

## 1. Trust Boundaries & Data Flow
1. **TB-1 (Public Internet -> Web/API):** Untrusted user traffic. Protected by TLS, CORS allowlist, Pydantic input validation, and per-endpoint rate limiting.
2. **TB-2 (API -> Database):** Trusted application data plane. Parameterized queries via SQLAlchemy ORM; no raw SQL string interpolation. Production Postgres enforces RLS.
3. **TB-3 (API -> Lab Control Plane):** Private service-to-service boundary. Authenticated via shared service token (`LAB_CONTROLLER_SECRET`) or mTLS; never exposed to browser.
4. **TB-4 (Lab Execution Plane -> Host/Network):** Hostile multi-tenant boundary. Stage A executes zero host commands (pure deterministic simulation). Stage B requires dedicated hosts, gVisor/Firecracker, default-deny egress, metadata blocking, and non-root read-only containers.

## 2. STRIDE Threat Matrix

| Threat Category | Concrete Attack Vector | Impact | Implemented / Planned Mitigation |
|---|---|---|---|
| **Spoofing** | Forged JWT, weak password, session hijacking | Account takeover | Argon2/PBKDF2 password hashing; signed JWT with `exp` & `sub`; constant-time verification; `401` on invalid/expired tokens |
| **Tampering** | Client sends `xp_awarded` or `lab_profile` overrides | Fake progress / container escape | Server-side grading only; append-only `xp_transactions`; immutable `lab_profiles` looked up by ID on server |
| **Repudiation** | Admin publishes unsafe room or user abuses lab without trace | No forensic trail | Append-only `audit_events` table recording actor, action, object_ref, correlation_id, timestamp |
| **Information Disclosure** | Answer keys/flags leaked in API JSON or JS bundle; IDOR on `/lab-sessions/{id}` | Cheating / cross-tenant data leak | Strict Pydantic response schemas excluding `answer_hash`/`expected_answer`; ownership check (`session.user_id == current_user.id`) on every read/stop |
| **Denial of Service** | Brute-force answer guessing; spawning 100 concurrent lab sessions; fork bomb | Resource exhaustion / cost spike | Per-question submission rate limit; concurrent session quota (1 active for free tier); strict TTL (30–60m) & CPU/RAM/PID limits in manifest |
| **Elevation of Privilege** | Learner calls `/v1/admin/*` or container escape to host | Full platform compromise | `require_role("content_admin" / "platform_admin")` dependency on all admin routes; Stage A has no shell execution; Stage B blocks `privileged`, `host_network`, `host_pid` |

## 3. Privacy & Data Minimization
- Store minimal PII (`email`, `display_name`, `handle`).
- Never log passwords, JWTs, flags, or full terminal secrets.
- Support account deactivation/data export patterns in profile management.
