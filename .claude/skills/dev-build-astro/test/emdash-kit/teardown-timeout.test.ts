import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// selftest-in-core: bun's default per-hook timeout (~5 s) fires on a fixture
// dispose while parallel core members saturate I/O; the failure surfaces as an
// unnamed hook timeout in test:emdash-kit. Every createFixtureRoot caller that
// disposes in afterAll must declare its own hook timeout.

const DIR = __dirname;

function afterAllCalls(src: string): boolean[] {
  // For each afterAll(, find the first `});` or `}, <digits>);` that ends it.
  return [...src.matchAll(/afterAll\(/g)].map((m) => {
    const window = src.slice(m.index, (m.index ?? 0) + 1000);
    const bare = window.search(/\}\s*\)\s*;/);
    const withTimeout = window.search(/\}\s*,\s*\d[\d_]*\s*\)\s*;/);
    return withTimeout !== -1 && (bare === -1 || withTimeout < bare);
  });
}

for (const file of ["cache-response.test.ts", "worker-response.test.ts"]) {
  test(`${file} afterAll dispose hooks carry an explicit timeout`, () => {
    const src = readFileSync(join(DIR, file), "utf8");
    const calls = afterAllCalls(src);
    expect(calls.length, `${file}: expected at least one afterAll`).toBeGreaterThan(0);
    for (const hasTimeout of calls) {
      expect(hasTimeout, `${file}: afterAll without an explicit timeout`).toBe(true);
    }
  });
}
