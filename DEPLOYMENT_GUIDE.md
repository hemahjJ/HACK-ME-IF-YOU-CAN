# DEPLOYMENT GUIDE — HACK ME IF YOU CAN

## 1. Local Development Setup
### Prerequisites
- Python 3.12+ (verified on 3.14.3)
- Node.js 20+ (verified on 24.14.1)

### Backend (`apps/api`)
```powershell
cd apps/api
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\alembic.exe upgrade head
.\.venv\Scripts\python.exe -m app.seed
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```

### Frontend (`apps/web`)
```powershell
cd apps/web
npm.cmd install
npm.cmd run dev
```

## 2. Production Topology (Blueprint Section 11.1)
- **Frontend:** Vercel or containerized Next.js behind CDN/WAF.
- **Backend API:** Managed container hosting running FastAPI (`apps/api`) with `DATABASE_URL` pointing to managed PostgreSQL. Apply `infra/postgres/rls_policies.sql`.
- **Lab Execution Plane (Stage B):** Separate cloud account/VPC with dedicated Linux hosts running gVisor (`runsc`) or Firecracker microVMs, `apps/lab-controller` on a private network, default-deny egress firewall, and metadata IP (`169.254.169.254`) blocked. Never deploy untrusted cyber-range containers onto Vercel or the application API host.

## 3. Environment Variables (Names Only)
- `APP_ENV` (`development` | `staging` | `production`)
- `DATABASE_URL` (PostgreSQL DSN in prod; SQLite in local dev)
- `JWT_SECRET_KEY` (Strong random 256-bit secret)
- `JWT_EXPIRE_MINUTES` (Default `60`)
- `LAB_CONTROLLER_URL` (Private internal URL)
- `LAB_CONTROLLER_SECRET` (Service-to-service auth secret)
- `CORS_ORIGINS` (Comma-separated allowed frontend origins)
- `NEXT_PUBLIC_API_URL` (Public API base URL for browser)

## 4. Backup & Recovery
- Automated daily encrypted PostgreSQL snapshots with point-in-time recovery.
- Before declaring production readiness, run a restore drill into staging and verify `alembic current` and row counts.
