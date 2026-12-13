#!/usr/bin/env bun
// The single definition of what a framework release drops and the whole body
// of the publish step (plan D1, D2): read-tree <ref>, remove RELEASE_DROPS
// plus the consumer-exclusions paths from a temp index, rewrite the index
// copies of package.json and bunfig.toml, write-tree, commit-tree with the
// previous release as the only parent (or none for a first release) while
// the main SHA stays in the message, and push the result to origin/release
// from the CLI. The `rebuild` CLI entry rewrites an existing chain into
// that release-only shape with byte-identical trees and writes the
// old-to-new SHA map into the working tree.
// Node builtins and git only: the Actions job installs no packages, and
// consumer-exclusions.ts imports nothing.

import { CONSUMER_EXCLUDED_DIRS, CONSUMER_EXCLUDED_GLOBS, CONSUMER_EXCLUDED_RELS } from "../../../workflow/scripts/lib/consumer-exclusions";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const NL: string = String.fromCharCode(10);

// Release-only drops beyond the consumer-exclusions list: the framework's
// own test folders and the granted recording runs that build scratch
// consumers from HEAD. An explicit `drops` option replaces this list (and
// the consumer exclusions) so fixtures can still build a legacy release.
export const RELEASE_DROPS: readonly string[] = [
  "issues",
  ".github/workflows/release-branch.yml",
  ".claude/scoreboard",
  ".claude/hooks/tests",
  ".claude/test-growth",
  ".claude/workflow/scripts/capture-chain-evidence.ts",
  ".claude/workflow/scripts/record-fixture-weave.ts",
  ".claude/workflow/scripts/record-homepage-chain.ts",
  ".claude/workflow/scripts/record-satellite-write-stage.ts",
  ".claude/workflow/scripts/record-topic-ownership.ts",
  ".claude/workflow/scripts/test",
  ".claude/workspaces/seo/satellite-network/test",
  ".claude/skills/_shared/libraries/ahrefs-client/test",
  ".claude/skills/admin-emdash-fleet/test",
  ".claude/skills/admin-factory-update/test",
  ".claude/skills/admin-satellite-discard/test",
  ".claude/skills/admin-satellite-network-decommission/test",
  ".claude/skills/arch-create-analytics-config/test",
  ".claude/skills/arch-create-wireframe/test",
  ".claude/skills/arch-define-entity/test",
  ".claude/skills/arch-differentiate-satellite-anatomy/test",
  ".claude/skills/arch-discover-providers/test",
  ".claude/skills/arch-plan-satellite-network/test",
  ".claude/skills/cast-draft-changelog/test",
  ".claude/skills/cast-satellite-status-report/test",
  ".claude/skills/design-bootstrap-image-slots/test",
  ".claude/skills/design-create-components/test",
  ".claude/skills/design-create-compositions/test",
  ".claude/skills/design-create-design-system/test",
  ".claude/skills/design-create-mockup/test",
  ".claude/skills/design-satellite-homepage/test",
  ".claude/skills/dev-build-astro/test",
  ".claude/skills/dev-build-emdash/test",
  ".claude/skills/dev-cf-domain-purchase/test",
  ".claude/skills/dev-cf-pages-deploy/test",
  ".claude/skills/dev-cf-workers-deploy/test",
  ".claude/skills/dev-cf-workers-setup/test",
  ".claude/skills/dev-index-urls/scripts/test",
  ".claude/skills/dev-lens-connector/test",
  ".claude/skills/dev-render-satellite/test",
  ".claude/skills/test-audit-backlink-portfolio/scripts/test",
  ".claude/skills/test-audit-backlink-portfolio/test",
  ".claude/skills/test-audit-design-impeccable/test",
  ".claude/skills/test-audit-journey-strategy/scripts/test",
  ".claude/skills/test-audit-live-site/test",
  ".claude/skills/test-audit-satellite-network/test",
  ".claude/skills/test-audit-technical-seo/test",
  ".claude/skills/test-verify/test",
  ".claude/skills/write-network-link-plan/test",
  ".claude/skills/write-satellite-content/test",
  ".claude/skills/write-satellite-publish-cadence/test",
  "integrations/tests",
];

const FORBIDDEN_SCRIPTS: ReadonlySet<string> = new Set([
  "hooks:verify",
  "hooks:verify:core",
  "hooks:selftest",
  "hooks:parity",
  "hooks:verify-libraries",
  "hooks:verify-mojibake",
  "framework:verify",
  "framework:verify:cheap",
  "framework:verify:core",
  "framework:rerun",
]);

