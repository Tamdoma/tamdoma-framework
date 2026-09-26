#!/usr/bin/env bun
// Printed recovery (C12): a forced bun install failure on a release shipping
// literal-metachar path fw[1].txt leaves staged checkout changes; the printed
// recovery pipeline restores worktree and index to HEAD while a dirty
// consumer fw1.txt keeps its bytes. The failure trigger is a PATH bun shim
// that delegates every call except `bun install`, which exits 1 (D10).

import { cleanupPair, git, runRunner, setupPair, writeFile } from "./fixture-harness";
import { execFileSync } from "node:child_process";
import { chmodSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const NL: string = String.fromCharCode(10);
const RECOVERY_PREFIX: string = "git diff --cached --name-only -z |";

const pair = setupPair({
  frameworkBase: { "fw[1].txt": "v1\n" },
  frameworkUpdate: { "fw[1].txt": "v2\n" },
});
const dir: string = pair.consumerDir;

// The runner spawn resolves bun through the same PATH, so the shim
// delegates non-install calls to the real bun instead of exiting.
const shimDir: string = mkdtempSync(path.join(tmpdir(), "bun-shim-"));
writeFile(shimDir, "bun", '#!/bin/sh\nif [ "$1" = "install" ]; then exit 1; fi\nexec "' + process.execPath + '" "$@"\n');
chmodSync(path.join(shimDir, "bun"), 0o755);

// Dirty tracked consumer file whose name collides with the bracket glob;
// it is not an operation path, so it must neither block nor be restored.
const dirtyBytes: string = "consumer fw1 edit\n";
writeFile(dir, "fw1.txt", dirtyBytes);

const run = runRunner(dir, [], { env: { PATH: shimDir + ":" + (process.env.PATH ?? "") } });
rmSync(shimDir, { recursive: true, force: true });
if (run.exitCode !== 1) {
  throw new Error("expected exit 1, got " + String(run.exitCode) + " out=" + (run.stdout + run.stderr).slice(0, 500));
}
const output: string = run.stdout + run.stderr;
const command: string | undefined = output.split(NL).find((line: string): boolean => line.startsWith(RECOVERY_PREFIX));
if (command === undefined) {
  throw new Error("recovery pipeline missing: " + JSON.stringify(output.slice(0, 500)));
}
// The checkout staged v2 before install failed.
const stagedV2: string = readFileSync(path.join(dir, "fw[1].txt"), "utf8");
if (stagedV2 !== "v2\n") {
  throw new Error("checkout did not stage v2: " + JSON.stringify(stagedV2));
}
execFileSync("sh", ["-c", command], { cwd: dir });

const restored: string = readFileSync(path.join(dir, "fw[1].txt"), "utf8");
if (restored !== "v1\n") {
  throw new Error("recovery did not restore fw[1].txt worktree: " + JSON.stringify(restored));
}
const headBlob: string = git(dir, ["rev-parse", "HEAD:fw[1].txt"]);
const indexEntry: string = git(dir, ["--literal-pathspecs", "ls-files", "-s", "--", "fw[1].txt"]);
if (!indexEntry.includes(headBlob)) {
  throw new Error("recovery did not restore fw[1].txt index: " + indexEntry);
}
const survived: string = readFileSync(path.join(dir, "fw1.txt"), "utf8");
if (survived !== dirtyBytes) {
  throw new Error("dirty consumer fw1.txt damaged: " + JSON.stringify(survived));
}
if (git(dir, ["rev-parse", "HEAD"]) !== pair.pre) {
  throw new Error("failed run committed");
}
cleanupPair(pair);
process.stdout.write("recovery-ok\n");
