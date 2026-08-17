-- Billing: subscriptions + trial de 7 dias + professionals.user_id
-- Rodar no SQL Editor do Supabase (além das tabelas professionals / appointments).

ALTER TABLE professionals
  ADD COLUMN IF NOT EXISTS user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE;

UPDATE professionals p
SET user_id = u.id
FROM auth.users u
WHERE lower(p.email) = lower(u.email)
  AND p.user_id IS NULL;

CREATE TABLE IF NOT EXISTS subscriptions (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  stripe_customer_id TEXT UNIQUE,
  stripe_subscription_id TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'trialing',
  price_id TEXT,
  trial_ends_at TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  complimentary BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS subscriptions_stripe_customer_id_idx
  ON subscriptions (stripe_customer_id);

CREATE INDEX IF NOT EXISTS subscriptions_stripe_subscription_id_idx
  ON subscriptions (stripe_subscription_id);

ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own subscription" ON subscriptions;
CREATE POLICY "Users can read own subscription"
  ON subscriptions
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

GRANT SELECT ON subscriptions TO authenticated;
GRANT ALL ON subscriptions TO service_role;

CREATE OR REPLACE FUNCTION public.handle_new_user_subscription()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.subscriptions (user_id, status, trial_ends_at)
  VALUES (NEW.id, 'trialing', timezone('utc', now()) + interval '7 days')
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_subscription ON auth.users;
CREATE TRIGGER on_auth_user_created_subscription
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE PROCEDURE public.handle_new_user_subscription();

INSERT INTO subscriptions (user_id, status, trial_ends_at)
SELECT id, 'trialing', timezone('utc', now()) + interval '7 days'
FROM auth.users
ON CONFLICT (user_id) DO NOTHING;

-- Acesso free permanente (usuário já em produção)
INSERT INTO subscriptions (user_id, status, complimentary)
VALUES ('54a7a162-b449-4e8d-8667-6a164d7f3b11', 'active', true)
ON CONFLICT (user_id) DO UPDATE
SET complimentary = true,
    status = 'active',
    updated_at = timezone('utc', now());
