-- Reinicia o trial de 2 minutos para ESTE usuário, a partir de agora.
-- Rode e entre na conta em seguida (o relógio começa neste instante, não no login).
-- Não precisa reiniciar o npm run dev: o app lê o banco a cada request.

INSERT INTO subscriptions (user_id, status, trial_ends_at, complimentary)
VALUES (
  '9e041199-574a-473e-85ff-e3c5f12a386c',
  'trialing',
  timezone('utc', now()) + interval '2 minutes',
  false
)
ON CONFLICT (user_id) DO UPDATE
SET status = 'trialing',
    trial_ends_at = timezone('utc', now()) + interval '2 minutes',
    complimentary = false,
    stripe_subscription_id = NULL,
    updated_at = timezone('utc', now());
