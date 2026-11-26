#!/usr/bin/env bun
// CLAUDE.md block policy (A3, A13): consumer sections survive a
// cross-version block replace byte-identical; a block holding consumer
// text (including an emptied block) refuses exit 1 with and without
// --overwrite naming the move-outside fix; missing end and duplicated
// begin markers refuse exit 1; a dropped CLAUDE.md strips the block and
// keeps consumer text, removing the file when only whitespace remains.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import {
  assertCommitDelta,
  assertMarker,
  assertTreeUnchanged,
  cleanupPair,
  runRunner,
  setupPair,
  snapshotInventory,
} from "./fixture-harness";

const NL: string = String.fromCharCode(10);
const claudeBlock = (version: string, inner: string): string =>
  "<!-- TAMDOMA-FRAMEWORK " + version + " -->" + NL + inner + "<!-- /TAMDOMA-FRAMEWORK -->";

const INSTALLED: string = claudeBlock("v2.0.0", "framework instructions v0" + NL) + NL;
const INCOMING: string = claudeBlock("v2.0.1", "framework instructions v1" + NL) + NL;

// Case A (A3): consumer sections above and below the installed block
// survive a release block change at a new version, byte-identical.
{
  const consumer: string = "# Consumer top" + NL + NL + INSTALLED + "# Consumer notes" + NL;
  const pair = setupPair({
    frameworkBase: { "CLAUDE.md": INSTALLED },
    frameworkUpdate: { "CLAUDE.md": INCOMING },
    consumerExtraFiles: { "CLAUDE.md": consumer },
  });
  const dir: string = pair.consumerDir;
  const result = runRunner(dir, []);
  if (result.exitCode !== 0) {
    throw new Error("claude replace failed: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 500) + " err=" + result.stderr.slice(0, 500));
  }
  const want: string = "# Consumer top" + NL + NL + INCOMING + "# Consumer notes" + NL;
  const got: string = readFileSync(path.join(dir, "CLAUDE.md"), "utf8");
  if (got !== want) {
    throw new Error("claude replace mismatch: " + JSON.stringify(got));
  }
  assertMarker(dir, pair.releaseSha as string);
  assertCommitDelta(dir, pair.pre, 1);
  cleanupPair(pair);
  process.stdout.write("claude-sections-survive-ok" + NL);
}

// Case B (A3): the consumer block holds consumer text. Refuses exit 1
// with and without --overwrite, naming the move-outside fix.
{
  const consumer: string =
    "<!-- TAMDOMA-FRAMEWORK v2.0.0 -->" + NL + "consumer text inside" + NL + "<!-- /TAMDOMA-FRAMEWORK -->" + NL;
  const pair = setupPair({
    frameworkBase: { "CLAUDE.md": INSTALLED },
    frameworkUpdate: { "CLAUDE.md": INCOMING },
    consumerExtraFiles: { "CLAUDE.md": consumer },
  });
  const dir: string = pair.consumerDir;
  const before = snapshotInventory(dir);
  for (const args of [[], ["--overwrite"]]) {
    const result = runRunner(dir, args);
    if (result.exitCode !== 1) {
      throw new Error("consumer-in-block (" + args.join(" ") + "): expected exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
    }
    if (!result.stderr.includes("move project text outside the TAMDOMA-FRAMEWORK markers")) {
      throw new Error("consumer-in-block refusal missing move-outside fix: " + JSON.stringify(result.stderr.slice(0, 500)));
    }
    assertTreeUnchanged(dir, before, pair.pre);
  }
  assertMarker(dir, pair.oldReleaseSha);
  assertCommitDelta(dir, pair.pre, 0);
  cleanupPair(pair);
  process.stdout.write("claude-consumer-block-ok" + NL);
}

// Case C (A3): the consumer emptied the block (HEAD is begin line + end
// line only) while the installed block was non-empty. Same refusal.
{
  const consumer: string = "<!-- TAMDOMA-FRAMEWORK v2.0.0 -->" + NL + "<!-- /TAMDOMA-FRAMEWORK -->" + NL;
  const pair = setupPair({
    frameworkBase: { "CLAUDE.md": INSTALLED },
    frameworkUpdate: { "CLAUDE.md": INCOMING },
    consumerExtraFiles: { "CLAUDE.md": consumer },
  });
  const dir: string = pair.consumerDir;
  const before = snapshotInventory(dir);
  for (const args of [[], ["--overwrite"]]) {
    const result = runRunner(dir, args);
    if (result.exitCode !== 1) {
      throw new Error("emptied-block (" + args.join(" ") + "): expected exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
    }
    if (!result.stderr.includes("move project text outside the TAMDOMA-FRAMEWORK markers")) {
      throw new Error("emptied-block refusal missing move-outside fix: " + JSON.stringify(result.stderr.slice(0, 500)));
    }
    assertTreeUnchanged(dir, before, pair.pre);
  }
  assertMarker(dir, pair.oldReleaseSha);
  assertCommitDelta(dir, pair.pre, 0);
  cleanupPair(pair);
  process.stdout.write("claude-emptied-block-ok" + NL);
}

// Case D (A3): HEAD block missing its end marker refuses exit 1.
{
  const consumer: string = "# Consumer top" + NL + "<!-- TAMDOMA-FRAMEWORK v2.0.0 -->" + NL + "orphan" + NL;
  const pair = setupPair({
    frameworkBase: { "CLAUDE.md": INSTALLED },
    frameworkUpdate: { "CLAUDE.md": INCOMING },
    consumerExtraFiles: { "CLAUDE.md": consumer },
  });
  const dir: string = pair.consumerDir;
  const before = snapshotInventory(dir);
  const result = runRunner(dir, []);
  if (result.exitCode !== 1) {
    throw new Error("missing-end: expected exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
  }
  if (!result.stderr.includes("CLAUDE.md")) {
    throw new Error("missing-end refusal did not name CLAUDE.md: " + JSON.stringify(result.stdout.slice(0, 500)));
  }
  assertTreeUnchanged(dir, before, pair.pre);
  assertMarker(dir, pair.oldReleaseSha);
  cleanupPair(pair);
  process.stdout.write("claude-missing-end-ok" + NL);
}

// Case E (A3): HEAD with a duplicated begin marker refuses exit 1.
{
  const consumer: string =
    "<!-- TAMDOMA-FRAMEWORK v2.0.0 -->" + NL + "a" + NL + "<!-- TAMDOMA-FRAMEWORK v2.0.0 -->" + NL + "b" + NL + "<!-- /TAMDOMA-FRAMEWORK -->" + NL;
  const pair = setupPair({
    frameworkBase: { "CLAUDE.md": INSTALLED },
    frameworkUpdate: { "CLAUDE.md": INCOMING },
    consumerExtraFiles: { "CLAUDE.md": consumer },
  });
  const dir: string = pair.consumerDir;
  const before = snapshotInventory(dir);
  const result = runRunner(dir, []);
  if (result.exitCode !== 1) {
    throw new Error("duplicate-begin: expected exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
  }
  if (!result.stderr.includes("CLAUDE.md")) {
    throw new Error("duplicate-begin refusal did not name CLAUDE.md: " + JSON.stringify(result.stdout.slice(0, 500)));
  }
  assertTreeUnchanged(dir, before, pair.pre);
  assertMarker(dir, pair.oldReleaseSha);
  cleanupPair(pair);
  process.stdout.write("claude-duplicate-begin-ok" + NL);
}

// Case F (A13): the release drops CLAUDE.md; the consumer file keeps its
// text outside the block.
{
  const consumer: string = "# Consumer top" + NL + NL + INSTALLED + "# Consumer notes" + NL;
  const pair = setupPair({
    frameworkBase: { "CLAUDE.md": INSTALLED },
    frameworkUpdate: { "CLAUDE.md": null },
    consumerExtraFiles: { "CLAUDE.md": consumer },
  });
  const dir: string = pair.consumerDir;
  const result = runRunner(dir, []);
  if (result.exitCode !== 0) {
    throw new Error("claude drop failed: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 500) + " err=" + result.stderr.slice(0, 500));
  }
  const want: string = "# Consumer top" + NL + NL + "# Consumer notes" + NL;
  const got: string = readFileSync(path.join(dir, "CLAUDE.md"), "utf8");
  if (got !== want) {
    throw new Error("claude drop mismatch: " + JSON.stringify(got));
  }
  assertMarker(dir, pair.releaseSha as string);
  assertCommitDelta(dir, pair.pre, 1);
  cleanupPair(pair);
  process.stdout.write("claude-drop-keeps-text-ok" + NL);
}

// Case G (A13): the release drops CLAUDE.md and only the block plus
// whitespace remains; the file is removed.
{
  const pair = setupPair({
    frameworkBase: { "CLAUDE.md": INSTALLED },
    frameworkUpdate: { "CLAUDE.md": null },
  });
  const dir: string = pair.consumerDir;
  const result = runRunner(dir, []);
  if (result.exitCode !== 0) {
    throw new Error("claude drop-remove failed: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 500) + " err=" + result.stderr.slice(0, 500));
  }
  if (existsSync(path.join(dir, "CLAUDE.md"))) {
    throw new Error("claude drop-remove left the file behind");
  }
  assertMarker(dir, pair.releaseSha as string);
  assertCommitDelta(dir, pair.pre, 1);
  cleanupPair(pair);
  process.stdout.write("claude-drop-removes-file-ok" + NL);
}
