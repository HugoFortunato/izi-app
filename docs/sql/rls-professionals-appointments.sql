-- RLS: professionals + appointments
-- Requer docs/sql/appointments-status.sql (coluna status) ANTES deste script.
-- Rodar no SQL Editor do Supabase ANTES (ou junto) do deploy do código.
--
-- Anon key no browser NÃO lê as tabelas. Só executa RPCs filtradas:
--   get_public_professional(id) → nome + horários livres
--   get_appointment_slots(id, date) → horários ocupados daquele dia
-- PII (telefone, e-mail, clientes) só para o dono autenticado ou service role.

ALTER TABLE public.professionals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.professionals FROM anon, authenticated, PUBLIC;
REVOKE ALL ON TABLE public.appointments FROM anon, authenticated, PUBLIC;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.professionals TO authenticated;
GRANT SELECT, UPDATE, DELETE ON TABLE public.appointments TO authenticated;

GRANT ALL ON TABLE public.professionals TO service_role;
GRANT ALL ON TABLE public.appointments TO service_role;

-- RPCs públicas (SECURITY DEFINER lê a tabela; o caller só passa id/data)
CREATE OR REPLACE FUNCTION public.get_public_professional(p_id uuid)
RETURNS TABLE (id uuid, name text, available_days jsonb)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.id, p.name, p.available_days
  FROM public.professionals p
  WHERE p.id = p_id;
$$;

CREATE OR REPLACE FUNCTION public.get_appointment_slots(
  p_professional_id uuid,
  p_date text
)
RETURNS TABLE (slot_time text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT a.time::text
  FROM public.appointments a
  WHERE a.professional_id = p_professional_id
    AND a.date::text = p_date
    AND a.status = 'scheduled';
$$;

REVOKE ALL ON FUNCTION public.get_public_professional(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_appointment_slots(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_professional(uuid)
  TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_appointment_slots(uuid, text)
  TO anon, authenticated, service_role;

DROP POLICY IF EXISTS "Owners can read own professional" ON public.professionals;
CREATE POLICY "Owners can read own professional"
  ON public.professionals
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Owners can insert own professional" ON public.professionals;
CREATE POLICY "Owners can insert own professional"
  ON public.professionals
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Owners can update own professional" ON public.professionals;
CREATE POLICY "Owners can update own professional"
  ON public.professionals
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Owners can delete own professional" ON public.professionals;
CREATE POLICY "Owners can delete own professional"
  ON public.professionals
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Owners can read own appointments" ON public.appointments;
CREATE POLICY "Owners can read own appointments"
  ON public.appointments
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.professionals p
      WHERE p.id = appointments.professional_id
        AND p.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Owners can update own appointments" ON public.appointments;
CREATE POLICY "Owners can update own appointments"
  ON public.appointments
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.professionals p
      WHERE p.id = appointments.professional_id
        AND p.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.professionals p
      WHERE p.id = appointments.professional_id
        AND p.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Owners can delete own appointments" ON public.appointments;
CREATE POLICY "Owners can delete own appointments"
  ON public.appointments
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.professionals p
      WHERE p.id = appointments.professional_id
        AND p.user_id = auth.uid()
    )
  );
