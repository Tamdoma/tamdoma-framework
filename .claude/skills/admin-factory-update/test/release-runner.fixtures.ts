#!/usr/bin/env bun
// A release whose updater differs from the running copy runs the release's
// updater instead, once, with the consumer tree untouched by the old copy.
// A release runner that does not know the guard never takes over.

import { readFileSync, writeFileSync } from "node:fs";
import { RUNNER_PATH, SEED_LINE, assertCommitDelta, cleanupPair, runRunner, setupPair } from "./fixture-harness";

const NL: string = String.fromCharCode(10);
const RUNNER_REL: string = ".claude/skills/admin-factory-update/scripts/run-factory-update.ts";

// The exit-7 stub writes its marker to stderr: decision 3a's stream
// contract drops child stdout on non-zero exits, so the forwarding proof
// reads stderr while stdout stays empty.
{
  const stub: string = [
    "process.stderr.write(\"release-runner-stub \" + String(process.env.TAMDOMA_FACTORY_UPDATE_RELEASE_RUNNER) + \" \" + process.argv.slice(2).join(\" \") + \"\\n\");",
    "process.exit(7);",
    "",
  ].join(NL);
  const pair = setupPair({ frameworkUpdate: { [RUNNER_REL]: stub } });
  const release: string = pair.releaseSha as string;
  const result = runRunner(pair.consumerDir, ["--check"]);
  if (result.exitCode !== 7) {
    throw new Error("release runner exit not propagated: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 500) + " err=" + result.stderr.slice(0, 500));
  }
  if (result.stdout !== "") {
    throw new Error("release runner: non-empty stdout on the exit-7 stub: " + JSON.stringify(result.stdout.slice(0, 500)));
  }
  if (!result.stderr.includes("release-runner-stub " + release + " --check")) {
    throw new Error("release runner not run with release env and args: " + result.stderr.slice(0, 500));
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

// An explicit older release ref hands off to that release's updater, which
// in this case belongs to the generation that wrote failure text to both
// streams. The parent pipes the child: non-zero exits keep stdout empty
// and carry the child's text once on stderr, while a successful --check
// keeps the banner and the preview on stdout with stderr empty.
{
  const runnerText: string = readFileSync(RUNNER_PATH, "utf8");
  const rootFilesText: string = readFileSync(new URL("../scripts/root-files.ts", import.meta.url), "utf8");
  const doubled: string = runnerText.replace(
    "function failBoth(message: string, code: number): never {\n  process.stderr.write(message + NL);",
    "function failBoth(message: string, code: number): never {\n  process.stdout.write(message + NL);\n  process.stderr.write(message + NL);",
  );
  if (doubled === runnerText) {
    throw new Error("fixture setup wrong: failBoth stdout line not reintroduced");
  }
  const pair = setupPair({
    frameworkUpdate: {
      [RUNNER_REL]: doubled + NL + "// release-runner older-generation variant" + NL,
      ".claude/skills/admin-factory-update/scripts/root-files.ts": rootFilesText,
      "custom/p.md": "# shipped" + NL,
    },
    consumerExtraFiles: { "custom/p.md": "# consumer" + NL },
  });
  const release: string = pair.releaseSha as string;
  const banner = "Running the release updater from " + release + ".";

  const preview = runRunner(pair.consumerDir, ["--check", release]);
  if (preview.exitCode !== 0) {
    throw new Error("older-ref --check: expected exit 0, got " + String(preview.exitCode) + " err=" + preview.stderr.slice(0, 500));
  }
  if (!preview.stdout.includes(banner) || !preview.stdout.includes("write: custom/p.md") || !preview.stdout.includes("local-edit: custom/p.md")) {
    throw new Error("older-ref --check: stdout missing banner or preview lines: " + JSON.stringify(preview.stdout.slice(0, 500)));
  }
  if (preview.stderr !== "") {
    throw new Error("older-ref --check: non-empty stderr: " + JSON.stringify(preview.stderr.slice(0, 500)));
  }

  const stopped = runRunner(pair.consumerDir, [release]);
  if (stopped.exitCode !== 2) {
    throw new Error("older-ref stop: expected exit 2, got " + String(stopped.exitCode) + " out=" + stopped.stdout.slice(0, 500) + " err=" + stopped.stderr.slice(0, 500));
  }
  if (stopped.stdout !== "") {
    throw new Error("older-ref stop: non-empty stdout: " + JSON.stringify(stopped.stdout.slice(0, 500)));
  }
  if (!stopped.stderr.includes("custom/p.md") || !stopped.stderr.includes(SEED_LINE)) {
    throw new Error("older-ref stop: stderr missing path or seed line: " + JSON.stringify(stopped.stderr.slice(0, 500)));
  }
  const stopCopies = stopped.stderr.split(SEED_LINE).length - 1;
  if (stopCopies !== 1) {
    throw new Error("older-ref stop: seed line count " + String(stopCopies) + " on stderr: " + JSON.stringify(stopped.stderr.slice(0, 500)));
  }
  assertCommitDelta(pair.consumerDir, pair.pre, 0);

  writeFileSync(pair.consumerDir + "/custom/p.md", "dirty bytes\n");
  const refused = runRunner(pair.consumerDir, [release]);
  if (refused.exitCode !== 1) {
    throw new Error("older-ref refusal: expected exit 1, got " + String(refused.exitCode) + " out=" + refused.stdout.slice(0, 500) + " err=" + refused.stderr.slice(0, 500));
  }
  if (refused.stdout !== "") {
    throw new Error("older-ref refusal: non-empty stdout: " + JSON.stringify(refused.stdout.slice(0, 500)));
  }
  const refusalLine = "refusal: custom/p.md dirty";
  const refusals = refused.stderr.split(refusalLine).length - 1;
  if (refusals !== 1) {
    throw new Error("older-ref refusal: refusal line count " + String(refusals) + ": " + JSON.stringify(refused.stderr.slice(0, 500)));
  }
  assertCommitDelta(pair.consumerDir, pair.pre, 0);
  cleanupPair(pair);
  process.stdout.write("release-runner-older-ref-ok" + NL);
}
