# API CONTRACT — HACK ME IF YOU CAN

Base prefix: `/v1` (plus `/health` and `/ready` at root). OpenAPI schema automatically served at `/openapi.json` and `/docs`.

## 1. Authentication & Profile
| Method | Route | Purpose | Auth |
|---|---|---|---|
| `POST` | `/v1/auth/register` | Create learner account (`email`, `handle`, `display_name`, `password`) | Public |
| `POST` | `/v1/auth/login` | Authenticate & receive Bearer JWT | Public |
| `POST` | `/v1/auth/logout` | Invalidate/audit logout event | Authenticated |
| `POST` | `/v1/auth/password-reset/request` | Request password reset token (audited, safe response) | Public |
| `GET` | `/v1/auth/me` | Get current user profile, XP total, streak, role | Authenticated |

## 2. Learning Catalog & Enrollment
| Method | Route | Purpose | Auth |
|---|---|---|---|
| `GET` | `/v1/paths` | List published learning paths (supports `?level=`, `?q=`) | Public / Optional Auth |
| `GET` | `/v1/paths/{slug}` | Path detail, modules, rooms, and user's enrollment/progress if auth | Public / Optional Auth |
| `POST` | `/v1/enrollments` | Enroll current user in a path | Authenticated |
| `GET` | `/v1/rooms` | Browse/search published rooms (`?difficulty=`, `?q=`, `?lab_type=`) | Public / Optional Auth |
| `GET` | `/v1/rooms/{slug}` | Room detail, tasks, questions (WITHOUT answers), unlocked hints | Public / Optional Auth |

## 3. Assessment, Hints, Progress & Leaderboard
| Method | Route | Purpose | Auth |
|---|---|---|---|
| `POST` | `/v1/submissions` | Submit task question answer; deterministic server-side grading + XP | Authenticated + Rate Limit |
| `POST` | `/v1/hints/{hint_id}/unlock` | Unlock progressive hint (logs usage, deducts hint XP cost) | Authenticated |
| `GET` | `/v1/progress/me` | Current learner dashboard data (enrolled paths, stats, recent activity, next recommended task) | Authenticated |
| `GET` | `/v1/achievements/me` | Earned & available badges | Authenticated |
| `GET` | `/v1/leaderboard` | Top learners by XP & streak | Public / Authenticated |

## 4. Interactive Lab Lifecycle & Simulator
| Method | Route | Purpose | Auth |
|---|---|---|---|
| `POST` | `/v1/lab-sessions` | Request a lab session for a room (`room_id`) | Authenticated + Quota Check |
| `GET` | `/v1/lab-sessions/{id}` | Read safe session state (`state`, `expires_at`, `time_remaining_seconds`) | Session Owner |
| `POST` | `/v1/lab-sessions/{id}/execute` | Execute safe Stage A simulated command/query in active session | Session Owner |
| `POST` | `/v1/lab-sessions/{id}/stop` | Request graceful stop & cleanup | Session Owner |

## 5. Admin & Content Ops
| Method | Route | Purpose | Auth |
|---|---|---|---|
| `GET` | `/v1/admin/overview` | Platform metrics, active labs, user counts | `content_admin` / `platform_admin` |
| `GET` | `/v1/admin/users` | List users and roles | `platform_admin` |
| `PATCH` | `/v1/admin/users/{id}/role` | Update user role (audited) | `platform_admin` |
| `GET` | `/v1/admin/rooms` | List all rooms across all release states | `content_admin` / `platform_admin` |
| `POST` | `/v1/admin/rooms` | Create draft room | `content_admin` / `platform_admin` |
| `POST` | `/v1/admin/rooms/{id}/publish` | Transition room to `published` (audited) | `content_admin` / `platform_admin` |
| `GET` | `/v1/admin/labs` | Inspect active/all lab sessions | `platform_admin` |
| `POST` | `/v1/admin/labs/{id}/kill` | Emergency kill-switch for a lab session | `platform_admin` |
| `GET` | `/v1/admin/audit` | Query append-only audit events | `platform_admin` |
