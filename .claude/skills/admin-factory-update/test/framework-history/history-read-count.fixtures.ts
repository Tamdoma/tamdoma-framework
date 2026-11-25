#!/usr/bin/env bun
// updater-history-walk done-criterion 1: the updater's history read runs
// the same number of git processes on a short and a longer first-parent
// chain, observed through a PATH-shimmed git that logs every spawn. The
// same count taken against the leaf base's per-commit reader must differ
// (the shim guards the fixture's own premise).

import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { WANTED, assert, baseModule, buildChain, newModule, newRepo, spawnProbe } from "../history-read-harness";

const tmpRoot = mkdtempSync(path.join(tmpdir(), "history-read-count-"));

const small = newRepo(path.join(tmpRoot, "small"));
const s = buildChain(small, 1);
const large = newRepo(path.join(tmpRoot, "large"));
const l = buildChain(large, 6);

const smallNew = spawnProbe(tmpRoot, newModule(), small, s.incoming, s.genesis, WANTED, { count: true });
const largeNew = spawnProbe(tmpRoot, newModule(), large, l.incoming, l.genesis, WANTED, { count: true });
assert(smallNew.exitCode === 0, "new read failed on small chain: " + smallNew.stderr.slice(0, 400));
assert(largeNew.exitCode === 0, "new read failed on large chain: " + largeNew.stderr.slice(0, 400));
assert(smallNew.gitCount > 0, "git shim counted zero processes; the read did not go through the shim");
assert(smallNew.gitCount === largeNew.gitCount, "git process count differs by history length: small=" + String(smallNew.gitCount) + " large=" + String(largeNew.gitCount));

const smallOld = spawnProbe(tmpRoot, baseModule(tmpRoot), small, s.incoming, s.genesis, WANTED, { count: true });
const largeOld = spawnProbe(tmpRoot, baseModule(tmpRoot), large, l.incoming, l.genesis, WANTED, { count: true });
assert(smallOld.exitCode === 0 && largeOld.exitCode === 0, "base read failed under the shim: " + (smallOld.stderr + largeOld.stderr).slice(0, 400));
assert(smallOld.gitCount !== largeOld.gitCount, "fixture premise wrong: the base per-commit reader already has a fixed process count");

process.stdout.write("history-read-count-ok small=" + String(smallNew.gitCount) + " large=" + String(largeNew.gitCount) + " oldSmall=" + String(smallOld.gitCount) + " oldLarge=" + String(largeOld.gitCount) + "\n");
