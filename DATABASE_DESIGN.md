# DATABASE DESIGN — HACK ME IF YOU CAN

## 1. Core Relational Schema (Blueprint Section 6)

| Table | Primary Key | Key Columns & Constraints | Notes |
|---|---|---|---|
| `profiles` | `id` (UUID/str) | `email` (UNIQUE), `handle` (UNIQUE), `display_name`, `password_hash`, `role` (`learner`/`instructor`/`content_admin`/`platform_admin`), `tier` (`free`/`pro`), `status`, `current_streak`, `longest_streak`, `last_active_date`, `created_at` | Credentials stored as Argon2/PBKDF2 hash; never returned in API responses |
| `learning_paths` | `id` | `slug` (UNIQUE), `title`, `description`, `level`, `estimated_hours`, `published_version`, `is_published` | Versioned catalog |
| `modules` | `id` | `path_id` (FK), `position`, `title`, `description` | Ordered path sections |
| `lab_profiles` | `id` | `slug` (UNIQUE), `version`, `isolation_tier` (`simulated`/`container`/`microvm`), `image_digest`, `cpu_limit`, `memory_limit`, `pids_limit`, `disk_limit`, `session_ttl_minutes`, `idle_timeout_minutes`, `egress_policy`, `manifest_json` | Immutable server-side lab configuration |
| `rooms` | `id` | `slug` (UNIQUE), `module_id` (FK nullable), `version`, `title`, `summary`, `difficulty`, `estimated_minutes`, `learning_objectives_json`, `prerequisites_json`, `lab_profile_id` (FK nullable), `release_state` (`draft`/`review`/`tested`/`published`/`deprecated`), `author_id` (FK), `created_at` | Content lifecycle enforced |
| `tasks` | `id` | `room_id` (FK), `position`, `title`, `content_markdown`, `is_required`, `xp_reward` | Ordered task definitions |
| `questions` | `id` | `task_id` (FK), `prompt`, `question_type` (`exact`/`normalized`/`regex`/`rubric`), `answer_hash`, `expected_answer_normalized`, `explanation`, `max_attempts` | **NEVER exposed to learner clients** |
| `hints` | `id` | `question_id` (FK), `position`, `content`, `xp_cost` | Progressive hints |
| `hint_usages` | `id` | `user_id` (FK), `hint_id` (FK), `created_at`, UNIQUE(`user_id`, `hint_id`) | Idempotent hint unlock tracking |
| `enrollments` | `id` | `user_id` (FK), `path_id` (FK), `status`, `enrolled_at`, UNIQUE(`user_id`, `path_id`) | Learner path enrollment |
| `submissions` | `id` | `user_id` (FK), `question_id` (FK), `submitted_value_preview`, `is_correct`, `attempt_number`, `created_at` | Bounded attempt metadata |
| `user_progress` | `id` | `user_id` (FK), `room_id` (FK), `task_id` (FK), `state` (`completed`), `completed_at`, UNIQUE(`user_id`, `task_id`) | Prevents duplicate completion |
| `xp_transactions` | `id` | `user_id` (FK), `source_type` (`task`/`hint`/`streak`/`badge`), `source_id`, `amount`, `created_at`, UNIQUE(`user_id`, `source_type`, `source_id`) | Append-only idempotent XP ledger |
| `achievements` | `id` | `slug` (UNIQUE), `title`, `description`, `rule_type`, `rule_threshold`, `badge_icon` | Badge definitions |
| `user_achievements` | `id` | `user_id` (FK), `achievement_id` (FK), `awarded_at`, UNIQUE(`user_id`, `achievement_id`) | Unique badge awards |
| `lab_sessions` | `id` | `user_id` (FK), `room_id` (FK), `lab_profile_id` (FK), `state`, `adapter_type`, `workload_ref`, `gateway_token_hash`, `cleanup_state`, `started_at`, `expires_at`, `last_activity_at`, `stopped_at` | Never leaks internal host/secrets |
| `audit_events` | `id` | `actor_id` (FK nullable), `action`, `object_ref`, `correlation_id`, `metadata_json`, `created_at` | Append-only security trail |

## 2. Data Governance & RLS
- Backend FastAPI enforces object ownership and RBAC on every query.
- `infra/postgres/rls_policies.sql` provides PostgreSQL Row-Level Security policies for defense-in-depth when deployed with PostgreSQL/Supabase.
