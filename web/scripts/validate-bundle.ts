/**
 * Build gate: fails (exit 1) when bundle.json does not match the Zod contract, or when the
 * pydantic JSON Schema (out/bundle.schema.json) has fields the Zod schema does not know.
 */
import fs from "node:fs";
import path from "node:path";
import { Bundle, SHAPES } from "../src/lib/schema";

const root = path.resolve(__dirname, "..");
const bundlePath = path.join(root, "src/data/bundle.json");
const schemaPath = path.join(root, "..", "out", "bundle.schema.json");

let failed = false;
const parsed = Bundle.safeParse(JSON.parse(fs.readFileSync(bundlePath, "utf8")));
if (!parsed.success) {
  console.error("bundle.json does not match the Zod contract:");
  for (const issue of parsed.error.issues.slice(0, 20)) console.error(`  ${issue.path.join(".")}: ${issue.message}`);
  failed = true;
}

if (fs.existsSync(schemaPath)) {
  const js = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
  const defs: Record<string, { properties?: Record<string, unknown> }> = { ...(js.$defs ?? {}), Bundle: js };
  for (const [name, shape] of Object.entries(SHAPES)) {
    const props = Object.keys(defs[name]?.properties ?? {});
    const missing = props.filter((p) => !(p in shape.shape));
    if (!defs[name]) {
      console.error(`JSON Schema has no definition ${name}`);
      failed = true;
    } else if (missing.length) {
      console.error(`Zod schema ${name} is missing fields from the pydantic contract: ${missing.join(", ")}`);
      failed = true;
    }
  }
}

if (failed) process.exit(1);
const b = parsed.data!;
console.log(
  `bundle.json OK (schema ${b.schema_version}): ${b.sources.length} sources, ${b.voices.length} voices, ${b.claims.length} claims`,
);
