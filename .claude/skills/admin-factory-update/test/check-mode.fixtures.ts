#!/usr/bin/env bun

import { cleanupPair, git, outcomeOf, reportOf, runRunner, setupPair, skillMd } from "./fixture-harness";

let passed = 0;
const assert = (condition: boolean, message: string): void => {
  if (!condition) { throw new Error(`FAIL: ${message}`); }
  passed += 1;
};

const snapshot = (dir: string): string => [
  git(dir, ["status", "--porcelain"]),
  git(dir, ["for-each-ref"]),
  git(dir, ["config", "--list", "--local"]),
].join("\n---\n");

// AT_RISK pair: committed overlap between consumer and upstream.
const sharedOld = skillMd("dev-shared");
const pA = setupPair({
  frameworkBase: { ".claude/skills/dev-shared/SKILL.md": sharedOld },
  frameworkUpdate: { ".claude/skills/dev-shared/SKILL.md": sharedOld + "# upstream tweak\n" },
  consumerExtraFiles: { ".claude/skills/dev-shared/SKILL.md": sharedOld + "# consumer tweak\n" },
});
const beforeA = snapshot(pA.consumerDir);
const rA = runRunner(pA.consumerDir, ["--check"]);
assert(rA.exitCode === 0, `--check exits 0, got ${rA.exitCode}: ${rA.stderr.slice(0, 300)}`);
assert(outcomeOf(rA) === "done", "--check outcome is done");
const repA = reportOf(rA);
assert(repA["verdict"] === "AT_RISK", "--check reports the AT_RISK verdict");
assert(typeof repA["local_sha"] === "string" && typeof repA["upstream_sha"] === "string", "--check verdict carries both SHAs");
assert((repA["at_risk_paths"] as string[]).indexOf(".claude/skills/dev-shared/SKILL.md") >= 0, "--check names the overlapping path");
assert(snapshot(pA.consumerDir) === beforeA, "--check changes no status, ref, or config byte");
// A broken tamdomasource URL cannot affect --check: it never fetches.
git(pA.consumerDir, ["remote", "set-url", "tamdomasource", "https://invalid.example.com/broken.git"]);
const rA2 = runRunner(pA.consumerDir, ["--check"]);
assert(rA2.exitCode === 0, "--check with broken remote still exits 0");
assert(reportOf(rA2)["verdict"] === "AT_RISK", "--check with broken remote still reports AT_RISK");
cleanupPair(pA);

// Absent release ref -> NOT_DETERMINED.
const pB = setupPair({ publishRelease: false });
const beforeB = snapshot(pB.consumerDir);
const rB = runRunner(pB.consumerDir, ["--check"]);
assert(rB.exitCode === 0, "--check without release exits 0");
const repB = reportOf(rB);
assert(repB["verdict"] === "NOT_DETERMINED", "absent release ref yields NOT_DETERMINED");
assert(String(repB["indeterminate_reason"]).includes("absent"), "NOT_DETERMINED names the absent ref");
assert(snapshot(pB.consumerDir) === beforeB, "--check without release changes no byte");
cleanupPair(pB);

// Clean pair -> VERIFIED_CLEAR.
const pC = setupPair({});
const rC = runRunner(pC.consumerDir, ["--check"]);
assert(rC.exitCode === 0, "--check on clean pair exits 0");
assert(reportOf(rC)["verdict"] === "VERIFIED_CLEAR", "clean pair yields VERIFIED_CLEAR");
cleanupPair(pC);

console.log(`admin-factory-update check-mode fixtures: ${passed} assertions passed`);
