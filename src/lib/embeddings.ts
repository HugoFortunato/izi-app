import { join } from "node:path";
import { pathToFileURL } from "node:url";

import type { FeatureExtractionPipeline } from "@huggingface/transformers";

const MODEL_ID = "Xenova/paraphrase-multilingual-MiniLM-L12-v2";
const EMBEDDING_DIMENSIONS = 384;
const WEB_ENTRY = join(
  process.cwd(),
  "node_modules/@huggingface/transformers/dist/transformers.web.js"
);

type TransformersModule = typeof import("@huggingface/transformers");

let extractorPromise: Promise<FeatureExtractionPipeline> | null = null;

async function loadTransformers(): Promise<TransformersModule> {
  if (process.env.VERCEL) {
    return import(pathToFileURL(WEB_ENTRY).href) as Promise<TransformersModule>;
  }

  return import("@huggingface/transformers");
}

async function getExtractor(): Promise<FeatureExtractionPipeline> {
  if (!extractorPromise) {
    extractorPromise = loadTransformers().then(async ({ env, pipeline }) => {
      env.allowLocalModels = false;

      if (process.env.VERCEL) {
        env.cacheDir = "/tmp/transformers-cache";
      }

      return pipeline(
        "feature-extraction",
        MODEL_ID,
        process.env.VERCEL ? { device: "wasm", dtype: "q8" } : {}
      );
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
