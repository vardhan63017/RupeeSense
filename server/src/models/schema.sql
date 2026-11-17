-- PostgreSQL equivalent of the Mongoose models in this directory.
-- Monetary values stay as integer paise to match the application.

CREATE TABLE users (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  email VARCHAR(320) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  verification_code_hash TEXT,
  verification_expires TIMESTAMPTZ,
  verification_attempts INTEGER NOT NULL DEFAULT 0,
  verification_sent_at TIMESTAMPTZ,
  reset_code_hash TEXT,
  reset_expires TIMESTAMPTZ,
  reset_attempts INTEGER NOT NULL DEFAULT 0,
  reset_sent_at TIMESTAMPTZ,
  welcome_email_sent_at TIMESTAMPTZ,
  settings_timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  settings_notification_time CHAR(5) NOT NULL DEFAULT '21:00',
  settings_notifications_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  settings_currency VARCHAR(3) NOT NULL DEFAULT 'INR',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT users_notification_time_format CHECK (settings_notification_time ~ '^([01]?[0-9]|2[0-3]):[0-5][0-9]$'),
  CONSTRAINT users_verification_attempts_nonnegative CHECK (verification_attempts >= 0),
  CONSTRAINT users_reset_attempts_nonnegative CHECK (reset_attempts >= 0)
);

CREATE TABLE categories (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(40) NOT NULL,
  color CHAR(7) NOT NULL DEFAULT '#0F5132',
  icon VARCHAR(40),
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  name_lower VARCHAR(40) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT categories_color_hex CHECK (color ~ '^#[0-9A-Fa-f]{6}$'),
  CONSTRAINT categories_user_name_lower_unique UNIQUE (user_id, name_lower)
);

CREATE TABLE budget_plans (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mode VARCHAR(10) NOT NULL DEFAULT 'simple' CHECK (mode IN ('simple', 'smart')),
  monthly_income_paise BIGINT NOT NULL CHECK (monthly_income_paise >= 1),
  fixed_commitments_paise BIGINT NOT NULL DEFAULT 0 CHECK (fixed_commitments_paise >= 0),
  planned_savings_paise BIGINT NOT NULL DEFAULT 0 CHECK (planned_savings_paise >= 0),
  cycle_start_date DATE NOT NULL,
  cycle_days INTEGER NOT NULL CHECK (cycle_days BETWEEN 1 AND 366),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE transactions (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(10) NOT NULL CHECK (type IN ('income', 'expense')),
  amount_paise BIGINT NOT NULL CHECK (amount_paise >= 1),
  category_id BIGINT REFERENCES categories(id) ON DELETE RESTRICT,
  income_source VARCHAR(20) CHECK (income_source IN ('Salary', 'Allowance', 'Freelance', 'Business', 'Investments', 'Other')),
  description VARCHAR(120) NOT NULL DEFAULT '',
  payment_method VARCHAR(20) NOT NULL DEFAULT 'UPI' CHECK (payment_method IN ('UPI', 'Cash', 'Card', 'Bank Transfer', 'Other')),
  transaction_date DATE NOT NULL,
  source VARCHAR(10) NOT NULL DEFAULT 'manual' CHECK (source = 'manual'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT transactions_type_fields_match CHECK (
    (type = 'expense' AND category_id IS NOT NULL AND income_source IS NULL) OR
    (type = 'income' AND category_id IS NULL AND income_source IS NOT NULL)
  )
);

CREATE TABLE daily_summaries (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  summary_date DATE NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  mode VARCHAR(10) NOT NULL DEFAULT 'simple' CHECK (mode IN ('simple', 'smart')),
  allowance_paise BIGINT NOT NULL CHECK (allowance_paise >= 0),
  spent_paise BIGINT NOT NULL CHECK (spent_paise >= 0),
  variance_paise BIGINT NOT NULL,
  planned_cumulative_paise BIGINT NOT NULL CHECK (planned_cumulative_paise >= 0),
  actual_cumulative_paise BIGINT NOT NULL CHECK (actual_cumulative_paise >= 0),
  cumulative_variance_paise BIGINT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'no_plan' CHECK (status IN ('within_budget', 'on_track', 'exceeded', 'no_plan')),
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT daily_summaries_user_date_unique UNIQUE (user_id, summary_date)
);

CREATE TABLE notifications (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(20) NOT NULL DEFAULT 'daily_summary' CHECK (type IN ('daily_summary', 'info', 'alert')),
  title VARCHAR(120) NOT NULL,
  body VARCHAR(1000) NOT NULL,
  ref_date DATE,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Mongoose ObjectIds are represented here by generated BIGINT keys. Change these
-- to UUID if the SQL database should use UUIDs instead. Names in SQL use snake_case.
CREATE INDEX budget_plans_user_active_idx ON budget_plans (user_id, is_active);
CREATE INDEX categories_user_idx ON categories (user_id);
CREATE INDEX categories_name_lower_idx ON categories (name_lower);
CREATE INDEX transactions_user_date_idx ON transactions (user_id, transaction_date DESC);
CREATE INDEX transactions_user_type_date_idx ON transactions (user_id, type, transaction_date DESC);
CREATE INDEX transactions_category_idx ON transactions (category_id);
CREATE INDEX daily_summaries_user_idx ON daily_summaries (user_id);
CREATE INDEX notifications_user_created_idx ON notifications (user_id, created_at DESC);
CREATE UNIQUE INDEX notifications_user_type_ref_date_unique_idx
  ON notifications (user_id, type, ref_date)
  WHERE ref_date IS NOT NULL;
