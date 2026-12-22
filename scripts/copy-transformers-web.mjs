import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = join(
  root,
  "node_modules/@huggingface/transformers/dist/transformers.web.js"
);
const destination = join(root, "src/vendor/transformers.web.js");

mkdirSync(dirname(destination), { recursive: true });
copyFileSync(source, destination);
