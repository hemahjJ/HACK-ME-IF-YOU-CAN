-- PostgreSQL Row-Level Security (RLS) policies for defense-in-depth
-- Apply in production PostgreSQL / Supabase environments after Alembic migrations.

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE xp_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE lab_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE questions ENABLE ROW LEVEL SECURITY;

-- Learners can only read their own profile
CREATE POLICY learner_select_own_profile ON profiles
  FOR SELECT USING (id = current_setting('app.current_user_id', true));

-- Learners can only read their own enrollments, progress, XP, and achievements
CREATE POLICY learner_select_own_enrollments ON enrollments
  FOR SELECT USING (user_id = current_setting('app.current_user_id', true));

CREATE POLICY learner_select_own_progress ON user_progress
  FOR SELECT USING (user_id = current_setting('app.current_user_id', true));

CREATE POLICY learner_select_own_xp ON xp_transactions
  FOR SELECT USING (user_id = current_setting('app.current_user_id', true));

CREATE POLICY learner_select_own_achievements ON user_achievements
  FOR SELECT USING (user_id = current_setting('app.current_user_id', true));

-- Learners can only read their own lab session metadata
CREATE POLICY learner_select_own_lab_sessions ON lab_sessions
  FOR SELECT USING (user_id = current_setting('app.current_user_id', true));

-- Questions table (contains answer_hash) is restricted to backend service role only
CREATE POLICY deny_direct_question_reads ON questions
  FOR SELECT USING (current_setting('app.service_role', true) = 'api_backend');
