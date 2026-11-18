// Replay helper for recorded Wrangler answers (recording-replay leaf).
// A caller passes the pin file, argv and an optional case name; the helper
// resolves the recordings directory from the pin, matches argv against the
// declared positional pattern in cases.json, and returns the recorded exit
// code and streams byte-exact. File-writing cases write recorded bytes (or
// caller-supplied fake-account content) where the argv names them.
// Failures: recording-missing (no case for argv/scenario),
// recording-pin-stale (pin version differs from the recordings under it) and
// recording-declaration-mismatch (the selected case's declared argv pattern
// does not match its own recorded argv; names case and both argv lists, and
// no caller retry turns it into another case's replay).
// Also exports scanRecordingImports, the production data/recordings ban, and
// patternMatches for the all-declarations drift check (one matcher).

import * as fs from "node:fs";
import * as path from "node:path";

export type ReplayInput = {
  pinFile: string; // repo-relative or absolute
  argv: string[];
  case?: string; // scenario selector = case directory name
  fileContents?: Record<string, string>; // case-relative files_written overrides
  repoRoot?: string;
};

export type ReplayResult = { exit_code: number; stdout: string; stderr: string };

export class RecordingDeclarationMismatchError extends Error {}

export type CaseFile = {
  case: string;
  tool: string;
  version: string;
  pin_file: string;
  argv: string[];
  scenario: string;
  exit_code: number;
  files_written: string[];
};

export type CaseDeclaration = {
  name: string;
  argv: string[];
  file_targets?: Array<{ flag: string; file: string }>;
  runnable?: boolean;
  resources?: Array<{ slot: string; kind: string; name?: string; label?: string }>;
  cleanup_argv?: string[];
};

export type DeclarationsFile = {
  tool: string;
  version: string;
  pin_file: string;
  cases: CaseDeclaration[];
};

const SLOT = /^\{[^}]+\}$/;

export const patternMatches = (pattern: string[], argv: string[]): boolean =>
  pattern.length === argv.length &&
  pattern.every((token, i) => SLOT.test(token) || token === argv[i]);

const listFiles = (dir: string, suffix: string): string[] => {
  const out: string[] = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { recursive: true }) as string[]) {
    if (entry.split(path.sep).some((segment) => segment.startsWith("."))) continue;
    const full = path.join(dir, entry);
    if (entry.endsWith(suffix) && fs.statSync(full).isFile()) out.push(full);
  }
  return out;
};

