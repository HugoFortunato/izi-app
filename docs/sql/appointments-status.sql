-- Histórico: status do agendamento. Cancelar pelo link do cliente não apaga a linha.
-- No SQL Editor: rode o script INTEIRO.

ALTER TABLE public.appointments
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'scheduled';

ALTER TABLE public.appointments
  ADD COLUMN IF NOT EXISTS canceled_at timestamptz;

UPDATE public.appointments
SET status = 'scheduled'
WHERE status IS NULL OR status = '';

ALTER TABLE public.appointments
  DROP CONSTRAINT IF EXISTS appointments_status_check;

ALTER TABLE public.appointments
  ADD CONSTRAINT appointments_status_check
  CHECK (status IN ('scheduled', 'canceled'));

CREATE INDEX IF NOT EXISTS appointments_professional_date_status_idx
  ON public.appointments (professional_id, date, status);

DROP FUNCTION IF EXISTS public.get_appointment_slots(uuid, text);
DROP FUNCTION IF EXISTS public.get_appointment_blocks(uuid, text);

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

REVOKE ALL ON FUNCTION public.get_appointment_slots(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_appointment_slots(uuid, text)
  TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.get_appointment_blocks(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_appointment_blocks(uuid, text)
  TO anon, authenticated, service_role;
