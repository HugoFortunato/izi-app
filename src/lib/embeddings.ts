import { createWriteStream, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

import {
  env,
  pipeline as transformersPipeline,
} from "@huggingface/transformers";
import type { FeatureExtractionPipeline } from "@huggingface/transformers";

const MODEL_ID = "Xenova/paraphrase-multilingual-MiniLM-L12-v2";
const EMBEDDING_DIMENSIONS = 384;
const VERCEL_CACHE_DIR = "/tmp/transformers-cache";

let extractorPromise: Promise<FeatureExtractionPipeline> | null = null;

function asWebResponse(response: Response): Response {
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
}

function createVercelFileCache(root: string) {
  const filePathFor = (request: string) => join(root, request);

  return {
    async match(request: string) {
      const filePath = filePathFor(request);
      return existsSync(filePath) ? filePath : undefined;
    },
    async put(request: string, response: Response) {
      const filePath = filePathFor(request);
      mkdirSync(dirname(filePath), { recursive: true });

      if (!response.body) {
        throw new Error("Resposta vazia ao baixar o modelo de embeddings.");
      }

      await pipeline(
        Readable.fromWeb(
          response.body as import("node:stream/web").ReadableStream
        ),
        createWriteStream(filePath)
      );
    },
  };
}

async function getExtractor(): Promise<FeatureExtractionPipeline> {
  if (!extractorPromise) {
    extractorPromise = (async () => {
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
        env.fetch = async (input, init) =>
          asWebResponse(await fetchImpl(input, init));
      }

      return transformersPipeline("feature-extraction", MODEL_ID, {
        cache_dir: process.env.VERCEL ? VERCEL_CACHE_DIR : undefined,
      });
    })().catch((error) => {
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
