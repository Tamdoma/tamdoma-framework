#!/usr/bin/env bun
// updater-history-walk done-criteria 2 and 3: the one-pass read returns
// the same path/mode/blob tuple set as the leaf base's per-commit reader
// on a history holding two published releases (a --no-ff merge), and it
// returns the full set when the pass output spans several read chunks
// with a record split across a chunk boundary.

import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { HISTORY_CHUNK_BYTES } from "../../scripts/run-factory-update";
import { cloneSharedFramework, git, publishFixtureRelease } from "../fixture-harness";
import { CHUNK_HEADER_BYTES, CHUNK_RECORD_BYTES, WANTED, assert, baseModule, buildChain, buildChunkedRepo, newModule, newRepo, spawnProbe } from "../history-read-harness";

const tmpRoot = mkdtempSync(path.join(tmpdir(), "history-read-parity-"));

// Criterion 2: two-release history with a merge commit.
{
  const repo = newRepo(path.join(tmpRoot, "merges"));
  const m = buildChain(repo, 3);
  const oldOut = spawnProbe(tmpRoot, baseModule(tmpRoot), repo, m.incoming, m.genesis, WANTED);
  const newOut = spawnProbe(tmpRoot, newModule(), repo, m.incoming, m.genesis, WANTED);
  assert(oldOut.exitCode === 0, "base read failed: " + oldOut.stderr.slice(0, 400));
  assert(newOut.exitCode === 0, "new read failed on merge history: " + newOut.stderr.slice(0, 400));
  assert(oldOut.stdout === newOut.stdout, "tuple set differs from the base reader on a merge history");
}

// Criterion 3: pass output exceeds two read chunks and no chunk boundary
// can fall on a record edge (302-byte records starting at byte 42), so a
// record always straddles a boundary; the full set comes back identical.
{
  const repo = newRepo(path.join(tmpRoot, "chunked"));
  const c = buildChunkedRepo(repo);
  const allWanted = WANTED.concat(c.chunkPaths);
  const outBytes = CHUNK_HEADER_BYTES + (c.chunkPaths.length + 1) * CHUNK_RECORD_BYTES;
  assert(outBytes > 2 * HISTORY_CHUNK_BYTES, "fixture premise wrong: pass output " + String(outBytes) + " does not span several chunks");
  assert((HISTORY_CHUNK_BYTES - CHUNK_HEADER_BYTES) % CHUNK_RECORD_BYTES !== 0, "fixture premise wrong: a chunk boundary can fall on a record edge");
  const oldOut = spawnProbe(tmpRoot, baseModule(tmpRoot), repo, c.incoming, c.genesis, allWanted);
  const newOut = spawnProbe(tmpRoot, newModule(), repo, c.incoming, c.genesis, allWanted);
  assert(oldOut.exitCode === 0, "base read failed on chunked history: " + oldOut.stderr.slice(0, 400));
  assert(newOut.exitCode === 0, "new read failed on chunked history: " + newOut.stderr.slice(0, 400));
  assert(oldOut.stdout === newOut.stdout, "tuple set differs from the base reader on chunked history");
  const got = newOut.stdout.split("\n").filter((s) => s.length > 0).length;
  const base = oldOut.stdout.split("\n").filter((s) => s.length > 0).length;
  assert(got === base, "chunked read returned " + String(got) + " tuples against the base reader's " + String(base));
}

// Criterion 2, two published releases: the real fixture publisher builds
// the chain, so R2 and R3 are the two releases the criterion names on the
// first-parent range genesis..incoming. release-only-history: release
// commits no longer carry main parents, so the premise counts published
// releases on the range instead of two-parent commits.
{
  const frameworkDir = path.join(tmpRoot, "framework");
  cloneSharedFramework(frameworkDir, "HEAD");
  const markerPath = ".claude/skills/admin-factory-update/test/two-release-marker.txt";
  const r1 = publishFixtureRelease(frameworkDir);
  writeFileSync(path.join(frameworkDir, markerPath), "one\n");
  git(frameworkDir, ["add", "-A", "--", markerPath]);
  git(frameworkDir, ["commit", "-qm", "two-release: add marker"]);
  const r2 = publishFixtureRelease(frameworkDir);
  writeFileSync(path.join(frameworkDir, markerPath), "two\n");
  git(frameworkDir, ["add", "-A", "--", markerPath]);
  git(frameworkDir, ["commit", "-qm", "two-release: change marker"]);
  const r3 = publishFixtureRelease(frameworkDir);
  const count = git(frameworkDir, ["rev-list", "--first-parent", "--count", r1 + ".." + r3]);
  assert(Number(count) >= 2 && r2 !== r1 && r3 !== r2, "fixture premise wrong: range holds " + count + " published releases, need two");
  const wanted = [markerPath, "package.json", "bun.lock", "CLAUDE.md", ".gitignore", "README.md", ".mcp.json"];
  const oldOut = spawnProbe(tmpRoot, baseModule(tmpRoot), frameworkDir, r3, r1, wanted);
  const newOut = spawnProbe(tmpRoot, newModule(), frameworkDir, r3, r1, wanted);
  assert(oldOut.exitCode === 0, "base read failed on two-release history: " + oldOut.stderr.slice(0, 400));
  assert(newOut.exitCode === 0, "new read failed on two-release history: " + newOut.stderr.slice(0, 400));
  assert(oldOut.stdout === newOut.stdout, "tuple set differs from the base reader on two published releases");
}

rmSync(tmpRoot, { recursive: true, force: true });
process.stdout.write("history-read-parity-ok\n");
