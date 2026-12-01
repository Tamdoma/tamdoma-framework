#!/usr/bin/env bun
// accept-covered-edits criterion 5: a consumer whose installed updater
// predates this leaf completes an accepted run on its first update. The
// installed updater is the pre-leaf runner pinned at the leaf's base
// commit; it knows nothing of FRAMEWORK_UPDATE_ACCEPT, so the accepted run
// exits 0 only because its delegation forwards the environment to the
// incoming release's updater. The first run (no variable) exits 2.
// Lives in framework-history/ (repair round 1, review F4): the pin reads
// framework history, so this fixture is release-dropped with the rest of
// the folder and never runs in a consumer; requirePinned reports SKIP in
// a shallow framework checkout.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

import {
  ACCEPT_ENV,
  RUNNER_PATH,
  WORKTREE_ROOT,
  assertCommitDelta,
  assertMarker,
  cleanupPair,
  git,
  requirePinned,
  setupPair,
  spawnRunner,
  writeFile,
} from "../fixture-harness";
import type { Pair } from "../fixture-harness";

const NL: string = String.fromCharCode(10);
// The leaf's merge-base commit: the pre-leaf updater generation this
// fixture installs in the consumer. Pinned, never HEAD: after this leaf
// lands, HEAD's runner knows the variable and the premise is gone.
const PRE_LEAF_BASE: string = "62a67b1670a48179bf694700b76396d29fef9635";
const RUNNER_REL: string = ".claude/skills/admin-factory-update/scripts/run-factory-update.ts";
const ROOT_FILES_REL: string = ".claude/skills/admin-factory-update/scripts/root-files.ts";
const A: string = ".claude/keep.md";
const B: string = "docs/keep.md";
const RELEASE_A: string = "# Framework" + NL + NL + "Changed upstream A." + NL;
const RELEASE_B: string = "# Docs" + NL + NL + "Changed upstream B." + NL;

const showAt = (sha: string, rel: string): string => {
  const out: string = execFileSync("git", ["-C", WORKTREE_ROOT, "show", sha + ":" + rel], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (!out.includes("runUpdateWithGenesis")) {
    throw new Error("fixture setup wrong: pinned pre-leaf runner text unexpected");
  }
  if (out.includes(ACCEPT_ENV)) {
    throw new Error("fixture setup wrong: pinned runner already knows " + ACCEPT_ENV);
  }
  return out;
};

// The pin guard precedes the first git show: on a shallow worktree the
// show itself would fatal and report FAIL instead of SKIP.
requirePinned(WORKTREE_ROOT, [PRE_LEAF_BASE]);
const preLeafRunner: string = showAt(PRE_LEAF_BASE, RUNNER_REL);
const preLeafRootFiles: string = execFileSync("git", ["-C", WORKTREE_ROOT, "show", PRE_LEAF_BASE + ":" + ROOT_FILES_REL], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const postLeafRunner: string = readFileSync(RUNNER_PATH, "utf8");
const postLeafRootFiles: string = readFileSync(path.join(WORKTREE_ROOT, ROOT_FILES_REL), "utf8");
if (!postLeafRunner.includes(ACCEPT_ENV)) {
  throw new Error("fixture premise gone: the live runner does not read " + ACCEPT_ENV);
}

const pair: Pair = setupPair({
  frameworkBase: {
    [RUNNER_REL]: preLeafRunner,
    [ROOT_FILES_REL]: preLeafRootFiles,
  },
  frameworkUpdate: {
    [RUNNER_REL]: postLeafRunner,
    [ROOT_FILES_REL]: postLeafRootFiles,
    [A]: RELEASE_A,
    [B]: RELEASE_B,
  },
  consumerExtraFiles: {
    [A]: "# Framework" + NL + NL + "Consumer fix A." + NL,
    [B]: "# Docs" + NL + NL + "Consumer fix B." + NL,
  },
});
const release: string = pair.releaseSha as string;
const consumerRunner: string = path.join(pair.consumerDir, RUNNER_REL);
const banner: string = "Running the release updater from " + release + ".";

// The installed pre-leaf updater delegates and stops: exit 2 with the
// banner, both edits listed, no commit.
const stopped = spawnRunner(consumerRunner, pair.consumerDir, []);
if (stopped.exitCode !== 2) {
  throw new Error("pre-leaf first run: expected exit 2, got " + String(stopped.exitCode) + " out=" + stopped.stdout.slice(0, 500) + " err=" + stopped.stderr.slice(0, 500));
}
if (!stopped.stderr.includes(banner)) {
  throw new Error("pre-leaf first run: delegation banner missing: " + JSON.stringify(stopped.stderr.slice(0, 500)));
}
if (!stopped.stderr.includes(A) || !stopped.stderr.includes(B)) {
  throw new Error("pre-leaf first run: stop list missing an edit: " + JSON.stringify(stopped.stderr.slice(0, 500)));
}
assertCommitDelta(pair.consumerDir, pair.pre, 0);
process.stdout.write("accept-release-runner-first-stop-ok" + NL);

// The same installed updater with the variable set: the pre-leaf parent
// cannot read the variable itself, so a zero exit proves its delegation
// forwarded the environment to the incoming updater.
writeFile(pair.tmpRoot, "accept.json", JSON.stringify([
  { path: A, reason: "the release rewrote this section for #956" },
  { path: B, reason: "the release carries the same fix in other words" },
]) + NL);
const acceptFile: string = path.join(pair.tmpRoot, "accept.json");
const done = spawnRunner(consumerRunner, pair.consumerDir, [], { env: { [ACCEPT_ENV]: acceptFile } });
if (done.exitCode !== 0) {
  throw new Error("pre-leaf accepted run: expected exit 0, got " + String(done.exitCode) + " out=" + done.stdout.slice(0, 500) + " err=" + done.stderr.slice(0, 500));
}
if (!done.stdout.includes(banner)) {
  throw new Error("pre-leaf accepted run: success banner missing on stdout: " + JSON.stringify(done.stdout.slice(0, 500)));
}
for (const [rel, want] of [[A, RELEASE_A], [B, RELEASE_B]] as const) {
  const got: string = readFileSync(path.join(pair.consumerDir, rel), "utf8");
  if (got !== want) {
    throw new Error("pre-leaf accepted run: " + rel + " not at release bytes: " + JSON.stringify(got));
  }
}
const body: string = git(pair.consumerDir, ["log", "-1", "--format=%B"]);
if (!body.includes("Took the release for covered local edits:")) {
  throw new Error("pre-leaf accepted run: commit body missing the accepted list: " + JSON.stringify(body.slice(0, 400)));
}
if (!body.includes(A + ": the release rewrote this section for #956") || !body.includes(B + ": the release carries the same fix in other words")) {
  throw new Error("pre-leaf accepted run: commit body missing a reason line: " + JSON.stringify(body.slice(0, 400)));
}
assertMarker(pair.consumerDir, release);
assertCommitDelta(pair.consumerDir, pair.pre, 1);
cleanupPair(pair);
process.stdout.write("accept-release-runner-accepted-ok" + NL);
