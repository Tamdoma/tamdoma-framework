#!/usr/bin/env bun
// Forward kept for one release; remove after known consumers update once.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
const forwardDir = path.dirname(fileURLToPath(import.meta.url));
const runner = path.join(forwardDir, "../../admin-factory-update/scripts/run-factory-update.ts");
const extra = process.argv.slice(4);
if (import.meta.main) {
  const result = spawnSync("bun", [runner, "--resume-paused-merge", ...extra], { stdio: ["ignore", "inherit", "inherit"] });
  if (result.error) {
    process.stderr.write(String(result.error));
    process.exit(1);
  }
  process.exit(result.status ?? 1);
}
