#!/usr/bin/env bun
// Scale transport (C8): a 5,000-file release whose NUL-joined path list
// exceeds 450,000 bytes installs, and a consumer edit to one bulk file is
// reported with exit 2. No run may hit E2BIG: operation paths travel in a
// pathspec file, never argv.

import { assertMarker, cleanupPair, commitAll, runRunner, setupPair, writeFile } from "./fixture-harness";
import { readFileSync } from "node:fs";
import path from "node:path";

const DIRS: number = 100;
const FILES_PER_DIR: number = 50;
const dirName = (d: number): string => "padded-dir-" + String(d).padStart(3, "0") + "-" + "d".repeat(30);
const fileName = (f: number): string => "padded-file-" + String(f).padStart(4, "0") + "-" + "f".repeat(30) + ".md";

const overlay: Record<string, string> = {};
const bulkPaths: string[] = [];
for (let d = 0; d < DIRS; d += 1) {
  for (let f = 0; f < FILES_PER_DIR; f += 1) {
    const rel: string = "bulk/" + dirName(d) + "/" + fileName(f);
    overlay[rel] = "# Bulk " + rel + "\n\nv1\n";
    bulkPaths.push(rel);
  }
}
if (bulkPaths.length !== 5000) {
  throw new Error("fixture setup wrong: " + String(bulkPaths.length) + " bulk paths");
}
const byteCount: number = bulkPaths.reduce((sum: number, p: string): number => sum + p.length + 1, 0);
if (byteCount <= 450000) {
  throw new Error("fixture setup wrong: NUL path list " + String(byteCount) + " bytes, bound is 450000");
}
process.stdout.write("scale-path-bytes: " + String(byteCount) + "\n");

// Bulk files ship in the update release so all 5,000 paths ride the
// checkout pathspec file on the first run.
const pair = setupPair({ frameworkUpdate: overlay });
const dir: string = pair.consumerDir;
const release: string = pair.releaseSha as string;

const noE2BIG = (label: string, run: { stdout: string; stderr: string }): void => {
  if ((run.stdout + run.stderr).includes("E2BIG")) {
    throw new Error(label + ": E2BIG in output: " + (run.stdout + run.stderr).slice(0, 500));
  }
};

const install = runRunner(dir, []);
noE2BIG("install", install);
if (install.exitCode !== 0) {
  throw new Error("install run failed: exit=" + String(install.exitCode) + " err=" + (install.stdout + install.stderr).slice(0, 500));
}
assertMarker(dir, release);
const spot: string = readFileSync(path.join(dir, bulkPaths[4999]), "utf8");
if (spot !== "# Bulk " + bulkPaths[4999] + "\n\nv1\n") {
  throw new Error("bulk file not checked out: " + JSON.stringify(spot));
}
process.stdout.write("scale-install-ok\n");

// A committed consumer edit to one bulk file reports exit 2 naming it.
const edited: string = bulkPaths[1234];
writeFile(dir, edited, "# Consumer edit\n\nmine\n");
commitAll(dir, "consumer bulk edit");
const stopped = runRunner(dir, []);
noE2BIG("local-edit", stopped);
if (stopped.exitCode !== 2) {
  throw new Error("expected stop exit 2, got " + String(stopped.exitCode) + " out=" + stopped.stdout.slice(0, 500));
}
if (!stopped.stderr.split("\n").includes(edited)) {
  throw new Error("exit 2 output does not name " + edited + ": " + JSON.stringify(stopped.stdout.slice(0, 500)));
}
process.stdout.write("scale-edit-stop-ok\n");
cleanupPair(pair);
