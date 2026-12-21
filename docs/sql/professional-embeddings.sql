-- Embeddings locais (384 dims) + busca por similaridade de cosseno.
-- No SQL Editor do Supabase: rode o script INTEIRO (nada selecionado).
-- Se a tabela já existir com outra dimensão (ex.: 1536), drope-a antes:
--   DROP TABLE IF EXISTS public.professional_embeddings;

CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS public.professional_embeddings (
  professional_id uuid PRIMARY KEY REFERENCES public.professionals (id) ON DELETE CASCADE,
  content text NOT NULL,
  embedding vector(384) NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS professional_embeddings_embedding_hnsw_idx
  ON public.professional_embeddings
  USING hnsw (embedding vector_cosine_ops);

ALTER TABLE public.professional_embeddings ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.professional_embeddings FROM anon, authenticated, PUBLIC;
GRANT SELECT ON TABLE public.professional_embeddings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.professional_embeddings TO authenticated;
GRANT ALL ON TABLE public.professional_embeddings TO service_role;

DROP POLICY IF EXISTS "Public can read embeddings" ON public.professional_embeddings;
CREATE POLICY "Public can read embeddings"
  ON public.professional_embeddings
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Owners write own embeddings" ON public.professional_embeddings;
CREATE POLICY "Owners write own embeddings"
  ON public.professional_embeddings
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.professionals p
      WHERE p.id = professional_embeddings.professional_id
        AND p.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.professionals p
      WHERE p.id = professional_embeddings.professional_id
        AND p.user_id = auth.uid()
    )
  );

DROP FUNCTION IF EXISTS public.search_professionals(vector(384), integer);

CREATE FUNCTION public.search_professionals(
  query_embedding vector(384),
  match_count integer DEFAULT 10
)
RETURNS TABLE (professional_id uuid, similarity double precision)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    pe.professional_id,
    1 - (pe.embedding <=> query_embedding) AS similarity
  FROM public.professional_embeddings pe
  ORDER BY pe.embedding <=> query_embedding
  LIMIT match_count;
$$;

REVOKE ALL ON FUNCTION public.search_professionals(vector(384), integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.search_professionals(vector(384), integer)
  TO anon, authenticated, service_role;
