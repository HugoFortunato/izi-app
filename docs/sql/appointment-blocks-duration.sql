-- Duração do bloco: appointments.duration_minutes, senão a do serviço.
-- Requer docs/sql/appointments-status.sql (coluna status) ANTES deste script.
-- No SQL Editor: rode o script INTEIRO.

DROP FUNCTION IF EXISTS public.get_appointment_blocks(uuid, text);

CREATE OR REPLACE FUNCTION public.get_appointment_blocks(
  p_professional_id uuid,
  p_date text
)
RETURNS TABLE (start_time text, duration_minutes int, service_id uuid)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT a.time::text,
    COALESCE(a.duration_minutes, s.duration_minutes),
    a.service_id
  FROM public.appointments a
  LEFT JOIN public.services s ON s.id = a.service_id
  WHERE a.professional_id = p_professional_id
    AND a.date::text = p_date
    AND a.status = 'scheduled';
$$;

REVOKE ALL ON FUNCTION public.get_appointment_blocks(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_appointment_blocks(uuid, text)
  TO anon, authenticated, service_role;
