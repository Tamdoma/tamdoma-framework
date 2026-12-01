#!/usr/bin/env bun
// accept-covered-edits criterion 4 (stop text half): the exit-2 stop names
// FRAMEWORK_UPDATE_ACCEPT, the installed commit and the incoming commit
// whenever local edits are listed, and omits the variable when only
// shared-root stops are listed.

import {
  ACCEPT_ENV,
  SEED_LINE,
  acceptGuidance,
  assertCommitDelta,
  assertTreeUnchanged,
  cleanupPair,
  runRunner,
  setupPair,
  snapshotInventory,
  writeFile,
} from "./fixture-harness";
import type { Pair, RunResult } from "./fixture-harness";
import path from "node:path";

const NL: string = String.fromCharCode(10);
const BEGIN: string = "# >>> tamdoma-framework >>>";
const END: string = "# <<< tamdoma-framework <<<";
const A: string = ".claude/keep.md";

const expectExactStderr = (label: string, run: RunResult, want: string): void => {
  if (run.stderr !== want) {
    throw new Error(label + ": stderr mismatch, got " + JSON.stringify(run.stderr) + " want " + JSON.stringify(want));
  }
};

const gitignoreStop = (): { update: Record<string, string>; consumer: Record<string, string> } => ({
  update: { ".gitignore": BEGIN + NL + "node_modules/" + NL + "dist/" + NL + END + NL },
  consumer: { ".gitignore": BEGIN + NL + "consumer-inside" + NL + END + NL + "consumer-rule" + NL },
});

// local-edit-stop-text: one local edit, exact stderr is the path line plus
// the guidance naming the variable and both commits.
{
  const pair: Pair = setupPair({
    frameworkUpdate: { [A]: "# Framework" + NL + NL + "Changed upstream." + NL },
    consumerExtraFiles: { [A]: "# Framework" + NL + NL + "Consumer edit." + NL },
  });
  const before = snapshotInventory(pair.consumerDir);
  const stopped = runRunner(pair.consumerDir, []);
  if (stopped.exitCode !== 2) {
    throw new Error("local-edit stop text: expected exit 2, got " + String(stopped.exitCode) + " err=" + stopped.stderr.slice(0, 500));
  }
  expectExactStderr("local-edit stop text", stopped, A + NL + acceptGuidance(pair.oldReleaseSha, pair.releaseSha as string) + NL);
  const text: string = stopped.stderr;
  if (!text.includes(ACCEPT_ENV) || !text.includes(pair.oldReleaseSha) || !text.includes(pair.releaseSha as string)) {
    throw new Error("local-edit stop text: guidance missing the variable or a commit: " + JSON.stringify(text.slice(0, 500)));
  }
  assertTreeUnchanged(pair.consumerDir, before, pair.pre);
  assertCommitDelta(pair.consumerDir, pair.pre, 0);
  cleanupPair(pair);
  process.stdout.write("accept-stop-text-local-edit-ok" + NL);
}

// shared-only-stop-omits-variable: a shared-root stop alone prints only the
// seed line, no variable, no commits.
{
  const shared = gitignoreStop();
  const pair: Pair = setupPair({
    frameworkUpdate: shared.update,
    consumerExtraFiles: shared.consumer,
  });
  const before = snapshotInventory(pair.consumerDir);
  const stopped = runRunner(pair.consumerDir, []);
  if (stopped.exitCode !== 2) {
    throw new Error("shared-only stop: expected exit 2, got " + String(stopped.exitCode) + " err=" + stopped.stderr.slice(0, 500));
  }
  expectExactStderr("shared-only stop", stopped, ".gitignore" + NL + SEED_LINE + NL);
  if (stopped.stderr.includes(ACCEPT_ENV) || stopped.stderr.includes(pair.oldReleaseSha)) {
    throw new Error("shared-only stop: variable or commit leaked into the shared-only stop text: " + JSON.stringify(stopped.stderr.slice(0, 500)));
  }
  assertTreeUnchanged(pair.consumerDir, before, pair.pre);
  assertCommitDelta(pair.consumerDir, pair.pre, 0);
  cleanupPair(pair);
  process.stdout.write("accept-stop-text-shared-only-ok" + NL);
}

// mixed-list-uses-guidance: one local edit plus a shared-root stop lists
// the edit line, then the shared stop line, then the full guidance.
{
  const shared = gitignoreStop();
  const pair: Pair = setupPair({
    frameworkUpdate: { [A]: "# Framework" + NL + NL + "Changed upstream." + NL, ...shared.update },
    consumerExtraFiles: { [A]: "# Framework" + NL + NL + "Consumer edit." + NL, ...shared.consumer },
  });
  const before = snapshotInventory(pair.consumerDir);
  const stopped = runRunner(pair.consumerDir, []);
  if (stopped.exitCode !== 2) {
    throw new Error("mixed stop: expected exit 2, got " + String(stopped.exitCode) + " err=" + stopped.stderr.slice(0, 500));
  }
  expectExactStderr("mixed stop", stopped, A + NL + ".gitignore" + NL + acceptGuidance(pair.oldReleaseSha, pair.releaseSha as string) + NL);
  assertTreeUnchanged(pair.consumerDir, before, pair.pre);
  assertCommitDelta(pair.consumerDir, pair.pre, 0);
  // Repair-round-1 reproduction of review F1 (realistic source: the
  // consumer agent following the stop output on a mixed run): after the
  // only owned edit is accepted, the rerun lists no local edit at all —
  // only the shared stop — so the variable and the commits must be gone
  // and the guidance is the bare seed line.
  writeFile(pair.tmpRoot, "accept.json", JSON.stringify([{ path: A, reason: "the release reworded the same note" }]) + NL);
  const acceptedBefore = snapshotInventory(pair.consumerDir);
  const rerun = runRunner(pair.consumerDir, [], { env: { [ACCEPT_ENV]: path.join(pair.tmpRoot, "accept.json") } });
  if (rerun.exitCode !== 2) {
    throw new Error("mixed-after-acceptance: expected exit 2, got " + String(rerun.exitCode) + " err=" + rerun.stderr.slice(0, 500));
  }
  expectExactStderr("mixed-after-acceptance", rerun, ".gitignore" + NL + SEED_LINE + NL);
  if (rerun.stderr.includes(ACCEPT_ENV) || rerun.stderr.includes(pair.oldReleaseSha) || rerun.stderr.includes(pair.releaseSha as string)) {
    throw new Error("mixed-after-acceptance: variable or commit leaked into the shared-only output: " + JSON.stringify(rerun.stderr.slice(0, 500)));
  }
  assertTreeUnchanged(pair.consumerDir, acceptedBefore, pair.pre);
  assertCommitDelta(pair.consumerDir, pair.pre, 0);
  cleanupPair(pair);
  process.stdout.write("accept-stop-text-mixed-ok" + NL);
}
