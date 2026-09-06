-- Perfil público do comércio: foto, endereço, Instagram e depoimentos.
-- No SQL Editor: clique numa linha vazia (nada selecionado) e rode o script INTEIRO.

ALTER TABLE public.professionals
  ADD COLUMN IF NOT EXISTS photo_url text,
  ADD COLUMN IF NOT EXISTS instagram text,
  ADD COLUMN IF NOT EXISTS address text;

CREATE TABLE IF NOT EXISTS public.professional_testimonials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  professional_id uuid NOT NULL REFERENCES public.professionals (id) ON DELETE CASCADE,
  author_name text NOT NULL CHECK (char_length(trim(author_name)) > 0),
  content text NOT NULL CHECK (char_length(trim(content)) > 0),
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS professional_testimonials_professional_id_idx
  ON public.professional_testimonials (professional_id, sort_order, created_at);

ALTER TABLE public.professional_testimonials ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.professional_testimonials FROM anon, authenticated, PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.professional_testimonials TO authenticated;
GRANT ALL ON TABLE public.professional_testimonials TO service_role;

DROP POLICY IF EXISTS "Owners manage own testimonials" ON public.professional_testimonials;
CREATE POLICY "Owners manage own testimonials"
  ON public.professional_testimonials
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.professionals p
      WHERE p.id = professional_testimonials.professional_id
        AND p.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.professionals p
      WHERE p.id = professional_testimonials.professional_id
        AND p.user_id = auth.uid()
    )
  );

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

CREATE OR REPLACE FUNCTION public.get_public_testimonials(p_professional_id uuid)
RETURNS TABLE (id uuid, author_name text, content text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT t.id, t.author_name, t.content
  FROM public.professional_testimonials t
  WHERE t.professional_id = p_professional_id
  ORDER BY t.sort_order, t.created_at;
$$;

REVOKE ALL ON FUNCTION public.get_public_professional(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_public_testimonials(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_professional(uuid)
  TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_public_testimonials(uuid)
  TO anon, authenticated, service_role;

INSERT INTO storage.buckets (id, name, public)
VALUES ('professional-photos', 'professional-photos', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public read professional photos" ON storage.objects;
CREATE POLICY "Public read professional photos"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'professional-photos');

DROP POLICY IF EXISTS "Owners upload own professional photos" ON storage.objects;
CREATE POLICY "Owners upload own professional photos"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'professional-photos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Owners update own professional photos" ON storage.objects;
CREATE POLICY "Owners update own professional photos"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'professional-photos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'professional-photos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Owners delete own professional photos" ON storage.objects;
CREATE POLICY "Owners delete own professional photos"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'professional-photos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
