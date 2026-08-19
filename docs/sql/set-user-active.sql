-- Usuário de teste: 9e041199-574a-473e-85ff-e3c5f12a386c
--
-- Conferir a linha atual:
-- SELECT user_id, status, complimentary, stripe_customer_id, stripe_subscription_id, trial_ends_at
-- FROM subscriptions
-- WHERE user_id = '9e041199-574a-473e-85ff-e3c5f12a386c';

-- Só a tag "ativo" + acesso ao painel. NÃO abre o Customer Portal
-- (faltam stripe_customer_id / stripe_subscription_id).
UPDATE subscriptions
SET status = 'active',
    complimentary = false,
    trial_ends_at = timezone('utc', now()) - interval '1 day',
    updated_at = timezone('utc', now())
WHERE user_id = '9e041199-574a-473e-85ff-e3c5f12a386c';
