#!/usr/bin/env bun
// Consumer-path refusal: a release adding a path the consumer already tracks
// refuses before any equality test, with and without --overwrite, whether the
// consumer entry differs or is byte-identical. Two-release: the same consumer
// path is neither adopted by the release that adds it nor removed by the
// release that drops it.

import {
  MARKER,
  assertMarker,
  assertTreeUnchanged,
  cleanupPair,
  git,
  publishRelease,
  runRunner,
  setupPair,
  snapshotInventory,
} from "./fixture-harness";
import { readFileSync } from "node:fs";
import path from "node:path";

const NL = String.fromCharCode(10);
const R1_CONTENT = "# P" + NL + "Release one content." + NL;

const expectConsumerPathRefusal = (pair: ReturnType<typeof setupPair>, ref: string, args: readonly string[]): void => {
  const before = snapshotInventory(pair.consumerDir);
  const markerBytes = readFileSync(path.join(pair.consumerDir, MARKER), "utf8");
  const result = runRunner(pair.consumerDir, args.concat(ref === "" ? [] : [ref]));
  if (result.exitCode !== 1) {
    throw new Error("expected refusal exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
  }
  if (!result.stdout.includes("refusal: custom/p.md consumer-path")) {
    throw new Error("missing consumer-path refusal: " + JSON.stringify(result.stdout.slice(0, 500)));
  }
  assertTreeUnchanged(pair.consumerDir, before, pair.pre);
  const markerAfter = readFileSync(path.join(pair.consumerDir, MARKER), "utf8");
  if (markerAfter !== markerBytes) {
    throw new Error("marker bytes changed: " + JSON.stringify(markerAfter));
  }
};

// A1: consumer entry differs from incoming.
{
  const pair = setupPair({
    frameworkUpdate: { "custom/p.md": R1_CONTENT },
    consumerExtraFiles: { "custom/p.md": "# P" + NL + "Consumer content." + NL },
  });
  expectConsumerPathRefusal(pair, "", []);
  expectConsumerPathRefusal(pair, "", ["--overwrite"]);
  cleanupPair(pair);
  process.stdout.write("consumer-path-differs-ok" + NL);
}

// A2: consumer entry byte-identical to incoming still refuses.
{
  const pair = setupPair({
    frameworkUpdate: { "custom/p.md": R1_CONTENT },
    consumerExtraFiles: { "custom/p.md": R1_CONTENT },
  });
  expectConsumerPathRefusal(pair, "", []);
  expectConsumerPathRefusal(pair, "", ["--overwrite"]);
  cleanupPair(pair);
  process.stdout.write("consumer-path-identical-ok" + NL);
}

// B: R0 lacks P, R1 adds P, R2 drops P. Consumer tracks P identical to R1.
// Update to R1 refuses exit 1 leaving P and marker R0; update to R2 exits 0
// leaving P byte-identical and marker R2.
{
  const pair = setupPair({
    frameworkUpdate: { "custom/p.md": R1_CONTENT },
    consumerExtraFiles: { "custom/p.md": R1_CONTENT },
  });
  const r1 = pair.releaseSha as string;
  git(pair.frameworkDir, ["rm", "-q", "custom/p.md"]);
  git(pair.frameworkDir, ["commit", "-m", "framework drops custom/p.md"]);
  const r2 = publishRelease(pair.frameworkDir);
  git(pair.consumerDir, ["fetch", "-q", "tamdomasource"]);
  const p = readFileSync(path.join(pair.consumerDir, "custom/p.md"), "utf8");
  if (p !== R1_CONTENT) {
    throw new Error("consumer P not identical to R1 content: " + JSON.stringify(p));
  }
  expectConsumerPathRefusal(pair, r1, []);
  const before2 = snapshotInventory(pair.consumerDir);
  const result = runRunner(pair.consumerDir, [r2]);
  if (result.exitCode !== 0) {
    throw new Error("update to R2 failed: exit=" + String(result.exitCode) + " err=" + result.stderr.slice(0, 500));
  }
  const after = readFileSync(path.join(pair.consumerDir, "custom/p.md"), "utf8");
  if (after !== R1_CONTENT) {
    throw new Error("consumer path changed by R2: " + JSON.stringify(after));
  }
  const diffs = snapshotInventory(pair.consumerDir);
  const changed = Object.keys(diffs).filter((k) => k !== MARKER && (before2[k] === undefined || before2[k] !== diffs[k]));
  if (changed.length > 0) {
    throw new Error("unexpected inventory changes under R2: " + changed.join(", "));
  }
  assertMarker(pair.consumerDir, r2);
  cleanupPair(pair);
  process.stdout.write("consumer-path-two-release-ok" + NL);
}
