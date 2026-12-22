import { mkdirSync } from "node:fs";

import type { FeatureExtractionPipeline } from "@huggingface/transformers";

const MODEL_ID = "Xenova/paraphrase-multilingual-MiniLM-L12-v2";
const EMBEDDING_DIMENSIONS = 384;
const VERCEL_CACHE_DIR = "/tmp/transformers-cache";

type TransformersModule = typeof import("@huggingface/transformers");

let extractorPromise: Promise<FeatureExtractionPipeline> | null = null;

async function loadTransformers(): Promise<TransformersModule> {
  return import("@huggingface/transformers");
}

function asWebResponse(response: Response): Response {
  if (response instanceof Response) {
    return response;
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
}

async function getExtractor(): Promise<FeatureExtractionPipeline> {
  if (!extractorPromise) {
    extractorPromise = loadTransformers()
      .then(async ({ env, pipeline }) => {
        env.allowRemoteModels = true;
        env.allowLocalModels = true;
        env.useFSCache = true;

        if (process.env.VERCEL) {
          mkdirSync(VERCEL_CACHE_DIR, { recursive: true });
          env.cacheDir = VERCEL_CACHE_DIR;
        }

        const fetchImpl = env.fetch;
        env.fetch = async (input, init) =>
          asWebResponse(await fetchImpl(input, init));

        return pipeline(
          "feature-extraction",
          MODEL_ID,
          process.env.VERCEL ? { cache_dir: VERCEL_CACHE_DIR } : {}
        );
      })
      .catch((error) => {
        extractorPromise = null;
        throw error;
      });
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
