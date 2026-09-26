#!/usr/bin/env bun
// Prints the framework CLAUDE.md block of a release ref verbatim (D9).
// admin-project-init prepends this output above an unmarked CLAUDE.md.
import { execFileSync } from "node:child_process";
import { CLAUDE_MARKERS, splitBlock } from "./root-files";
import type { BlockSplit } from "./root-files";

const CANONICAL_FETCH_URL: string = "https://github.com/Tamdoma/tamdoma-framework.git";
const PUSH_BLOCK_URL: string = "no_push://tamdomasource";
const DEFAULT_REF: string = "tamdomasource/release";
const REMOTE_NAME: string = "tamdomasource";
const NL: string = String.fromCharCode(10);

type GitTryResult = { ok: boolean; stdout: string; stderr: string; status: number | null };
type GitFailure = Error & { status?: number | null; stdout?: string | Uint8Array | null; stderr?: string | Uint8Array | null };

const gitTry = (args: readonly string[]): GitTryResult => {
  try {
    const stdout: string = execFileSync("git", [...args], {
      cwd: process.cwd(),
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
      stdio: ["ignore", "pipe", "pipe"]
    });
    return { ok: true, stdout: stdout, stderr: "", status: 0 };
  } catch (error) {
    const failure: GitFailure = error as GitFailure;
    const outText: string = failure.stdout == null ? "" : failure.stdout.toString();
    const errText: string = failure.stderr == null ? "" : failure.stderr.toString();
    const st: number | null = failure.status == null ? null : failure.status;
    return { ok: false, stdout: outText, stderr: errText, status: st };
  }
};

function fail(message: string): never {
  process.stderr.write(message + NL);
  process.exit(1);
}

const ensureRemote = (): void => {
  const got: GitTryResult = gitTry(["config", "--get", "remote.tamdomasource.url"]);
  if (!got.ok) {
    const added: GitTryResult = gitTry(["remote", "add", REMOTE_NAME, CANONICAL_FETCH_URL]);
    if (!added.ok) {
      fail("Failed to add " + REMOTE_NAME + ": " + added.stderr.slice(0, 2000));
    }
    const pushed: GitTryResult = gitTry(["remote", "set-url", "--push", REMOTE_NAME, PUSH_BLOCK_URL]);
    if (!pushed.ok) {
      fail("Failed to set push URL: " + pushed.stderr.slice(0, 2000));
    }
    return;
  }
  const fetchUrl: string = got.stdout.trim();
  if (fetchUrl !== CANONICAL_FETCH_URL) {
    fail("Remote " + REMOTE_NAME + " has non-canonical URL: " + fetchUrl);
  }
};

const main = (): void => {
  const argv: string[] = process.argv.slice(2);
  if (argv.length > 1 || (argv.length === 1 && argv[0] !== undefined && argv[0].startsWith("-"))) {
    fail("usage: print-framework-block.ts [<ref>]");
  }
  const ref: string = argv.length === 1 ? argv[0] as string : DEFAULT_REF;
  ensureRemote();
  const fetchRes: GitTryResult = gitTry(["fetch", REMOTE_NAME]);
  if (!fetchRes.ok) {
    fail("Fetch failed: " + (fetchRes.stdout + fetchRes.stderr).slice(0, 2000));
  }
  const ls: GitTryResult = gitTry(["ls-tree", "-z", ref, "--", "CLAUDE.md"]);
  if (!ls.ok || ls.stdout.length === 0) {
    fail(ref + " has no CLAUDE.md");
  }
  const record: string = ls.stdout.split(String.fromCharCode(0))[0] ?? "";
  const tab: number = record.indexOf("\t");
  const meta: string[] = record.slice(0, tab === -1 ? record.length : tab).split(" ");
  const blob: string = meta[2] === undefined ? "" : meta[2];
  if (blob.length === 0) {
    fail("cannot read CLAUDE.md blob at " + ref);
  }
  const cat: GitTryResult = gitTry(["cat-file", "blob", blob]);
  if (!cat.ok) {
    fail("Failed to read CLAUDE.md at " + ref + ": " + cat.stderr.slice(0, 2000));
  }
  const split: BlockSplit = splitBlock(cat.stdout, CLAUDE_MARKERS);
  if (split.kind !== "block") {
    fail(ref + " CLAUDE.md " + (split.kind === "none" ? "has no framework block" : "has malformed markers: " + split.reason));
  }
  process.stdout.write(split.block + NL);
  process.exit(0);
};

try {
  main();
} catch (error) {
  const message: string = error instanceof Error ? error.message : String(error);
  process.stderr.write("Error: " + message + NL);
  process.exit(1);
}
