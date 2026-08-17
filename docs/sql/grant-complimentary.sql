-- Rodar agora no SQL Editor (o billing.sql original ainda não tinha complimentary).
-- Não apaga professionals nem appointments.

ALTER TABLE subscriptions
  ADD COLUMN IF NOT EXISTS complimentary BOOLEAN NOT NULL DEFAULT FALSE;

INSERT INTO subscriptions (user_id, status, complimentary)
VALUES ('54a7a162-b449-4e8d-8667-6a164d7f3b11', 'active', true)
ON CONFLICT (user_id) DO UPDATE
SET complimentary = true,
    status = 'active',
    updated_at = timezone('utc', now());
