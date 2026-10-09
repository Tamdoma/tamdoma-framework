#!/usr/bin/env bun
// A release whose updater differs from the running copy runs the release's
// updater instead, once, with the consumer tree untouched by the old copy.
// A release runner that does not know the guard never takes over.

import { assertCommitDelta, cleanupPair, runRunner, setupPair } from "./fixture-harness";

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
