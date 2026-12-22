import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

import type { FeatureExtractionPipeline } from "@huggingface/transformers";

const MODEL_ID = "Xenova/paraphrase-multilingual-MiniLM-L12-v2";
const EMBEDDING_DIMENSIONS = 384;
const VERCEL_CACHE_DIR = "/tmp/transformers-cache";

type TransformersModule = typeof import("@huggingface/transformers");

let extractorPromise: Promise<FeatureExtractionPipeline> | null = null;

async function loadTransformers(): Promise<TransformersModule> {
  if (process.env.VERCEL) {
    const require = createRequire(join(process.cwd(), "package.json"));
    const entry = require.resolve("@huggingface/transformers");
    const loaded = (await import(pathToFileURL(entry).href)) as
      | TransformersModule
      | { default: TransformersModule };

    return "pipeline" in loaded ? loaded : loaded.default;
  }

  return import("@huggingface/transformers");
}

function createVercelFileCache(root: string) {
  const filePathFor = (request: string) => join(root, request);

  return {
    async match(request: string) {
      const filePath = filePathFor(request);

      if (!existsSync(filePath)) {
        return undefined;
      }

      if (request.endsWith(".onnx")) {
        return filePath;
      }

      return new Response(readFileSync(filePath));
    },
    async put(request: string, response: Response) {
      const filePath = filePathFor(request);
      mkdirSync(dirname(filePath), { recursive: true });
      writeFileSync(filePath, Buffer.from(await response.arrayBuffer()));
    },
  };
}

async function getExtractor(): Promise<FeatureExtractionPipeline> {
  if (!extractorPromise) {
    extractorPromise = loadTransformers()
      .then(async ({ env, pipeline }) => {
        if (process.env.VERCEL) {
          mkdirSync(VERCEL_CACHE_DIR, { recursive: true });
          env.allowRemoteModels = true;
          env.allowLocalModels = true;
          env.useBrowserCache = false;
          env.useFSCache = false;
          env.useCustomCache = true;
          env.customCache = createVercelFileCache(VERCEL_CACHE_DIR);
          env.cacheDir = VERCEL_CACHE_DIR;

          const fetchImpl = env.fetch;
          env.fetch = async (input, init) => {
            const response = await fetchImpl(input, init);
            const buffer = await response.arrayBuffer();

            return new Response(buffer, {
              status: response.status,
              statusText: response.statusText,
              headers: response.headers,
            });
          };
        }

        return pipeline(
          "feature-extraction",
          MODEL_ID,
          process.env.VERCEL ? { cache_dir: VERCEL_CACHE_DIR, dtype: "q8" } : {}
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
