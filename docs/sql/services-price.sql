-- Preço opcional nos serviços (centavos) + RPC pública.
-- No SQL Editor: rode o script INTEIRO.

ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS price_cents int;

ALTER TABLE public.services
  DROP CONSTRAINT IF EXISTS services_price_cents_check;

ALTER TABLE public.services
  ADD CONSTRAINT services_price_cents_check
  CHECK (price_cents IS NULL OR price_cents >= 0);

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

REVOKE ALL ON FUNCTION public.get_public_services(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_services(uuid)
  TO anon, authenticated, service_role;
