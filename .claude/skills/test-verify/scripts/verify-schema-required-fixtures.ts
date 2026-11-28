// Fixture runner for verify-schema-required.ts. Spawns the real script as a
// subprocess over each committed fixture dist tree under kit/fixtures/schema-required/
// and asserts the exit code, the exact multiset of stderr finding lines (prefix
// matching per expected entry) and, where the case pins it, empty stderr on pass.
// Each case.json carries `why` naming the criterion or decision the case proves.

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

interface FixtureCase {
  name: string;
  routes: string[];
  expect_exit: number;
  expect_findings: string[];
  expect_finding_count?: number;
  expect_empty_stderr?: boolean;
  why: string;
}

const SCRIPT = path.resolve(import.meta.dir, "verify-schema-required.ts");
const FIXTURE_ROOT = path.resolve(import.meta.dir, "..", "kit", "fixtures", "schema-required");

const fail = (messages: string[], message: string): void => {
  messages.push(message);
};

const runCase = (fixture: FixtureCase): string[] => {
  const errors: string[] = [];
  const dist = path.join(FIXTURE_ROOT, fixture.name, "dist");
  const result = spawnSync("bun", [SCRIPT, dist, ...fixture.routes], { encoding: "utf8" });
  const status = result.status ?? 1;
  if (status !== fixture.expect_exit) {
    fail(errors, `expected exit ${fixture.expect_exit}, got ${status}; stderr: ${result.stderr}`);
  }

  const lines = result.stderr.split("\n").filter((line) => line !== "");
  const remaining = [...lines];
  for (const expected of fixture.expect_findings) {
    const index = remaining.findIndex((line) => line.startsWith(expected));
    if (index === -1) {
      fail(errors, `missing finding ${expected}; stderr lines: ${JSON.stringify(lines)}`);
    } else {
      remaining.splice(index, 1);
    }
  }
  if (fixture.expect_finding_count !== undefined && lines.length !== fixture.expect_finding_count) {
    fail(errors, `expected ${fixture.expect_finding_count} finding lines, got ${lines.length}: ${JSON.stringify(lines)}`);
  }
  if (fixture.expect_empty_stderr === true && lines.length > 0) {
    fail(errors, `expected empty stderr, got: ${JSON.stringify(lines)}`);
  }
  return errors;
};

let passed = 0;
let failed = 0;

for (const entry of fs.readdirSync(FIXTURE_ROOT).sort()) {
  const casePath = path.join(FIXTURE_ROOT, entry, "case.json");
  if (!fs.existsSync(casePath)) continue;
  const fixture = JSON.parse(fs.readFileSync(casePath, "utf8")) as FixtureCase;
  const errors = runCase(fixture);
  if (errors.length === 0) {
    passed += 1;
    console.log(`  [PASS] ${fixture.name}`);
  } else {
    failed += 1;
    console.log(`  [FAIL] ${fixture.name}`);
    for (const error of errors) console.log(`    ${error}`);
  }
}

console.log(`\nResults: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
