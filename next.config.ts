import type { NextConfig } from "next";

const supabaseHostname = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : "*.supabase.co";

const embeddingTraceFiles = [
  "node_modules/@huggingface/transformers/package.json",
  "node_modules/@huggingface/transformers/dist/transformers.node.mjs",
  "node_modules/@huggingface/transformers/dist/transformers.node.cjs",
  "node_modules/onnxruntime-node/dist/**",
  "node_modules/onnxruntime-node/package.json",
  "node_modules/onnxruntime-node/bin/napi-v6/linux/x64/onnxruntime_binding.node",
  "node_modules/onnxruntime-node/bin/napi-v6/linux/x64/libonnxruntime.so.1",
  "node_modules/onnxruntime-node/bin/napi-v6/linux/x64/libonnxruntime_providers_shared.so",
  "node_modules/onnxruntime-common/**",
];

const embeddingTraceExcludes = [
  "node_modules/onnxruntime-node/bin/napi-v6/darwin/**",
  "node_modules/onnxruntime-node/bin/napi-v6/win32/**",
  "node_modules/onnxruntime-node/bin/napi-v6/linux/arm64/**",
  "node_modules/onnxruntime-node/bin/napi-v6/linux/x64/libonnxruntime_providers_cuda.so",
  "node_modules/onnxruntime-node/bin/napi-v6/linux/x64/libonnxruntime_providers_tensorrt.so",
];

const nextConfig: NextConfig = {
  serverExternalPackages: ["@huggingface/transformers", "onnxruntime-node"],
  outputFileTracingIncludes: {
    "**": embeddingTraceFiles,
    "/app/api/search": embeddingTraceFiles,
    "/app/search": embeddingTraceFiles,
    "/api/search": embeddingTraceFiles,
    "/search": embeddingTraceFiles,
  },
  outputFileTracingExcludes: {
    "**": embeddingTraceExcludes,
  },
  webpack: (config, { isServer }) => {
    if (isServer) {
      config.resolve.conditionNames = ["node", "import", "require", "default"];
    }

    return config;
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "3mb",
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "hebbkx1anhila5yf.public.blob.vercel-storage.com",
      },
      {
        protocol: "https",
        hostname: supabaseHostname,
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
};

export default nextConfig;
