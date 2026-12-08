// F2/F3 proof chain runner for cut-heavy-hooks-shared.
// Usage: bun run-owned-chain.ts <worktree> <out-log> <times-json>
//
// Derives the fully-owned chain lines reproducibly: every package.json
// test:*/hooks:* script whose referenced .claude test/script paths are all
// owned by this leaf (no sibling cut root, no lean-check-classes guard file,
// no e2e/motion/replay prefix), then runs each in sequence with `bun run`,
// teeing output to <out-log> and recording per-line wall seconds as
// CHAINLINE <script> <seconds> rows plus the JSON map at <times-json>.
// Exit 1 on the first failing line after running the rest (failure list at
// the end).

import { writeFileSync, appendFileSync } from "node:fs";
import { execSync } from "node:child_process";
import path from "node:path";
import { readFileSync } from "node:fs";

const worktree = path.resolve(process.argv[2] ?? process.cwd());
const outLog = process.argv[3] as string;
const timesJson = process.argv[4] as string;

const SIBLING_ROOTS = [
  ".claude/skills/dev-build-astro/", ".claude/skills/dev-cf-workers-deploy/",
  ".claude/skills/dev-build-emdash/", ".claude/skills/dev-render-satellite/",
  ".claude/workspaces/seo/satellite-network/", ".claude/skills/test-audit-satellite-network/",
  ".claude/skills/arch-plan-satellite-network/",
];
const GUARD = new Set([
  ".claude/hooks/tests/validate-handoff-fixtures.test.ts", ".claude/hooks/tests/context-embed.test.ts",
  ".claude/hooks/tests/validate-body-blocks.test.ts", ".claude/hooks/tests/validate-yaml-frontmatter.test.ts",
  ".claude/hooks/tests/frontmatter-fence-closure.test.ts", ".claude/hooks/tests/content-path-matching.test.ts",
  ".claude/hooks/tests/scan-skill-shape.test.ts", ".claude/hooks/tests/rule-pipeline-order.test.ts",
]);
const tracked = new Set(execSync("git ls-files", { cwd: worktree, encoding: "utf8", maxBuffer: 32 * 1024 * 1024 }).split("\n"));
const pathOwned = (p: string): boolean => {
  if (SIBLING_ROOTS.some((r) => p.startsWith(r))) return false;
  if (GUARD.has(p)) return false;
  return true;
};
const pkg = JSON.parse(readFileSync(path.join(worktree, "package.json"), "utf8")) as { scripts: Record<string, string> };
const lines: string[] = [];
for (const [name, cmd] of Object.entries(pkg.scripts).sort()) {
  if (!(name.startsWith("test:") || name.startsWith("hooks:"))) continue;
  if (name.startsWith("test:e2e") || name.startsWith("test:motion") || name.startsWith("replay:")) continue;
  // test:mockup-types-release fetches a private repo through gh with a
  // keyring token; run-check sandboxes DBus to /nonexistent, so the lane can
  // never pass inside a hermetic check (probes: check-gh-probe*,
  // check-mockup-types-release-probe*). It is network-dependent rather than a
  // build/boot/browser or slow-case lane, and its direct-run green is recorded
  // in the report.
  if (name === "test:mockup-types-release") continue;
  const refs = (cmd.match(/(\.claude\/[^\s"';&|]+\.(?:ts|mjs|js|tsx))/g) ?? []).filter((r) => tracked.has(r));
  if (refs.some((r) => !pathOwned(r))) continue;
  lines.push(name);
}

writeFileSync(outLog, "");
const times: Record<string, number> = {};
const failures: string[] = [];
const emit = (text: string): void => {
  appendFileSync(outLog, text);
  process.stdout.write(text);
};
emit("chain lines: " + String(lines.length) + "\n");
for (const name of lines) {
  emit("=== CHAINSTART " + name + " ===\n");
  const t0 = Date.now();
  const result = Bun.spawnSync(["bun", "run", name], { cwd: worktree, stdout: "pipe", stderr: "pipe", env: process.env });
  const seconds = (Date.now() - t0) / 1000;
  times[name] = Math.round(seconds * 100) / 100;
  const out = result.stdout.toString() + result.stderr.toString();
  emit(out.endsWith("\n") ? out : out + "\n");
  emit("CHAINLINE " + name + " " + seconds.toFixed(2) + " exit=" + String(result.exitCode) + "\n");
  if (result.exitCode !== 0) failures.push(name);
}
emit("chain failures: " + (failures.length === 0 ? "none" : failures.join(", ")) + "\n");
writeFileSync(timesJson, JSON.stringify(times, null, 2) + "\n");
process.exit(failures.length === 0 ? 0 : 1);
