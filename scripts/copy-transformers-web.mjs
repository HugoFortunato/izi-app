import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const packageDir = join(root, "node_modules/@huggingface/transformers");
const distDir = join(packageDir, "dist");
const webEntry = join(distDir, "transformers.web.js");
const vendorDest = join(root, "src/vendor/transformers.web.js");

mkdirSync(dirname(vendorDest), { recursive: true });
copyFileSync(webEntry, vendorDest);

if (!process.env.VERCEL) {
  process.exit(0);
}

copyFileSync(webEntry, join(distDir, "transformers.node.mjs"));

const packageJsonPath = join(packageDir, "package.json");
const packageJson = JSON.parse(readFileSync(packageJsonPath, "utf8"));

packageJson.exports = {
  ...packageJson.exports,
  node: {
    import: {
      types: "./types/transformers.d.ts",
      default: "./dist/transformers.web.js",
    },
    require: {
      types: "./types/transformers.d.ts",
      default: "./dist/transformers.web.js",
    },
  },
};

writeFileSync(
  `${packageJsonPath}`,
  `${JSON.stringify(packageJson, null, 2)}\n`
);
