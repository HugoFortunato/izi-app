import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

import type { FeatureExtractionPipeline } from "@huggingface/transformers";

const MODEL_ID = "Xenova/paraphrase-multilingual-MiniLM-L12-v2";
const EMBEDDING_DIMENSIONS = 384;
const VERCEL_CACHE_DIR = "/tmp/transformers-cache";
const NODE_CJS_SUFFIX =
  "node_modules/@huggingface/transformers/dist/transformers.node.cjs";

type TransformersModule = typeof import("@huggingface/transformers");

let extractorPromise: Promise<FeatureExtractionPipeline> | null = null;

function findNodeCjs(): string | null {
  const roots = [process.cwd(), "/var/task"];
  let dir = process.cwd();

  for (let depth = 0; depth < 6; depth += 1) {
    roots.push(dir);
    const parent = join(dir, "..");
    if (parent === dir) {
      break;
    }
    dir = parent;
  }

  for (const root of roots) {
    const candidate = join(root, NODE_CJS_SUFFIX);
    if (existsSync(candidate)) {
      return candidate;
    }
  }

  return null;
}

function asTransformersModule(loaded: unknown): TransformersModule {
  if (loaded && typeof loaded === "object" && "pipeline" in loaded) {
    return loaded as TransformersModule;
  }

  if (
    loaded &&
    typeof loaded === "object" &&
    "default" in loaded &&
    loaded.default &&
    typeof loaded.default === "object" &&
    "pipeline" in loaded.default
  ) {
    return loaded.default as TransformersModule;
  }

  throw new Error("Transformers Node module did not export pipeline.");
}

async function loadTransformers(): Promise<TransformersModule> {
  const nodeCjs = findNodeCjs();

  if (nodeCjs) {
    const require = createRequire(nodeCjs);
    return asTransformersModule(require(nodeCjs));
  }

  if (process.env.VERCEL) {
    throw new Error(`Transformers Node entry missing (cwd=${process.cwd()}).`);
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
