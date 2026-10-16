// Planned test for workers-replay criterion 5: no Bun.spawn handler in the
// Workers deploy tests may answer a wrangler argv with a bare "{}"; every
// answer comes from a recording or is labelled `// unrecorded:` on the line.

import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";

const TEST_DIR = path.resolve(import.meta.dir);

test("no Bun.spawn handler answers a wrangler argv with an unlabelled {}", () => {
  const violations: string[] = [];
  for (const file of ["deploy-core.test.ts", "emdash-profile.test.ts"]) {
    const lines = readFileSync(path.join(TEST_DIR, file), "utf-8").split("\n");
    let inSpawnHandler = false;
    lines.forEach((line, index) => {
      if (/Bun\.spawn\s*=\s*originalSpawn/.test(line)) inSpawnHandler = false;
      else if (/Bun\.spawn\s*=/.test(line)) inSpawnHandler = true;
      if (line.includes("unrecorded")) return;
      const answersEmpty = line.includes(`"{}"`) && (inSpawnHandler || /\bstdout\b|streamFrom/.test(line));
      if (answersEmpty) violations.push(`${file}:${index + 1}`);
      if (/as typeof Bun\.spawn/.test(line)) inSpawnHandler = false;
    });
  }
  expect(violations).toEqual([]);
});
