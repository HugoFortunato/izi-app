import type { FeatureExtractionPipeline } from "@huggingface/transformers";

const MODEL_ID = "Xenova/paraphrase-multilingual-MiniLM-L12-v2";
const EMBEDDING_DIMENSIONS = 384;

let extractorPromise: Promise<FeatureExtractionPipeline> | null = null;

async function getExtractor(): Promise<FeatureExtractionPipeline> {
  if (!extractorPromise) {
    extractorPromise = import("@huggingface/transformers").then(
      ({ pipeline }) => pipeline("feature-extraction", MODEL_ID)
    );
  }

  return extractorPromise;
}

export async function embed(text: string): Promise<number[]> {
  const extractor = await getExtractor();
  const output = await extractor(text, { pooling: "mean", normalize: true });
  const vector = Array.from(output.data, (value) => Number(value));

  if (vector.length !== EMBEDDING_DIMENSIONS) {
    console.error(
      `Embedding inesperado: ${vector.length} dimensões (esperado ${EMBEDDING_DIMENSIONS}).`
    );
    throw new Error(
      `Embedding inesperado: ${vector.length} dimensões (esperado ${EMBEDDING_DIMENSIONS}).`
    );
  }

  return vector;
}
