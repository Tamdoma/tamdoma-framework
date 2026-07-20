import * as fs from "node:fs";
import * as path from "node:path";
import { nextFailedContentDir, type JsonValue } from "./content-weaver-contract";

export type HaltPageState = "completed" | "in_flight" | "not_started";

export type HaltEvidence = {
  halt_code: string;
  halt_iso_timestamp: string;
  page_states: Record<string, HaltPageState>;
  input_hashes: Record<string, string>;
  manifest: JsonValue;
  refusals: JsonValue;
};

export function haltContentDir(activeContentDir: string, evidence: HaltEvidence): string {
  const resolved = path.resolve(activeContentDir);
  if (path.basename(resolved) !== "04-content") {
    throw new Error(`HALT_HANDLER_SCOPE_VIOLATION: ${activeContentDir}`);
  }
  fs.mkdirSync(resolved, { recursive: true });
  fs.writeFileSync(path.join(resolved, "weave-manifest.json"), `${JSON.stringify(evidence.manifest, null, 2)}\n`);
  fs.writeFileSync(path.join(resolved, "refusals.json"), `${JSON.stringify(evidence.refusals, null, 2)}\n`);
  fs.writeFileSync(path.join(resolved, "halt.log"), `${JSON.stringify(evidence, null, 2)}\n`);
  const failedDir = nextFailedContentDir(resolved, evidence.halt_iso_timestamp);
  fs.renameSync(resolved, failedDir);
  return failedDir;
}

if (require.main === module) {
  const activeContentDir = process.argv[2];
  const evidencePath = process.argv[3];
  if (activeContentDir === undefined || evidencePath === undefined) {
    throw new Error("MISSING_INPUT: active_content_dir, evidence_path");
  }
  const evidence = JSON.parse(fs.readFileSync(evidencePath, "utf8")) as HaltEvidence;
  haltContentDir(activeContentDir, evidence);
  process.exitCode = 1;
}