const BOT_NAME: string = "github-actions[bot]";
const BOT_EMAIL: string = "41898282+github-actions[bot]@users.noreply.github.com";
const NOOP_LINE: string = "release already matches main without issues/";
const RELEASE_REF: string = "origin/release";
export const REWRITE_MAP_PATH: string = ".claude/skills/admin-factory-update/scripts/release-rewrite-map.json";

export type BuildReleaseOpts = { repoDir: string; ref: string; previousRef: string | null; drops?: readonly string[] };

const git = (repoDir: string, args: readonly string[], env: NodeJS.ProcessEnv, input?: string): string => {
  try {
    return execFileSync("git", ["-C", repoDir].concat(args), { encoding: "utf8", env, input, maxBuffer: 64 * 1024 * 1024, stdio: ["pipe", "pipe", "pipe"] }).trim();
  } catch (error) {
    const stderr: string = String((error as { stderr?: string | Buffer | null }).stderr ?? "").trim();
    throw new Error("git " + args.join(" ") + " failed: " + stderr);
  }
};

// `git rev-parse -q --verify` exits 1 for an absent ref: the one probe here
// whose failure is a value, not an error.
const refOrNull = (repoDir: string, ref: string, env: NodeJS.ProcessEnv): string | null => {
  try {
    const sha: string = execFileSync("git", ["-C", repoDir, "rev-parse", "-q", "--verify", ref], { encoding: "utf8", env, stdio: ["ignore", "pipe", "pipe"] }).trim();
    return sha.length > 0 ? sha : null;
  } catch (error) {
    if ((error as { status?: number | null }).status === 1) {
      return null;
    }
    throw error;
  }
};

const globToRegExp = (glob: string): RegExp => {
  let out = "^";
  let i: number = 0;
  while (i < glob.length) {
    const ch: string = glob[i] as string;
    if (ch === "*" && glob[i + 1] === "*" && glob[i + 2] === "/") {
      out += "(?:.*/)?";
      i += 3;
    } else if (ch === "*" && glob[i + 1] === "*") {
      out += ".*";
      i += 2;
    } else if (ch === "*") {
      out += "[^/]*";
      i += 1;
    } else if (ch === "?") {
      out += "[^/]";
      i += 1;
    } else {
      out += ch.replace(/[.+^${}()|[\]\\]/g, "\\$&");
      i += 1;
    }
  }
  return new RegExp(out + "$");
};

const isDroppedPath = (p: string, literals: readonly string[], globs: readonly RegExp[]): boolean =>
  literals.some((d: string): boolean => p === d || p.startsWith(d + "/")) || globs.some((g: RegExp): boolean => g.test(p));

type IndexBlob = { mode: string; text: string };

const readIndexBlob = (repoDir: string, env: NodeJS.ProcessEnv, rel: string): IndexBlob | null => {
  const entry: string = git(repoDir, ["ls-files", "-s", "--", rel], env);
  if (entry.length === 0) {
    return null;
  }
  const parts: string[] = entry.split(" ");
  return { mode: parts[0] as string, text: git(repoDir, ["cat-file", "blob", parts[1] as string], env) };
};

const writeIndexBlob = (repoDir: string, env: NodeJS.ProcessEnv, indexDir: string, rel: string, mode: string, text: string): void => {
  const rewritten: string = path.join(indexDir, rel);
  writeFileSync(rewritten, text, "utf8");
  const newSha: string = git(repoDir, ["hash-object", "-w", rewritten], env);
  git(repoDir, ["update-index", "--cacheinfo", mode + "," + newSha + "," + rel], env);
};

