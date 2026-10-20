import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// selftest-in-core: bun's default per-hook timeout (~5 s) fires on a fixture
// dispose while parallel core members saturate I/O; the failure surfaces as an
// unnamed hook timeout in test:emdash-kit. Every createFixtureRoot caller that
// disposes in afterAll must declare its own hook timeout.

const DIR = __dirname;
const HOOK_TIMEOUT = /afterAll\(\s*\(?[^)]*\)?\s*[^,]*=>[^,]*,[\s\d_]+\)/;

for (const file of ["cache-response.test.ts", "worker-response.test.ts"]) {
  test(`${file} afterAll dispose hooks carry an explicit timeout`, () => {
    const src = readFileSync(join(DIR, file), "utf8");
    const hooks = src.match(/afterAll\([\s\S]*?(?=\n\S|$)/g) ?? [];
    expect(hooks.length, `${file}: expected at least one afterAll`).toBeGreaterThan(0);
    for (const hook of hooks) {
      expect(hook, `${file}: afterAll without an explicit timeout`).toMatch(HOOK_TIMEOUT);
    }
  });
}
