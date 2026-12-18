-- Subscription & EMI Tracker — Supabase PostgreSQL Schema
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  icon TEXT DEFAULT 'folder',
  color TEXT DEFAULT '#3B82F6',
  is_default BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.sub_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  is_default BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  sub_option_id UUID REFERENCES public.sub_options(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  provider_name TEXT,
  plan_type TEXT NOT NULL DEFAULT 'Paid'
    CHECK (plan_type IN ('Paid', 'Free', 'Complimentary', 'Trial')),
  renewal_mode TEXT NOT NULL DEFAULT 'Manual Renewal'
    CHECK (renewal_mode IN ('Auto-Debit', 'Standing Instruction (SI)', 'Manual Renewal')),
  billing_cycle TEXT NOT NULL DEFAULT 'Monthly'
    CHECK (billing_cycle IN ('Monthly', 'Quarterly', 'Half-Yearly', 'Yearly', 'One-Time', 'Custom')),
  custom_cycle_days INT,
  amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'INR' CHECK (currency IN ('INR', 'USD')),
  payment_source TEXT,
  start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  next_due_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'Active'
    CHECK (status IN ('Active', 'Cancelled', 'Paused', 'Expired')),
  remind_days_before INT NOT NULL DEFAULT 2 CHECK (remind_days_before >= 0 AND remind_days_before <= 30),
  enable_evening_alarm BOOLEAN DEFAULT TRUE,
  evening_alarm_time TIME DEFAULT '20:00:00',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.notification_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id UUID NOT NULL REFERENCES public.subscriptions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  due_date_ref DATE NOT NULL,
  notification_type TEXT NOT NULL
    CHECK (notification_type IN ('early_warning', 'evening_alarm', 'trial_to_paid')),
  platform TEXT DEFAULT 'android' CHECK (platform IN ('web', 'android')),
  triggered_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON public.subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_next_due ON public.subscriptions(next_due_date);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON public.subscriptions(status);
CREATE INDEX IF NOT EXISTS idx_categories_user_id ON public.categories(user_id);
CREATE INDEX IF NOT EXISTS idx_sub_options_category_id ON public.sub_options(category_id);

CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_categories_updated_at ON public.categories;
CREATE TRIGGER set_categories_updated_at BEFORE UPDATE ON public.categories
FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS set_subscriptions_updated_at ON public.subscriptions;
CREATE TRIGGER set_subscriptions_updated_at BEFORE UPDATE ON public.subscriptions
FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sub_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "View default and own categories" ON public.categories FOR SELECT
USING (is_default = TRUE OR auth.uid() = user_id);
CREATE POLICY "Insert own categories" ON public.categories FOR INSERT
WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Update own categories" ON public.categories FOR UPDATE
USING (auth.uid() = user_id);
CREATE POLICY "Delete own categories" ON public.categories FOR DELETE
USING (auth.uid() = user_id);

CREATE POLICY "View default and own sub_options" ON public.sub_options FOR SELECT
USING (is_default = TRUE OR auth.uid() = user_id);
CREATE POLICY "Insert own sub_options" ON public.sub_options FOR INSERT
WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Update own sub_options" ON public.sub_options FOR UPDATE
USING (auth.uid() = user_id);
CREATE POLICY "Delete own sub_options" ON public.sub_options FOR DELETE
USING (auth.uid() = user_id);

CREATE POLICY "Manage own subscriptions" ON public.subscriptions FOR ALL
USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Manage own notification_logs" ON public.notification_logs FOR ALL
USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

INSERT INTO public.categories (user_id, name, icon, color, is_default)
VALUES
  (NULL, 'Domains & Hosting', 'globe', '#0EA5E9', TRUE),
  (NULL, 'OTT & Entertainment', 'tv', '#EC4899', TRUE),
  (NULL, 'Mobile Apps & Software', 'smartphone', '#8B5CF6', TRUE),
  (NULL, 'AI & Productivity Tools', 'sparkles', '#F59E0B', TRUE),
  (NULL, 'Loan EMIs & Standing Instructions', 'landmark', '#EF4444', TRUE),
  (NULL, 'Free / Complimentary Subscriptions', 'gift', '#10B981', TRUE)
ON CONFLICT DO NOTHING;