const INTERPRETER_PATH_RE: RegExp = /(?:\bbun|\bnode|\bpython3)\s+(?:--?[A-Za-z-]+(?:=\S+)?\s+)*(\.?\.?\/[^\s'"`;&|()]+|[A-Za-z0-9_.-]+\/[^\s'"`;&|()]+)/g;

const givesAbsentInterpreterPath = (value: string, releasePaths: ReadonlySet<string>): boolean => {
  INTERPRETER_PATH_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = INTERPRETER_PATH_RE.exec(value)) !== null) {
    const tok: string = (m[1] as string).replace(/^\.\//, "").replace(/[.,:]+$/, "");
    if (tok.length > 0 && !releasePaths.has(tok)) {
      return true;
    }
  }
  return false;
};

// The release package.json loses the framework's own check scripts: the
// forbidden keys, every test:/check:/replay: key, keys running `bun test`,
// and keys giving an interpreter a path absent from the release tree; then,
// to a fixpoint, keys whose value tokens name a dropped key. Works on the
// temp index; an absent scripts map is a no-op.
const rewriteReleasePackage = (repoDir: string, env: NodeJS.ProcessEnv, indexDir: string, releasePaths: ReadonlySet<string>): void => {
  const blob: IndexBlob | null = readIndexBlob(repoDir, env, "package.json");
  if (blob === null) {
    return;
  }
  const pkg: Record<string, unknown> = JSON.parse(blob.text) as Record<string, unknown>;
  const scripts: unknown = pkg["scripts"];
  if (typeof scripts !== "object" || scripts === null || Array.isArray(scripts)) {
    return;
  }
  const map: Record<string, unknown> = scripts as Record<string, unknown>;
  const dropped: Set<string> = new Set<string>();
  for (const key of Object.keys(map)) {
    const value: unknown = map[key];
    if (typeof value !== "string") {
      continue;
    }
    if (
      FORBIDDEN_SCRIPTS.has(key)
      || key.startsWith("test:")
      || key.startsWith("check:")
      || key.startsWith("replay:")
      || /\bbun\s+test\b/.test(value)
      || givesAbsentInterpreterPath(value, releasePaths)
    ) {
      dropped.add(key);
    }
  }
  let expanded: boolean = true;
  while (expanded) {
    expanded = false;
    for (const key of Object.keys(map)) {
      if (dropped.has(key)) {
        continue;
      }
      const value: unknown = map[key];
      if (typeof value !== "string") {
        continue;
      }
      const tokens: string[] = value.split(/[\s&;|'"`]+/).filter((t: string): boolean => t.length > 0);
      if (tokens.some((t: string): boolean => dropped.has(t))) {
        dropped.add(key);
        expanded = true;
      }
    }
  }
  if (dropped.size === 0) {
    return;
  }
  for (const key of dropped) {
    delete map[key];
  }
  writeIndexBlob(repoDir, env, indexDir, "package.json", blob.mode, JSON.stringify(pkg, null, 2) + NL);
};

// The release bunfig.toml loses only the [test] preload line (it puts the
// framework's test stubs on PATH for every `bun test`); [install] stays.
const rewriteReleaseBunfig = (repoDir: string, env: NodeJS.ProcessEnv, indexDir: string): void => {
  const blob: IndexBlob | null = readIndexBlob(repoDir, env, "bunfig.toml");
  if (blob === null) {
    return;
  }
  let inTest: boolean = false;
  const kept: string[] = [];
  let changed: boolean = false;
  for (const line of blob.text.split(NL)) {
    const trimmed: string = line.trim();
    if (trimmed.startsWith("[")) {
      inTest = trimmed === "[test]";
    }
    if (inTest && /^preload\s*=/.test(trimmed)) {
      changed = true;
      continue;
    }
    kept.push(line);
  }
  if (!changed) {
    return;
  }
  writeIndexBlob(repoDir, env, indexDir, "bunfig.toml", blob.mode, kept.join(NL));
};

// Returns the existing release commit untouched when the stripped tree already
// matches it, so a push of main with no drop-list change moves nothing.
export const buildReleaseCommit = (opts: BuildReleaseOpts): string => {
  const useDefaults: boolean = opts.drops === undefined;
  const drops: readonly string[] = opts.drops ?? RELEASE_DROPS;
  const literals: readonly string[] = useDefaults ? [...drops, ...CONSUMER_EXCLUDED_DIRS, ...CONSUMER_EXCLUDED_RELS] : drops;
  const globRegexps: readonly RegExp[] = useDefaults ? CONSUMER_EXCLUDED_GLOBS.map((g: string): RegExp => globToRegExp(g)) : [];
  const pathspecs: readonly string[] = useDefaults
    ? [...literals, ...CONSUMER_EXCLUDED_GLOBS.map((g: string): string => ":(glob)" + g)]
    : drops;
  const rewrite: boolean = useDefaults || drops.includes(".claude/scoreboard");
  const prev: string | null = opts.previousRef === null ? null : refOrNull(opts.repoDir, opts.previousRef, process.env);
  const refSha: string = git(opts.repoDir, ["rev-parse", "--verify", opts.ref], process.env);
  const indexDir: string = mkdtempSync(path.join(tmpdir(), "release-build-"));
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    GIT_INDEX_FILE: path.join(indexDir, "index"),
    GIT_AUTHOR_NAME: BOT_NAME,
    GIT_AUTHOR_EMAIL: BOT_EMAIL,
    GIT_COMMITTER_NAME: BOT_NAME,
    GIT_COMMITTER_EMAIL: BOT_EMAIL,
  };
  try {
    git(opts.repoDir, ["read-tree", opts.ref + "^{tree}"], env);
    if (pathspecs.length > 0) {
      git(opts.repoDir, ["rm", "-rq", "--cached", "--ignore-unmatch", "--"].concat(pathspecs), env);
    }
    if (rewrite) {
      const treePaths: string[] = git(opts.repoDir, ["ls-tree", "-r", "--name-only", opts.ref], process.env).split(NL).filter((s: string): boolean => s.length > 0);
      const releasePaths: Set<string> = new Set<string>(treePaths.filter((p: string): boolean => !isDroppedPath(p, literals, globRegexps)));
      rewriteReleasePackage(opts.repoDir, env, indexDir, releasePaths);
      rewriteReleaseBunfig(opts.repoDir, env, indexDir);
    }
    const tree: string = git(opts.repoDir, ["write-tree"], env);
    if (prev !== null && git(opts.repoDir, ["rev-parse", prev + "^{tree}"], process.env) === tree) {
      return prev;
    }
    // release-only-history: the previous release is the sole parent (none
    // for a first release); the main SHA survives only in the message, so a
    // release commit never reaches main history.
    const parents: readonly string[] = prev === null ? [] : ["-p", prev];
    const args: readonly string[] = ["commit-tree", tree].concat(parents, ["-m", "release: main " + refSha + " without issues/"]);
    return git(opts.repoDir, args, env);
  } finally {
    rmSync(indexDir, { recursive: true, force: true });
  }
};

// Rewrites the commit object at `sha` with exactly `parents` as its parent
// lines, keeping the tree, every other header and the message bytes verbatim
// (D3: provenance headers carry over unchanged, so the rebuilt commit of an
// unchanged chain rewrites to the same object).
export const rewriteCommitParents = (repoDir: string, sha: string, parents: readonly string[]): string => {
  const raw: string = git(repoDir, ["cat-file", "commit", sha], process.env);
  const lines: string[] = raw.split(NL);
  const kept: string[] = [];
  let i: number = 0;
  while (i < lines.length && lines[i] !== "") {
    const line: string = lines[i] as string;
    if (line.startsWith("parent ")) {
      i += 1;
      continue;
    }
    kept.push(line);
    if (line.startsWith("tree ")) {
      for (const parent of parents) {
        kept.push("parent " + parent);
      }
    }
    i += 1;
  }
  const head: string = kept.join(NL);
  const message: string = lines.slice(i + 1).join(NL);
  return git(repoDir, ["hash-object", "-w", "-t", "commit", "--stdin"], process.env, head + NL + NL + message);
};

// `rebuild` (D2): enumerate the release chain by first parent with main
// excluded, rewrite each commit with release-only parents byte-identically,
// point refs/heads/release at the new tip and write the old-to-new map into
// the working tree uncommitted for the operator to commit on main.
export const rebuildReleaseChain = (repoDir: string): string => {
  const tip: string | null = refOrNull(repoDir, "refs/heads/release", process.env);
  if (tip === null) {
    throw new Error("refs/heads/release does not exist; nothing to rebuild");
  }
  const listed: string = git(repoDir, ["rev-list", "--first-parent", "refs/heads/release", "--not", "main"], process.env);
  const tipToRoot: string[] = listed.split(NL).filter((s: string): boolean => s.length > 0);
  const rootToTip: string[] = [...tipToRoot].reverse();
  const map: Record<string, string> = {};
  let newPrev: string | null = null;
  for (const oldSha of rootToTip) {
    const rewritten: string = rewriteCommitParents(repoDir, oldSha, newPrev === null ? [] : [newPrev]);
    map[oldSha] = rewritten;
    newPrev = rewritten;
  }
  const newTip: string = newPrev as string;
  git(repoDir, ["update-ref", "refs/heads/release", newTip], process.env);
  const mapAbs: string = path.join(repoDir, REWRITE_MAP_PATH);
  mkdirSync(path.dirname(mapAbs), { recursive: true });
  writeFileSync(mapAbs, JSON.stringify(map, null, 2) + NL, "utf8");
  return newTip;
};

if (import.meta.main) {
  if (process.argv[2] === "rebuild") {
    const tip: string = rebuildReleaseChain(process.cwd());
    process.stdout.write(tip + NL);
    process.exit(0);
  }
  const sha: string = (process.env.GITHUB_SHA ?? "").trim();
  if (sha.length === 0) {
    process.stderr.write("usage: GITHUB_SHA=<commit> bun .claude/skills/admin-factory-update/scripts/release-build.ts" + NL);
    process.exit(1);
  }
  const repoDir: string = process.cwd();
  const prev: string | null = refOrNull(repoDir, RELEASE_REF, process.env);
  const commit: string = buildReleaseCommit({ repoDir, ref: sha, previousRef: RELEASE_REF });
  if (commit === prev) {
    process.stdout.write(NOOP_LINE + NL);
  } else {
    git(repoDir, ["push", "origin", commit + ":refs/heads/release"], process.env);
    process.stdout.write(commit + NL);
  }
}
