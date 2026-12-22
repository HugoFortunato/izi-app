import type { NextConfig } from "next";

const supabaseHostname = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : "*.supabase.co";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@huggingface/transformers"],
  outputFileTracingIncludes: {
    "/search": ["./src/vendor/transformers.web.js"],
    "/search/**": ["./src/vendor/transformers.web.js"],
    "/api/search": ["./src/vendor/transformers.web.js"],
    "/api/search/**": ["./src/vendor/transformers.web.js"],
    "/*": ["./src/vendor/transformers.web.js"],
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
