#!/usr/bin/env bun
// accept-covered-edits criteria 1 and 3: accepted local edits take the
// release version while unaccepted ones still stop, the commit body lists
// each accepted path with its reason, and acceptance composes with
// --overwrite so only the remaining edits land under the overwrote list.

import { readFileSync } from "node:fs";
import path from "node:path";

import {
  ACCEPT_ENV,
  assertCommitDelta,
  assertMarker,
  assertTreeUnchanged,
  cleanupPair,
  git,
  runRunner,
  setupPair,
  snapshotInventory,
  writeFile,
} from "./fixture-harness";
import type { Pair } from "./fixture-harness";

const NL: string = String.fromCharCode(10);
const A: string = ".claude/keep.md";
const B: string = "docs/keep.md";
const EDIT_A: string = "# Framework" + NL + NL + "Consumer fix A." + NL;
const EDIT_B: string = "# Docs" + NL + NL + "Consumer fix B." + NL;
const RELEASE_A: string = "# Framework" + NL + NL + "Changed upstream A." + NL;
const RELEASE_B: string = "# Docs" + NL + NL + "Changed upstream B." + NL;
const REASON_A: string = "the release rewrote this section for #956";
const REASON_B: string = "the release carries the same fix in other words";

const editPair = (): Pair =>
  setupPair({
    frameworkUpdate: { [A]: RELEASE_A, [B]: RELEASE_B },
    consumerExtraFiles: { [A]: EDIT_A, [B]: EDIT_B },
  });

const writeAccept = (pair: Pair, entries: readonly { path: string; reason: string }[]): string => {
  const file: string = path.join(pair.tmpRoot, "accept.json");
  writeFile(pair.tmpRoot, "accept.json", JSON.stringify(entries, null, 2) + NL);
  if (file.startsWith(pair.consumerDir)) {
    throw new Error("fixture setup wrong: accept file inside the consumer repo");
  }
  return file;
};

// Criterion 1 first half: accept A only over edits A and B stops exit 2,
// lists only B, writes nothing.
{
  const pair: Pair = editPair();
  const before = snapshotInventory(pair.consumerDir);
  const file: string = writeAccept(pair, [{ path: A, reason: REASON_A }]);
  const stopped = runRunner(pair.consumerDir, [], { env: { [ACCEPT_ENV]: file } });
  if (stopped.exitCode !== 2) {
    throw new Error("partial accept: expected exit 2, got " + String(stopped.exitCode) + " out=" + stopped.stdout.slice(0, 500) + " err=" + stopped.stderr.slice(0, 500));
  }
  const lines: string[] = stopped.stderr.split(NL);
  if (lines.includes(A)) {
    throw new Error("partial accept: accepted path still listed: " + JSON.stringify(stopped.stderr.slice(0, 500)));
  }
  if (!lines.includes(B)) {
    throw new Error("partial accept: unaccepted path not listed: " + JSON.stringify(stopped.stderr.slice(0, 500)));
  }
  assertTreeUnchanged(pair.consumerDir, before, pair.pre);
  assertCommitDelta(pair.consumerDir, pair.pre, 0);
  cleanupPair(pair);
  process.stdout.write("accept-partial-stop-ok" + NL);
}

// Criterion 1 second half: accepting both edits completes; both files hold
// the release version and the commit body lists each path with its reason
// and no overwrote list.
{
  const pair: Pair = editPair();
  const file: string = writeAccept(pair, [
    { path: A, reason: REASON_A },
    { path: B, reason: REASON_B },
  ]);
  const done = runRunner(pair.consumerDir, [], { env: { [ACCEPT_ENV]: file } });
  if (done.exitCode !== 0) {
    throw new Error("full accept: expected exit 0, got " + String(done.exitCode) + " out=" + done.stdout.slice(0, 500) + " err=" + done.stderr.slice(0, 500));
  }
  for (const [rel, want] of [[A, RELEASE_A], [B, RELEASE_B]] as const) {
    const got: string = readFileSync(path.join(pair.consumerDir, rel), "utf8");
    if (got !== want) {
      throw new Error("full accept: " + rel + " not at release bytes: " + JSON.stringify(got) + " want " + JSON.stringify(want));
    }
  }
  const body: string = git(pair.consumerDir, ["log", "-1", "--format=%B"]);
  const header: string = "Took the release for covered local edits:";
  if (!body.includes(header)) {
    throw new Error("full accept: commit body missing the accepted list: " + JSON.stringify(body.slice(0, 400)));
  }
  if (!body.includes(A + ": " + REASON_A) || !body.includes(B + ": " + REASON_B)) {
    throw new Error("full accept: commit body missing a path with its reason: " + JSON.stringify(body.slice(0, 400)));
  }
  if (body.includes("Overwrote local edits:")) {
    throw new Error("full accept: overwrote list present without --overwrite: " + JSON.stringify(body.slice(0, 400)));
  }
  assertMarker(pair.consumerDir, pair.releaseSha as string);
  assertCommitDelta(pair.consumerDir, pair.pre, 1);
  cleanupPair(pair);
  process.stdout.write("accept-full-run-ok" + NL);
}

// Criterion 3: accepting A with --overwrite over edits A and B completes;
// the body lists A under the accepted header and B under the overwrote
// header, in that order.
{
  const pair: Pair = editPair();
  const file: string = writeAccept(pair, [{ path: A, reason: REASON_A }]);
  const done = runRunner(pair.consumerDir, ["--overwrite"], { env: { [ACCEPT_ENV]: file } });
  if (done.exitCode !== 0) {
    throw new Error("mixed accept: expected exit 0, got " + String(done.exitCode) + " out=" + done.stdout.slice(0, 500) + " err=" + done.stderr.slice(0, 500));
  }
  const body: string = git(pair.consumerDir, ["log", "-1", "--format=%B"]);
  const took: string = "Took the release for covered local edits:";
  const over: string = "Overwrote local edits:";
  const tookAt: number = body.indexOf(took);
  const overAt: number = body.indexOf(over);
  if (tookAt === -1) {
    throw new Error("mixed accept: body missing the accepted list: " + JSON.stringify(body.slice(0, 400)));
  }
  if (!body.includes(A + ": " + REASON_A)) {
    throw new Error("mixed accept: body missing the accepted path with its reason: " + JSON.stringify(body.slice(0, 400)));
  }
  if (overAt === -1) {
    throw new Error("mixed accept: body missing the overwrote list: " + JSON.stringify(body.slice(0, 400)));
  }
  const overSection: string = body.slice(overAt);
  if (!overSection.split(NL).includes(B)) {
    throw new Error("mixed accept: unaccepted edit missing under the overwrote list: " + JSON.stringify(body.slice(0, 400)));
  }
  if (overSection.split(NL).includes(A)) {
    throw new Error("mixed accept: accepted path duplicated under the overwrote list: " + JSON.stringify(body.slice(0, 400)));
  }
  if (tookAt > overAt) {
    throw new Error("mixed accept: accepted list not ahead of the overwrote list: " + JSON.stringify(body.slice(0, 400)));
  }
  for (const [rel, want] of [[A, RELEASE_A], [B, RELEASE_B]] as const) {
    const got: string = readFileSync(path.join(pair.consumerDir, rel), "utf8");
    if (got !== want) {
      throw new Error("mixed accept: " + rel + " not at release bytes: " + JSON.stringify(got));
    }
  }
  assertMarker(pair.consumerDir, pair.releaseSha as string);
  assertCommitDelta(pair.consumerDir, pair.pre, 1);
  cleanupPair(pair);
  process.stdout.write("accept-overwrite-mix-ok" + NL);
}
