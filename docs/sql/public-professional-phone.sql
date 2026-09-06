-- Inclui o telefone no perfil público (WhatsApp no card da agenda).
-- No SQL Editor: rode o script INTEIRO.

DROP FUNCTION IF EXISTS public.get_public_professional(uuid);

CREATE FUNCTION public.get_public_professional(p_id uuid)
RETURNS TABLE (
  id uuid,
  name text,
  available_days jsonb,
  photo_url text,
  instagram text,
  address text,
  phone text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.id, p.name, p.available_days, p.photo_url, p.instagram, p.address, p.phone
  FROM public.professionals p
  WHERE p.id = p_id;
$$;

REVOKE ALL ON FUNCTION public.get_public_professional(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_professional(uuid)
  TO anon, authenticated, service_role;
