-- Serviços do profissional + duração no agendamento.
-- Colunas novas são NULL: agendas já publicadas continuam iguais.
-- No SQL Editor: clique numa linha vazia (nada selecionado) e rode o script INTEIRO.

ALTER TABLE public.appointments
  ADD COLUMN IF NOT EXISTS service_id uuid,
  ADD COLUMN IF NOT EXISTS duration_minutes int;

CREATE TABLE IF NOT EXISTS public.services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  professional_id uuid NOT NULL REFERENCES public.professionals (id) ON DELETE CASCADE,
  name text NOT NULL,
  duration_minutes int NOT NULL CHECK (duration_minutes > 0),
  price_cents int CHECK (price_cents IS NULL OR price_cents >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS price_cents int;

ALTER TABLE public.services
  DROP CONSTRAINT IF EXISTS services_price_cents_check;

ALTER TABLE public.services
  ADD CONSTRAINT services_price_cents_check
  CHECK (price_cents IS NULL OR price_cents >= 0);

CREATE INDEX IF NOT EXISTS services_professional_id_idx
  ON public.services (professional_id);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'appointments_service_id_fkey'
  ) THEN
    ALTER TABLE public.appointments
      ADD CONSTRAINT appointments_service_id_fkey
      FOREIGN KEY (service_id) REFERENCES public.services (id)
      ON DELETE SET NULL;
  END IF;
END $$;

ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.services FROM anon, authenticated, PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.services TO authenticated;
GRANT ALL ON TABLE public.services TO service_role;

DROP POLICY IF EXISTS "Owners manage own services" ON public.services;
CREATE POLICY "Owners manage own services"
  ON public.services
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.professionals p
      WHERE p.id = services.professional_id
        AND p.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.professionals p
      WHERE p.id = services.professional_id
        AND p.user_id = auth.uid()
    )
  );

DROP FUNCTION IF EXISTS public.get_public_services(uuid);

CREATE FUNCTION public.get_public_services(p_professional_id uuid)
RETURNS TABLE (id uuid, name text, duration_minutes int, price_cents int)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT s.id, s.name, s.duration_minutes, s.price_cents
  FROM public.services s
  WHERE s.professional_id = p_professional_id
  ORDER BY s.created_at;
$$;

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
    AND a.date::text = p_date;
$$;

REVOKE ALL ON FUNCTION public.get_public_services(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_appointment_blocks(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_services(uuid)
  TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_appointment_blocks(uuid, text)
  TO anon, authenticated, service_role;
