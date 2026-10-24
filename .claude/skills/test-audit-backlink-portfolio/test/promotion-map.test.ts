import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// promotion-script leaf, criterion 5/6 proofs: the before-merge map check is
// the single home of the nine-source promotion map; every map source must be
// a writer-declared outputs_written entry and every declared run-folder output
// must be mapped or excluded. Each direction is shown red on a fixture skill
// tree; the live skill tree is asserted green. Deletion of smoke-promotion.ts
// and the package.json lane swap are asserted here so absence checks stay
// next to the replacement they prove.

const skillRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = join(skillRoot, "..", "..", "..");
const verifier = join(skillRoot, "scripts", "verify-promotion-map.ts");
const fixtureRoot = join(skillRoot, "test", "fixtures", "promotion-map");

interface RunResult {
  status: number;
  stdout: string;
  stderr: string;
}

const runVerifier = (extraArgs: string[] = []): RunResult => {
  const result = Bun.spawnSync(["bun", verifier, ...extraArgs], {
    stdout: "pipe",
    stderr: "pipe",
  });
  return { status: result.exitCode, stdout: result.stdout.toString(), stderr: result.stderr.toString() };
};

describe("verify-promotion-map", () => {
  // Prevents promoting a run-folder output no writer declares, or leaving a
  // declared output neither mapped nor excluded, so the promoted pack silently
  // gains or loses an artifact. Accepts a new mapped source once its writer
  // declares it in outputs_written.
  test("the live skill tree pairs every mapped source with a writer declaration", () => {
    const result = runVerifier();
    expect(`${result.status}: ${result.stderr.trim()}`).toBe("0: ");
  });

  test("a declared run-folder output that is neither mapped nor excluded fails naming its path", () => {
    const result = runVerifier(["--skill-root", join(fixtureRoot, "unmapped-declared-output")]);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("declared-output-unmapped");
    expect(result.stderr).toContain("extra-report.json");
  });

  test("a map source with no writer outputs_written entry fails naming the source", () => {
    const result = runVerifier(["--skill-root", join(fixtureRoot, "undeclared-map-source")]);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("map-source-undeclared");
    expect(result.stderr).toContain("analysis/link-grades.json");
  });
});

describe("promotion smoke removal and wiring", () => {
  // Prevents the retired smoke-promotion lane from returning, or the map test
  // from dropping out of the verify closure so promotion runs unchecked at
  // merge. The once-run copy lives in framework:verify:cheap (dedup leaf).
  test("smoke-promotion.ts is deleted and its package lane replaced", () => {
    expect(existsSync(join(skillRoot, "scripts", "smoke-promotion.ts"))).toBe(false);
    const scripts = (JSON.parse(readFileSync(join(repoRoot, "package.json"), "utf8")) as { scripts: Record<string, string> }).scripts;
    expect(Object.keys(scripts)).not.toContain("test:backlink-promotion-smoke");
    expect(scripts["test:backlink-promotion-map"]).toContain("promotion-map.test.ts");
    expect(scripts["framework:verify:cheap"]).toContain("test:backlink-promotion-map");
    expect(scripts["framework:verify:cheap"]).not.toContain("test:backlink-promotion-smoke");
  });
});
