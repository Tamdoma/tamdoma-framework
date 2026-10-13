#!/usr/bin/env bun

// select/verify boundary for technical-seo packs: select scans
// <pack-root>/*/findings.json and classifies every pack by
// provenance.target_host; verify is the refusal path init-run-manifest.ts
// imports so record-time and read-time checks are the same code.
// Folder names are never inspected.

import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

export class RunnerHalt extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(`${code}: ${message}`);
    this.name = "RunnerHalt";
    this.code = code;
  }
}

// libraries/url-normalisation.md posture: lowercase, strip one leading www.,
// strip a trailing dot. The one rule shared by select, verify, and init's host
// derivation from --target-url.
export const normalizeHost = (input: string): string => {
  const host = input.toLowerCase();
  return (host.startsWith("www.") ? host.slice("www.".length) : host).replace(/\.$/, "");
};

export const sha256File = (path: string): string =>
  createHash("sha256").update(readFileSync(path)).digest("hex");

interface Findings {
  readonly path: string;
  readonly sha256: string;
  readonly host: string | undefined;
}

type FindingsLoad =
  | { readonly status: "ok"; readonly findings: Findings }
  | { readonly status: "missing" }
  | { readonly status: "unparseable" };

const loadFindings = (packDir: string): FindingsLoad => {
  const path = join(packDir, "findings.json");
  if (!existsSync(path)) return { status: "missing" };
  const bytes = readFileSync(path);
  let parsed: unknown;
  try {
    parsed = JSON.parse(bytes.toString("utf8"));
  } catch {
    return { status: "unparseable" };
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return { status: "unparseable" };
  }
  const provenance = (parsed as Record<string, unknown>).provenance;
  const rawHost =
    typeof provenance === "object" && provenance !== null
      ? (provenance as Record<string, unknown>).target_host
      : undefined;
  return {
    status: "ok",
    findings: {
      path,
      sha256: createHash("sha256").update(bytes).digest("hex"),
      host: typeof rawHost === "string" ? normalizeHost(rawHost) : undefined,
    },
  };
};

// The single pack refusal path: init-run-manifest.ts imports it for
// record-time and resume-time checks so no verify logic is duplicated.
export const verifyPack = (
  packDir: string,
  targetHost: string,
  expectSha256?: string,
): { findingsSha256: string } => {
  const loaded = loadFindings(packDir);
  if (loaded.status === "missing") {
    throw new RunnerHalt("PACK_MISSING", join(packDir, "findings.json"));
  }
  if (loaded.status === "unparseable") {
    throw new RunnerHalt("PACK_UNPARSEABLE", join(packDir, "findings.json"));
  }
  const { findings } = loaded;
  if (findings.host === undefined) {
    throw new RunnerHalt("LEGACY_PACK", `missing-provenance-target-host (${findings.path})`);
  }
  const target = normalizeHost(targetHost);
  if (findings.host !== target) {
    throw new RunnerHalt("PACK_WRONG_SITE", `${findings.path} records target_host ${findings.host}, expected ${target}`);
  }
  if (expectSha256 !== undefined && findings.sha256 !== expectSha256.toLowerCase()) {
    throw new RunnerHalt("PACK_CHANGED", `${findings.path} sha256 ${findings.sha256} differs from recorded ${expectSha256.toLowerCase()}`);
  }
  return { findingsSha256: findings.sha256 };
};

const VALUE_FLAGS: Record<string, ReadonlySet<string>> = {
  select: new Set(["--pack-root", "--target-host"]),
  verify: new Set(["--pack", "--target-host", "--expect-sha256"]),
};

const parseArgs = (argv: string[], valueFlags: ReadonlySet<string>): Map<string, string> => {
  const flags = new Map<string, string>();
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (!valueFlags.has(arg)) throw new RunnerHalt("USAGE", `unexpected argument: ${arg}`);
    const value = argv[index + 1];
    if (value === undefined) throw new RunnerHalt("USAGE", `${arg} requires a value`);
    if (flags.has(arg)) throw new RunnerHalt("USAGE", `duplicate argument: ${arg}`);
    flags.set(arg, value);
    index += 1;
  }
  return flags;
};

const required = (flags: Map<string, string>, flag: string, usage: string): string => {
  const value = flags.get(flag);
  if (value === undefined) throw new RunnerHalt("USAGE", `required: ${usage}`);
  return value;
};

const print = (value: unknown): void => {
  process.stdout.write(`${JSON.stringify(value)}\n`);
};

const runSelect = (packRoot: string, targetHost: string): number => {
  if (!existsSync(packRoot)) throw new RunnerHalt("USAGE", `pack root not found: ${packRoot}`);
  const target = normalizeHost(targetHost);
  const matched: { dir: string; sha256: string }[] = [];
  const refused: { pack_root: string; reason: string }[] = [];
  const dirs = readdirSync(packRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => join(packRoot, entry.name))
    .sort((left, right) => left.localeCompare(right));
  for (const dir of dirs) {
    const loaded = loadFindings(dir);
    if (loaded.status !== "ok") {
      refused.push({ pack_root: dir, reason: "unreadable" });
      continue;
    }
    if (loaded.findings.host === undefined) {
      refused.push({ pack_root: dir, reason: "legacy" });
      continue;
    }
    if (loaded.findings.host !== target) {
      refused.push({ pack_root: dir, reason: "excluded" });
      continue;
    }
    matched.push({ dir, sha256: loaded.findings.sha256 });
  }
  if (matched.length === 1) {
    print({ status: "selected", pack_root: matched[0].dir, findings_sha256: matched[0].sha256 });
    return 0;
  }
  if (matched.length > 1) {
    print({ status: "multiple", candidates: matched.map((pack) => pack.dir) });
    return 2;
  }
  print({ status: "none", packs: refused });
  return 0;
};

const main = (argv: string[]): number => {
  const [subcommand, ...rest] = argv;
  const valueFlags = subcommand === undefined ? undefined : VALUE_FLAGS[subcommand];
  if (valueFlags === undefined) throw new RunnerHalt("USAGE", "subcommand: select|verify");
  const flags = parseArgs(rest, valueFlags);
  if (subcommand === "select") {
    return runSelect(
      required(flags, "--pack-root", "--pack-root --target-host"),
      required(flags, "--target-host", "--pack-root --target-host"),
    );
  }
  const verified = verifyPack(
    required(flags, "--pack", "--pack --target-host [--expect-sha256]"),
    required(flags, "--target-host", "--pack --target-host [--expect-sha256]"),
    flags.get("--expect-sha256"),
  );
  print({ status: "verified", findings_sha256: verified.findingsSha256 });
  return 0;
};

if (import.meta.main) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (error) {
    if (error instanceof RunnerHalt) {
      process.stderr.write(`HALT: ${error.message}\n`);
      process.exitCode = 1;
    } else {
      throw error;
    }
  }
}
