#!/usr/bin/env bun
// Forward kept for one release; remove after known consumers update once.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
const forwardDir = path.dirname(fileURLToPath(import.meta.url));
const runner = path.join(forwardDir, "../../admin-factory-update/scripts/run-factory-update.ts");
const extra = process.argv.slice(2);
if (import.meta.main) {
  const result = spawnSync("bun", [runner, ...extra], { stdio: ["ignore", "inherit", "inherit"] });
  if (result.error) {
    process.stderr.write(String(result.error));
    process.exit(1);
  }
  const status = result.status ?? 1;
  if (status === 0) {
    process.stdout.write("Framework update complete. Every remaining step of this legacy skill is superseded; stop here.\n");
  }
  process.exit(status);
}
