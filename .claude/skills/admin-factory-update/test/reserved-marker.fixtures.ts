#!/usr/bin/env bun
// Reserved paths (C7): the marker, top-level .spec, and top-level issues in
// the incoming or installed tree refuse exit 1 with tree, index, and marker
// unchanged.

import {
  assertMarker,
  assertTreeUnchanged,
  cleanupPair,
  git,
  gitTry,
  runRunner,
  setupPair,
  snapshotInventory,
  writeFile,
} from "./fixture-harness";

const NL: string = String.fromCharCode(10);
const MARKER: string = ".claude/installed-release";

const expectReservedRefusal = (label: string, dir: string, markerSha: string, expectedLine: string): void => {
  const head: string = git(dir, ["rev-parse", "HEAD"]);
  const before = snapshotInventory(dir);
  const result = runRunner(dir, []);
  if (result.exitCode !== 1) {
    throw new Error(label + ": expected exit 1, got " + String(result.exitCode) + " out=" + result.stdout.slice(0, 500));
  }
  if (!result.stderr.split(NL).includes(expectedLine)) {
    throw new Error(label + ": missing " + JSON.stringify(expectedLine) + " in " + JSON.stringify(result.stdout.slice(0, 500)));
  }
  assertTreeUnchanged(dir, before, head);
  const index = gitTry(dir, ["diff", "--cached", "--quiet"]);
  if (!index.ok) {
    throw new Error(label + ": index changed after refusal");
  }
  assertMarker(dir, markerSha);
  process.stdout.write(label + "-ok\n");
};

// (a) Incoming release tree carries the marker.
{
  const pair = setupPair({
    frameworkUpdate: { ".claude/installed-release": "0000000000000000000000000000000000000000\n" },
  });
  expectReservedRefusal("incoming-marker", pair.consumerDir, pair.oldReleaseSha, "refusal: " + MARKER + " reserved");
  cleanupPair(pair);
}

// (b) Installed release tree carries the marker: base ships it, the update
// removes it so the incoming tree is clean and the installed check fires.
{
  const pair = setupPair({
    frameworkBase: { ".claude/installed-release": "marker shipped in base\n" },
    frameworkUpdate: { ".claude/installed-release": null },
  });
  expectReservedRefusal("installed-marker", pair.consumerDir, pair.oldReleaseSha, "refusal: " + MARKER + " reserved");
  cleanupPair(pair);
}

// (c) Installed tree carries top-level .spec: base ships it, the update
// removes it, and the consumer marker points at the main commit oldSha,
// whose tree still carries .spec/.
{
  const pair = setupPair({
    frameworkBase: { ".spec/payload.md": "# Payload\n" },
    frameworkUpdate: { ".spec/payload.md": null },
  });
  writeFile(pair.consumerDir, MARKER, pair.oldSha + NL);
  git(pair.consumerDir, ["add", "--", MARKER]);
  git(pair.consumerDir, ["commit", "-m", "marker at main"]);
  expectReservedRefusal("installed-spec", pair.consumerDir, pair.oldSha, "refusal: .spec reserved");
  cleanupPair(pair);
}

// (d) Installed tree carries top-level issues: the release ref always strips
// issues/, so the marker points at main commit oldSha, whose tree carries it.
{
  const pair = setupPair({});
  writeFile(pair.consumerDir, MARKER, pair.oldSha + NL);
  git(pair.consumerDir, ["add", "--", MARKER]);
  git(pair.consumerDir, ["commit", "-m", "marker at main"]);
  expectReservedRefusal("installed-issues", pair.consumerDir, pair.oldSha, "refusal: issues reserved");
  cleanupPair(pair);
}
