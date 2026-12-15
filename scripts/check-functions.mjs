#!/usr/bin/env node
// Controleert dat api/ niet meer dan 12 serverless functions oplevert. Op het
// Vercel Hobby-plan is elk bestand in api/ één function, met maximaal 12 per
// deployment; daarboven faalt de deploy. Bestanden en mappen die met `_` of `.`
// beginnen worden door Vercel niet gepubliceerd en tellen niet mee, net als
// .d.ts-bestanden. Optioneel mapargument (voor tests): node check-functions.mjs <map>
import { readdirSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_FUNCTIONS = 12;
const EXTENSIONS = /\.(js|mjs|cjs|ts)$/;

function collect(dir, base = dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith("_") || entry.name.startsWith(".")) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...collect(full, base));
    else if (EXTENSIONS.test(entry.name) && !entry.name.endsWith(".d.ts")) {
      out.push(full.slice(base.length + 1).replace(/\\/g, "/"));
    }
  }
  return out;
}

const root = process.argv[2]
  ? resolve(process.argv[2])
  : join(dirname(fileURLToPath(import.meta.url)), "..", "api");

const functions = collect(root).sort();

if (functions.length > MAX_FUNCTIONS) {
  console.error(`functions-limiet gefaald: ${functions.length} functions, maximaal ${MAX_FUNCTIONS} (Vercel Hobby).`);
  for (const f of functions) console.error(`  ${f}`);
  console.error("Geef een handler een `_`-prefix of voeg routes samen; zie docs/DEPLOY.md.");
  process.exit(1);
}
console.log(`functions-limiet OK: ${functions.length} van maximaal ${MAX_FUNCTIONS}.`);