export const replayRecording = (input: ReplayInput): ReplayResult => {
  const repoRoot = input.repoRoot ?? process.cwd();
  const pinPath = path.isAbsolute(input.pinFile) ? input.pinFile : path.join(repoRoot, input.pinFile);
  if (!fs.existsSync(pinPath)) {
    throw new Error(`recording-pin-stale: pin file ${input.pinFile} does not exist`);
  }
  const pinVersion = fs.readFileSync(pinPath, "utf-8").trim();
  const pinBase = path.basename(pinPath);
  const recordingsRoot = path.join(path.dirname(pinPath), "recordings");

  // Candidate cases are those whose pin_file basename equals this pin's
  // basename; that distinguishes wrangler-version.txt (standard/) from
  // wrangler-emdash-version.txt (emdash/) under one recordings root.
  const candidates: Array<{ dir: string; json: CaseFile }> = [];
  for (const casePath of listFiles(recordingsRoot, "case.json")) {
    const json = JSON.parse(fs.readFileSync(casePath, "utf-8")) as CaseFile;
    if (path.basename(json.pin_file) === pinBase) {
      candidates.push({ dir: path.dirname(casePath), json });
    }
  }
  if (candidates.length === 0) {
    throw new Error(
      `recording-pin-stale: pin ${input.pinFile} (version ${pinVersion}) has no recordings under ${recordingsRoot}`,
    );
  }
  const recordedVersions = [...new Set(candidates.map((c) => c.json.version))];
  if (!recordedVersions.includes(pinVersion) || recordedVersions.length !== 1) {
    throw new Error(
      `recording-pin-stale: pin ${input.pinFile} holds version ${pinVersion} but recordings under ${recordingsRoot} hold ${recordedVersions.join(", ")}`,
    );
  }

  const byName = new Map(candidates.map((c) => [c.json.case, c]));
  const declarations = new Map<string, CaseDeclaration>();
  for (const declPath of listFiles(recordingsRoot, "cases.json")) {
    const decl = JSON.parse(fs.readFileSync(declPath, "utf-8")) as DeclarationsFile;
    if (path.basename(decl.pin_file) !== pinBase) continue;
    for (const c of decl.cases) declarations.set(c.name, c);
  }

  // pin_dir is the directory holding this pin's cases, the parent of the
  // case directories, e.g. recordings/wrangler-4.54.0 or .../standard.
  const pinDir = path.dirname(candidates[0].dir);
  const missing = (reason: string): never => {
    const scenario = input.case ?? "(none given)";
    throw new Error(
      `recording-missing: ${reason}; argv=${JSON.stringify(input.argv)} scenario=${scenario} pin_dir=${pinDir}`,
    );
  };

  // A selected case whose cases.json declaration does not match its own
  // recorded argv is refused outright: declared patterns are a second
  // contract that can drift, and replaying a never-recorded call off one is
  // a false pass (learnings/history/2026-10-16-cases-json-argv-drift.md).
  const refuseDrifted = (caseName: string, decl: CaseDeclaration | undefined, recordedArgv: string[]): void => {
    if (decl !== undefined && !patternMatches(decl.argv, recordedArgv)) {
      throw new RecordingDeclarationMismatchError(
        `recording-declaration-mismatch: case ${caseName} declares argv=${JSON.stringify(decl.argv)} but its recording holds argv=${JSON.stringify(recordedArgv)}`,
      );
    }
  };

  let selected: { dir: string; json: CaseFile; decl?: CaseDeclaration };
  if (input.case !== undefined) {
    const hit = byName.get(input.case);
    if (hit === undefined) missing(`no recorded case named ${input.case}`);
    const found = hit as { dir: string; json: CaseFile };
    const decl = declarations.get(input.case);
    refuseDrifted(input.case, decl, found.json.argv);
    const pattern = decl?.argv ?? found.json.argv;
    if (!patternMatches(pattern, input.argv)) {
      missing(`case ${input.case} does not match argv against its declared pattern`);
    }
    selected = { dir: found.dir, json: found.json, decl };
  } else {
    const matching = candidates.filter((c) => {
      const decl = declarations.get(c.json.case);
      const pattern = decl?.argv ?? c.json.argv;
      return patternMatches(pattern, input.argv);
    });
    if (matching.length === 0) {
      const recordedHit = candidates.find((c) => patternMatches(c.json.argv, input.argv));
      if (recordedHit !== undefined) refuseDrifted(recordedHit.json.case, declarations.get(recordedHit.json.case), recordedHit.json.argv);
      missing("no case matches");
    }
    if (matching.length > 1) {
      missing(`ambiguous: ${matching.map((c) => c.json.case).join(", ")} match; pass case`);
    }
    const found = matching[0] as { dir: string; json: CaseFile };
    selected = { dir: found.dir, json: found.json, decl: declarations.get(found.json.case) };
    refuseDrifted(found.json.case, selected.decl, found.json.argv);
  }

  // File outputs: each recorded files_written entry maps to the argv element
  // following its declared flag; the recorded bytes (or the caller's
  // fileContents override) are written at that destination.
  const written = selected.json.files_written;
  if (written.length > 0) {
    const targets = selected.decl?.file_targets ?? [];
    for (const rel of written) {
      const target = targets.find((t) => t.file === rel);
      if (!target) {
        throw new Error(
          `recording-missing: case ${selected.json.case} lists ${rel} in files_written but cases.json declares no file_targets entry for it`,
        );
      }
      const flagIndex = input.argv.indexOf(target.flag);
      const dest = flagIndex >= 0 ? input.argv[flagIndex + 1] : undefined;
      if (!dest) {
        throw new Error(
          `recording-missing: case ${selected.json.case} needs ${target.flag} <path> in argv to place ${rel}`,
        );
      }
      const override = input.fileContents?.[rel];
      const sourcePath = path.join(selected.dir, rel);
      if (override !== undefined) {
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.writeFileSync(dest, override);
      } else if (fs.statSync(sourcePath).isDirectory()) {
        fs.cpSync(sourcePath, dest, { recursive: true });
      } else {
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.copyFileSync(sourcePath, dest);
      }
    }
  }

  return {
    exit_code: selected.json.exit_code,
    stdout: fs.readFileSync(path.join(selected.dir, "stdout.txt"), "utf-8"),
    stderr: fs.readFileSync(path.join(selected.dir, "stderr.txt"), "utf-8"),
  };
};

export type ProductionFileSource = {
  productionFiles(): string[];
  read(p: string): string;
};

// A production script must never reach a data/recordings path; test and
// fixture recordings (test/recordings, kit/fixtures/recordings) are separate
// surfaces and are not matched.
export const scanRecordingImports = (source: ProductionFileSource): string[] => {
  const violations: string[] = [];
  for (const file of source.productionFiles()) {
    const lines = source.read(file).split("\n");
    lines.forEach((line, i) => {
      if (/data\/recordings\//.test(line)) violations.push(`${file}:${i + 1}`);
    });
  }
  return violations;
};

const parseReplayArgs = (args: string[]): { pinFile: string; caseName?: string; argv: string[] } => {
  let pinFile = "";
  let caseName: string | undefined;
  let argv: string[] = [];
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    if (a === "--pin") pinFile = args[++i] ?? "";
    else if (a === "--case") caseName = args[++i];
    else if (a === "--") argv = args.slice(i + 1);
  }
  return { pinFile, caseName, argv };
};

if (import.meta.main) {
  const { pinFile, caseName, argv } = parseReplayArgs(process.argv.slice(2));
  if (!pinFile || argv.length === 0) {
    process.stderr.write(
      "usage: bun recording-replay.ts --pin <pin-file> [--case <name>] -- <wrangler argv>\n",
    );
    process.exit(2);
  }
  try {
    const result = replayRecording({ pinFile, argv, case: caseName });
    process.stdout.write(result.stdout);
    process.stderr.write(result.stderr);
    process.exit(result.exit_code);
  } catch (error) {
    process.stderr.write(`${(error as Error).message}\n`);
    process.exit(3);
  }
}
