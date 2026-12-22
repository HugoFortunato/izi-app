import { join } from "node:path";
import { pathToFileURL } from "node:url";

import type { FeatureExtractionPipeline } from "@huggingface/transformers";

const MODEL_ID = "Xenova/paraphrase-multilingual-MiniLM-L12-v2";
const EMBEDDING_DIMENSIONS = 384;

type TransformersModule = typeof import("@huggingface/transformers");

let extractorPromise: Promise<FeatureExtractionPipeline> | null = null;

async function loadTransformers(): Promise<TransformersModule> {
  try {
    return await import("@huggingface/transformers");
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    if (!/onnxruntime-node/i.test(message)) {
      throw error;
    }

    const webEntry = join(
      process.cwd(),
      "node_modules/@huggingface/transformers/dist/transformers.web.js"
    );

    return import(pathToFileURL(webEntry).href) as Promise<TransformersModule>;
  }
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
