import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { indexProfessional } from "../src/lib/professional-embedding";
import { createAdminClient } from "../src/utils/supabase/admin";

function loadLocalEnv() {
  const envPath = resolve(process.cwd(), ".env.local");
  const text = readFileSync(envPath, "utf8");

  for (const line of text.split("\n")) {
    const trimmed = line.trim();

    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const separator = trimmed.indexOf("=");

    if (separator < 1) {
      continue;
    }

    const key = trimmed.slice(0, separator).trim();
    const value = trimmed
      .slice(separator + 1)
      .trim()
      .replace(/^['"]|['"]$/g, "");

    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

async function main() {
  loadLocalEnv();

  const supabase = createAdminClient();
  const { data, error } = await supabase.from("professionals").select("id");

  if (error) {
    throw error;
  }

  const ids = (data ?? [])
    .map((row) => row.id)
    .filter((id): id is string => typeof id === "string");

  let ok = 0;
  let failed = 0;

  for (const id of ids) {
    try {
      await indexProfessional(supabase, id);
      ok += 1;
      console.error(`indexed ${id}`);
    } catch (reason) {
      failed += 1;
      console.error(`failed ${id}`, reason);
    }
  }

  console.error(`done: ${ok} ok, ${failed} failed, ${ids.length} total`);

  if (failed > 0) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
