import { expect, test } from "bun:test";
import { readFileSync } from "fs";
import { createHash } from "crypto";
import path from "path";

// One-line overlap: deploy-core.ts differs from HEAD only by the export
// keyword on the loadAnalyticsHeaders declaration. Strip that token, hash
// the rest, and compare to the committed hash of the HEAD file.
const EXPECTED_HASH = "8025abe597f9ef5ac09046d9acdd5f64fea08b1717db4ad8b3ec6f0dc116bff3";
const EXPORT_TOKEN = "export const loadAnalyticsHeaders";
const STRIPPED_TOKEN = "const loadAnalyticsHeaders";

test("deploy-core overlap is the one export line only", () => {
  const target = path.join(
    import.meta.dir,
    "..",
    "..",
    "dev-cf-workers-deploy",
    "scripts",
    "deploy-core.ts"
  );
  const content: string = readFileSync(target, "utf8");
  const occurrences: number = content.split(EXPORT_TOKEN).length - 1;
  expect(occurrences).toBe(1);
  const stripped: string = content.replace(EXPORT_TOKEN, STRIPPED_TOKEN);
  const hash: string = createHash("sha256").update(stripped).digest("hex");
  expect(hash).toBe(EXPECTED_HASH);
});
