-- Destravar quem pagou na Stripe e ainda aparece CANCELADO /subscribe.
-- 1) Na Stripe: abra a assinatura Ativa e copie Customer ID (cus_...) e Subscription ID (sub_...).
-- 2) Troque os três valores abaixo (e-mail = o da Stripe ou o de professionals.email) e rode o script INTEIRO.

UPDATE public.subscriptions s
SET
  status = 'active',
  stripe_customer_id = 'cus_COLE_AQUI',
  stripe_subscription_id = 'sub_COLE_AQUI',
  updated_at = timezone('utc', now())
FROM auth.users u
LEFT JOIN public.professionals p ON p.user_id = u.id
WHERE s.user_id = u.id
  AND (
    lower(u.email) = lower('EMAIL_DO_CLIENTE')
    OR lower(p.email) = lower('EMAIL_DO_CLIENTE')
  );
