-- Telefone do profissional para WhatsApp no agendamento público.
-- Rodar no SQL Editor do Supabase (produção e local).

ALTER TABLE professionals
  ADD COLUMN IF NOT EXISTS phone TEXT;

-- Preenche a partir do metadata do Auth (quando já existir).
UPDATE professionals p
SET phone = regexp_replace(u.raw_user_meta_data->>'phone', '\D', '', 'g')
FROM auth.users u
WHERE p.user_id = u.id
  AND (p.phone IS NULL OR p.phone = '')
  AND coalesce(u.raw_user_meta_data->>'phone', '') <> '';
