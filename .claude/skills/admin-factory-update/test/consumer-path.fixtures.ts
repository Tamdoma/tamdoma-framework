#!/usr/bin/env bun
// Consumer-path refusal: a release adding a path the consumer already tracks
// refuses before any equality test, with and without --overwrite, whether the
// consumer entry differs or is byte-identical. Two-release: the same consumer
// path is refused by the release that adds it, then retired by the release
// that drops it when its bytes are a verbatim shipped tuple.

import {
  MARKER,
  assertMarker,
  assertTreeUnchanged,
  cleanupPair,
  diffInventory,
  git,
  publishRelease,
  runRunner,
  runRunnerWithGenesis,
  setupPair,
  snapshotInventory,
} from "./fixture-harness";
import { existsSync, readFileSync } from "node:fs";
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
// and retires P: its HEAD tuple is verbatim the shipped R1 tuple, so the
// retired rule removes it (accepted cost), marker R2.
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
  const result = runRunnerWithGenesis(pair.consumerDir, [r2], pair.oldReleaseSha);
  if (result.exitCode !== 0) {
    throw new Error("update to R2 failed: exit=" + String(result.exitCode) + " err=" + result.stderr.slice(0, 500));
  }
  if (existsSync(path.join(pair.consumerDir, "custom/p.md"))) {
    throw new Error("verbatim shipped consumer path not retired by R2");
  }
  const changed = diffInventory(before2, snapshotInventory(pair.consumerDir)).filter((d) => d.slice(d.indexOf(":") + 1) !== MARKER);
  if (changed.length !== 1 || changed[0] !== "removed:custom/p.md") {
    throw new Error("unexpected inventory changes under R2: " + changed.join(", "));
  }
  assertMarker(pair.consumerDir, r2);
  cleanupPair(pair);
  process.stdout.write("consumer-path-two-release-ok" + NL);
}
