-- Teste local: trial de 2 segundos (não altera complimentary).
-- Depois do teste, rode de novo com interval '7 days' ou restaure docs/stripe/sql/billing.sql.

CREATE OR REPLACE FUNCTION public.handle_new_user_subscription()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.subscriptions (user_id, status, trial_ends_at)
  VALUES (NEW.id, 'trialing', timezone('utc', now()) + interval '2 seconds')
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

UPDATE subscriptions
SET trial_ends_at = timezone('utc', now()) + interval '2 seconds',
    updated_at = timezone('utc', now())
WHERE complimentary IS NOT TRUE
  AND stripe_subscription_id IS NULL;
