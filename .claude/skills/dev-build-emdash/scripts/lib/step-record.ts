/**
 * step-record.ts -- project-local conversion telemetry.
 *
 * Each convert script wraps its main in recordStep(), which appends one
 * JSONL record (name, argv, exit code, start time, seconds) to
 * <project>/.emdash/steps.jsonl. write-profile truncates that file at the
 * start of each run (it is the first convert step) and persists the
 * committed paths it removed to .emdash/removed-paths.json, merged with
 * removals a previous run recorded. export.ts
 * reads both into conversion-receipt.json. Both files live under the
 * gitignored .emdash/ dir and are never committed.
 */

import { existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { appendFile, writeFile } from "node:fs/promises";
import path from "node:path";

const STEPS_REL = path.join(".emdash", "steps.jsonl");
const REMOVED_REL = path.join(".emdash", "removed-paths.json");

export interface StepRecord {
  name: string;
  exit_code: number;
  argv: string[];
  started_at: string;
  seconds: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function projectDirFrom(argv: string[]): string | null {
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i] as string;
    if (flag === "--project") {
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith("--")) return path.resolve(next);
    } else if (flag.startsWith("--project=")) {
      return path.resolve(flag.slice("--project=".length));
    }
  }
  return null;
}

function asStepRecord(value: unknown): StepRecord {
  if (!isRecord(value)) throw new Error("step record is not an object");
  const name = value["name"];
  const exitCode = value["exit_code"];
  const argv = value["argv"];
  const startedAt = value["started_at"];
  const seconds = value["seconds"];
  if (typeof name !== "string" || typeof exitCode !== "number" || !Array.isArray(argv) || !argv.every((a): a is string => typeof a === "string") || typeof startedAt !== "string" || typeof seconds !== "number") {
    throw new Error("step record has invalid fields: " + JSON.stringify(value).slice(0, 200));
  }
  return { name, exit_code: exitCode, argv, started_at: startedAt, seconds };
}

/** Runs one convert step and appends its record to .emdash/steps.jsonl. */
export async function recordStep<T>(name: string, run: () => Promise<T> | T, argv: string[] = process.argv.slice(2)): Promise<T> {
  const projectDir = projectDirFrom(argv);
  const startedAt = new Date().toISOString();
  const clockStart = Date.now();
  const record = async (exitCode: number): Promise<void> => {
    if (projectDir === null || !existsSync(projectDir)) return;
    const step: StepRecord = {
      name,
      exit_code: exitCode,
      argv: [process.execPath, ...argv],
      started_at: startedAt,
      seconds: (Date.now() - clockStart) / 1000,
    };
    mkdirSync(path.join(projectDir, ".emdash"), { recursive: true });
    await appendFile(path.join(projectDir, STEPS_REL), JSON.stringify(step) + "\n");
  };
  try {
    const result = await run();
    // run-gates.ts returns its exit code; the other mains return void on 0.
    const exitCode = typeof result === "number" ? result : 0;
    await record(exitCode);
    return result;
  } catch (error: unknown) {
    // Scripts exit 2 for USAGE-coded errors, 1 for anything else.
    const exitCode = isRecord(error) && error["code"] === "USAGE" ? 2 : 1;
    await record(exitCode);
    throw error;
  }
}

/** Called by write-profile (first convert step) so stale records from a previous run cannot leak into the next receipt. */
export function resetStepRecords(projectDir: string): void {
  if (!existsSync(projectDir)) return;
  mkdirSync(path.join(projectDir, ".emdash"), { recursive: true });
  rmSync(path.join(projectDir, STEPS_REL), { force: true });
}

export function readStepRecords(projectDir: string): StepRecord[] {
  const file = path.join(projectDir, STEPS_REL);
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8")
    .split("\n")
    .filter((line) => line !== "")
    .map((line): StepRecord => asStepRecord(JSON.parse(line)));
}

/**
 * Persists committed paths the conversion removed; written by write-profile,
 * read by export. A rerun removes nothing that is already gone, so the new
 * list is merged with the persisted one (union) minus paths that exist
 * again in the project (a path that exists is not removed).
 */
export async function writeRemovedPaths(projectDir: string, removedPaths: string[]): Promise<void> {
  if (!existsSync(projectDir)) return;
  mkdirSync(path.join(projectDir, ".emdash"), { recursive: true });
  const pending = new Set([...readRemovedPaths(projectDir), ...removedPaths.map((rel) => rel.split(path.sep).join("/"))]);
  const rels = [...pending].filter((rel) => !existsSync(path.join(projectDir, rel))).sort();
  await writeFile(path.join(projectDir, REMOVED_REL), JSON.stringify(rels, null, 2) + "\n");
}

export function readRemovedPaths(projectDir: string): string[] {
  const file = path.join(projectDir, REMOVED_REL);
  if (!existsSync(file)) return [];
  const parsed = JSON.parse(readFileSync(file, "utf8")) as unknown;
  if (!Array.isArray(parsed) || !parsed.every((p): p is string => typeof p === "string")) {
    throw new Error("removed-paths.json is not a string array: " + file);
  }
  return parsed;
}
