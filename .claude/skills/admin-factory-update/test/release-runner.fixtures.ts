#!/usr/bin/env bun
// A release whose updater differs from the running copy runs the release's
// updater instead, once, with the consumer tree untouched by the old copy.
// A release runner that does not know the guard never takes over.

import { readFileSync, writeFileSync } from "node:fs";
import { RUNNER_PATH, SEED_LINE, assertCommitDelta, cleanupPair, runRunner, setupPair } from "./fixture-harness";

const NL: string = String.fromCharCode(10);
const RUNNER_REL: string = ".claude/skills/admin-factory-update/scripts/run-factory-update.ts";

{
  const stub: string = [
    "process.stdout.write(\"release-runner-stub \" + String(process.env.TAMDOMA_FACTORY_UPDATE_RELEASE_RUNNER) + \" \" + process.argv.slice(2).join(\" \") + \"\\n\");",
    "process.exit(7);",
    "",
  ].join(NL);
  const pair = setupPair({ frameworkUpdate: { [RUNNER_REL]: stub } });
  const release: string = pair.releaseSha as string;
  const result = runRunner(pair.consumerDir, ["--check"]);
  if (result.exitCode !== 7) {
    throw new Error("release runner exit not propagated: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 500) + " err=" + result.stderr.slice(0, 500));
  }
  if (!result.stdout.includes("release-runner-stub " + release + " --check")) {
    throw new Error("release runner not run with release env and args: " + result.stdout.slice(0, 500));
  }
  assertCommitDelta(pair.consumerDir, pair.pre, 0);
  cleanupPair(pair);
  process.stdout.write("release-runner-handoff-ok" + NL);
}

{
  const pair = setupPair({ frameworkUpdate: { [RUNNER_REL]: "// TAMDOMA_FACTORY_UPDATE_RELEASE_RUNNER" + NL + "process.exit(9);" + NL } });
  const release: string = pair.releaseSha as string;
  const result = runRunner(pair.consumerDir, ["--check"], { env: { TAMDOMA_FACTORY_UPDATE_RELEASE_RUNNER: release } });
  if (result.exitCode === 9) {
    throw new Error("release runner handed off again under its own guard");
  }
  cleanupPair(pair);
  process.stdout.write("release-runner-guard-ok" + NL);
}

{
  const pair = setupPair({ frameworkUpdate: { [RUNNER_REL]: "process.exit(9);" + NL } });
  const result = runRunner(pair.consumerDir, ["--check"]);
  if (result.exitCode === 9) {
    throw new Error("release runner without the guard took over");
  }
  cleanupPair(pair);
  process.stdout.write("release-runner-legacy-ok" + NL);
}

// Stream contract through the real delegation: a release whose updater
// differs from the running copy re-executes it, and the handoff keeps
// stdout empty on the child's non-zero exits while stderr carries the
// banner, the child's stop list and its refusal exactly once each.
{
  const runnerText: string = readFileSync(RUNNER_PATH, "utf8");
  const rootFilesText: string = readFileSync(new URL("../scripts/root-files.ts", import.meta.url), "utf8");
  const pair = setupPair({
    frameworkUpdate: {
      [RUNNER_REL]: runnerText + NL + "// release-runner fixture variant" + NL,
      ".claude/skills/admin-factory-update/scripts/root-files.ts": rootFilesText,
      "custom/p.md": "# shipped" + NL,
    },
    consumerExtraFiles: { "custom/p.md": "# consumer" + NL },
  });
  const banner = "Running the release updater from " + (pair.releaseSha as string) + ".";
  const stopped = runRunner(pair.consumerDir, []);
  if (stopped.exitCode !== 2) {
    throw new Error("delegated stop: expected exit 2, got " + String(stopped.exitCode) + " out=" + stopped.stdout.slice(0, 500) + " err=" + stopped.stderr.slice(0, 500));
  }
  if (stopped.stdout !== "") {
    throw new Error("delegated stop: non-empty stdout: " + JSON.stringify(stopped.stdout.slice(0, 500)));
  }
  if (!stopped.stderr.includes(banner) || !stopped.stderr.includes("custom/p.md") || !stopped.stderr.includes(SEED_LINE)) {
    throw new Error("delegated stop: stderr missing banner, path or seed line: " + JSON.stringify(stopped.stderr.slice(0, 500)));
  }
  assertCommitDelta(pair.consumerDir, pair.pre, 0);

  // Uncommitted bytes at the claimed path refuse through the delegation
  // with stdout empty and the refusal line exactly once on stderr.
  writeFileSync(pair.consumerDir + "/custom/p.md", "dirty bytes\n");
  const refused = runRunner(pair.consumerDir, []);
  if (refused.exitCode !== 1) {
    throw new Error("delegated refusal: expected exit 1, got " + String(refused.exitCode) + " out=" + refused.stdout.slice(0, 500) + " err=" + refused.stderr.slice(0, 500));
  }
  if (refused.stdout !== "") {
    throw new Error("delegated refusal: non-empty stdout: " + JSON.stringify(refused.stdout.slice(0, 500)));
  }
  const refusalLine = "refusal: custom/p.md dirty";
  const occurrences = refused.stderr.split(refusalLine).length - 1;
  if (occurrences !== 1) {
    throw new Error("delegated refusal: refusal line count " + String(occurrences) + ": " + JSON.stringify(refused.stderr.slice(0, 500)));
  }
  assertCommitDelta(pair.consumerDir, pair.pre, 0);
  cleanupPair(pair);
  process.stdout.write("release-runner-streams-ok" + NL);
}
