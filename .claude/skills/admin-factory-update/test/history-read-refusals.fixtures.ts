#!/usr/bin/env bun
// updater-history-walk done-criterion 4: a failed history read exits 1
// with a message naming the genesis and carrying git's stderr, and a
// genesis that is not on the incoming first-parent chain is refused with
// a message naming the incoming commit and the genesis. The off-chain
// state is built by merging the genesis commit in as a second parent, so
// it is an ancestor yet never on the first-parent chain.

import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { git } from "./fixture-harness";
import { WANTED, assert, buildChain, commitFile, newModule, newRepo, spawnProbe } from "./history-read-harness";

const tmpRoot = mkdtempSync(path.join(tmpdir(), "history-read-refusals-"));

// Failed read: a genesis sha that names no object.
{
  const repo = newRepo(path.join(tmpRoot, "errors"));
  const e = buildChain(repo, 1);
  const badGenesis = "f".repeat(40);
  const run = spawnProbe(tmpRoot, newModule(), repo, e.incoming, badGenesis, WANTED);
  assert(run.exitCode === 1, "failed read did not exit 1: " + String(run.exitCode));
  const text = run.stdout + run.stderr;
  assert(text.includes(badGenesis), "failed-read message does not name the genesis: " + text.slice(0, 400));
  assert(/fatal|ambiguous|unknown|bad/i.test(text), "failed-read message carries no git stderr: " + text.slice(0, 400));
}

// Off-chain genesis: the sha lives on a side branch merged in as the
// second parent, so it is reachable yet never on the incoming
// first-parent chain.
{
  const repo = newRepo(path.join(tmpRoot, "offchain"));
  commitFile(repo, "seed.txt", "s\n", "root");
  git(repo, ["checkout", "-qb", "other"]);
  const genesis = commitFile(repo, "other.txt", "o\n", "side-genesis");
  git(repo, ["checkout", "-q", "main"]);
  commitFile(repo, "mid.txt", "m\n", "mid");
  git(repo, ["merge", "-q", "--no-ff", "other", "-m", "merge-with-genesis-side"]);
  const incoming = git(repo, ["rev-parse", "HEAD"]);
  const run = spawnProbe(tmpRoot, newModule(), repo, incoming, genesis, WANTED);
  assert(run.exitCode === 1, "off-chain genesis did not exit 1: " + String(run.exitCode));
  const text = run.stdout + run.stderr;
  assert(text.includes(incoming), "off-chain refusal does not name the incoming commit: " + text.slice(0, 400));
  assert(text.includes(genesis), "off-chain refusal does not name the genesis: " + text.slice(0, 400));
}

process.stdout.write("history-read-refusals-ok\n");
