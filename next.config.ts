import type { NextConfig } from "next";

const supabaseHostname = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : "*.supabase.co";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@huggingface/transformers", "onnxruntime-web"],
  outputFileTracingIncludes: {
    "/search": [
      "./node_modules/@huggingface/transformers/dist/**",
      "./node_modules/onnxruntime-web/**",
    ],
    "/search/**": [
      "./node_modules/@huggingface/transformers/dist/**",
      "./node_modules/onnxruntime-web/**",
    ],
    "/api/search": [
      "./node_modules/@huggingface/transformers/dist/**",
      "./node_modules/onnxruntime-web/**",
    ],
    "/api/search/**": [
      "./node_modules/@huggingface/transformers/dist/**",
      "./node_modules/onnxruntime-web/**",
    ],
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
