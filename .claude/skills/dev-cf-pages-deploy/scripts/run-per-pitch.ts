import path from "path";
import { runPerPitchDeploy } from "./deploy-core";

if (import.meta.main) {
  const handoffPath = process.argv[2];
  if (!handoffPath) throw new Error("usage: bun run scripts/run-per-pitch.ts <handoff.json>");
  await runPerPitchDeploy(path.resolve(handoffPath));
}
