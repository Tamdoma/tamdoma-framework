#!/usr/bin/env bun
// updater-history-walk done-criterion 5: the updater's scripts/ folder
// copied alone into an empty directory still loads and completes a
// history read, returning the same tuple set as the in-tree copy.

import { cpSync, mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { SCRIPTS_REL, WANTED, WORKTREE, assert, buildChain, newModule, newRepo, spawnProbe } from "./history-read-harness";

const tmpRoot = mkdtempSync(path.join(tmpdir(), "history-read-alone-"));

const alone = path.join(tmpRoot, "alone");
mkdirSync(alone, { recursive: true });
cpSync(path.join(WORKTREE, SCRIPTS_REL), alone, { recursive: true });

const repo = newRepo(path.join(tmpRoot, "repo"));
const e = buildChain(repo, 1);
const copied = spawnProbe(tmpRoot, path.join(alone, "run-factory-update.ts"), repo, e.incoming, e.genesis, WANTED);
assert(copied.exitCode === 0, "copied-alone read failed: " + copied.stderr.slice(0, 400));
const intree = spawnProbe(tmpRoot, newModule(), repo, e.incoming, e.genesis, WANTED);
assert(intree.exitCode === 0, "in-tree read failed: " + intree.stderr.slice(0, 400));
assert(copied.stdout === intree.stdout, "copied-alone read differs from the in-tree read");

process.stdout.write("history-read-alone-ok\n");
