-- Teste local: trial de 2 minutos (não altera complimentary).
-- Depois do teste, restaure o trigger de 7 dias com docs/stripe/sql/billing.sql.

CREATE OR REPLACE FUNCTION public.handle_new_user_subscription()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.subscriptions (user_id, status, trial_ends_at)
  VALUES (NEW.id, 'trialing', timezone('utc', now()) + interval '2 minutes')
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

UPDATE subscriptions
SET trial_ends_at = timezone('utc', now()) + interval '2 minutes',
    updated_at = timezone('utc', now())
WHERE complimentary IS NOT TRUE
  AND stripe_subscription_id IS NULL;
