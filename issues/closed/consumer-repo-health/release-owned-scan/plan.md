# Plan: release-owned-scan

Designed from framework HEAD `09f8b8047` (worktree base). Debate is off (`debate: "no"`, operator handoff O4a); this plan synthesizes the brief and locked design directly.

## Decisions

- **D1 — One owned-set rule, moved verbatim.** Extract the owned-set computation inside `planUpdate` (`run-factory-update.ts` current `:267-281`) into an exported pure `ownedPaths({ installed, head, incoming, excluded }): Set<string>` implementing `(installed ∪ incoming) ∩ (head ∪ incoming)` minus protected paths, `installed` nullable per `PlanInput`. `planUpdate` calls it with its own `PlanInput` fields and reads no disk. `isProtected` stays private inside it; `protected` means marker path, top-level `.spec`, top-level `issues`, and `excluded` members.
- **D2 — Release loader with named error.** Exported `loadReleaseTrees(root): { installed: Tree; head: Tree; excluded: ReadonlySet<string> }` in `run-factory-update.ts`. It reads `.claude/installed-release`, resolves installed and `HEAD` trees via `git ls-tree -r -z` run at `root`, and returns `excluded = SHARED_ROOT_PATHS` as a Set. Any absent, unreadable, or non-40-hex marker, and any failure to read the installed or HEAD tree, throws `ReleaseIdentityMissing` (an exported `Error` subclass whose message names the failing stage). The updater's own `readMarker`/`readTree` error paths and exit behavior stay unchanged; the loader uses a throwing helper, never `failBoth`.
- **D3 — Consumer mode partitions, never re-scans.** `scanDefaultBrowserPolicy(root, { identity })` gains required `identity: 'source' | 'consumer'`. The file collection, per-file scanning, allowlist, negation-context, and MCP registry rules are unchanged. Consumer mode calls `loadReleaseTrees(root)` then `ownedPaths({ installed, head, incoming: empty, excluded })`; every violation (all kinds, file and MCP) on an owned path stays in `violations`, and every violation on a non-owned path moves to `migrationFindings` (each carries filePath, lineNumber, lineContent, expectedReplacement). Source mode keeps today's single `violations` list and an empty `migrationFindings`. The scan never infers identity; consumers cannot get an empty pass because identity is explicit.
- **D4 — Selftest caller picks identity once.** An exported `detectScanIdentity(root): 'source' | 'consumer'` in `default-browser-policy.ts` returns `'consumer'` when `.claude/installed-release` exists or `git remote get-url tamdomasource` succeeds at `root` (a consumer that ran `framework:update` carries this remote even if its marker was lost), else `'source'`. The live-repo selftest calls it and passes the result explicitly; no caller infers source from a missing marker alone.
- **D5 — No edits to `browser-policy.ts`.** Findings reuse `DefaultBrowserPolicyViolation` shape (path + `expectedReplacement` already names the connector replacement); `violationKind` is not carried into the scan result. If a worker finds a concrete need for kind, it records the reason in the leaf report rather than editing silently; the default is no change.
- **D6 — Updater behavior is byte-identical.** `planUpdate`'s operations, localEdits, refusals, ordering, and the `--check` surface are unchanged; the refactor is import-cycle-free (no new module). Proof is the full existing `test:factory-update` fixture suite.

## Read-first paths

- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` — `planUpdate` (`:267`), owned-set block (`:267-281`), `readMarker` (`:190` area), `readTree` (`:210` area), `isProtected`/`reservedPaths`/`topSegment`, `PlanInput` (`:31`).
- `.claude/skills/admin-factory-update/scripts/root-files.ts` — `SHARED_ROOT_PATHS` (`:14`): CLAUDE.md, .gitignore, .mcp.json, README.md, package.json, bun.lock.
- `.claude/hooks/infrastructure/default-browser-policy.ts` — `scanDefaultBrowserPolicy` (`:382`+), allowlist/prefixes, `scanTextFile`, `scanInstructionTextFile`, `scanMcpTools`, result types.
- `.claude/hooks/infrastructure/browser-policy.ts` — `classifyStaticBrowserText` (`:651`) emits `relay-browser-path` on `RELAY_PATH_PATTERN` (`.claude/services/browser-automation`, `:102`); `BrowserPolicyViolationKind` union (`:9-17`). Reference only; no edit (D5).
- `.claude/hooks/infrastructure/paths.ts` — `repoRoot`, `normalizePath`.
- `.claude/hooks/tests/default-browser-policy.test.ts` — all current call sites of the scan; `withScannerFixture` tmpdir pattern; `fs.mkdtempSync` + `os.tmpdir()` precedent.
- `.claude/skills/admin-factory-update/test/fixture-harness.ts` — git-scratch conventions (`gitTry`, `configRepo`-style init), `ownedFiles` reference implementation of the same rule (test-side, unchanged).
- `.claude/docs/browser-default.md` — Verifier Overview (`:93-101`) describes scanned surfaces; needs one line on consumer-owned scope/migration findings.
- `learnings/LESSONS.md` — applicable lessons baked in: `bun test` file args need `./` prefix (2026-09-13); git fixtures live in `os.tmpdir()`, never inside the worktree (2026-09-30 git-fixture-temp-parent, 2026-09-12 checkpoint-gate-worktree-destruction); leaf artifacts go to the registered checkout's `issues/` tree, never the worktree (2026-09-13); `bun install` before typecheck/selftest on a fresh worktree (2026-09-30/10-05); run `bun test` scoped files carefully or rely on `--isolate` selftest (2026-09-26 shared-process ordering — `--isolate` is the authoritative signal and is what `hooks:selftest` runs).

## Interfaces

```text
// run-factory-update.ts (new exports; all existing exports unchanged)
class ReleaseIdentityMissing extends Error                        // name: "ReleaseIdentityMissing"
ownedPaths(input: { installed: Tree | null; head: Tree; incoming: Tree; excluded: ReadonlySet<string> }): Set<string>
loadReleaseTrees(root: string): { installed: Tree; head: Tree; excluded: ReadonlySet<string> }
//   throws ReleaseIdentityMissing on absent/unreadable/malformed marker or
//   unreadable installed/HEAD tree; never calls process.exit.

// default-browser-policy.ts
type ScanIdentity = 'source' | 'consumer'
interface DefaultBrowserPolicyScanOptions {
  identity: ScanIdentity;                    // required
  forceScanPaths?: readonly string[];        // unchanged
}
interface DefaultBrowserPolicyScanResult {
  violations: DefaultBrowserPolicyViolation[];
  migrationFindings: DefaultBrowserPolicyViolation[];  // new
  filesScanned: number;
  summary: string;
}
detectScanIdentity(root: string): ScanIdentity
```

Call-site rule: `planUpdate` calls `ownedPaths` with `PlanInput`'s `installed`, `head`, `incoming`, `excluded`; the scan calls it with `incoming` as an empty `Tree`. Cross-tree import precedent exists (`infrastructure/paths.ts` imports `skills/_shared/libraries/repo-paths`); `run-factory-update.ts` is already in `skills:typecheck`'s file list, so a static `import` from `default-browser-policy.ts` typechecks under `hooks:typecheck` once `node_modules` is installed.

## Waves

### Wave 1

**U1 — updater extraction.** Owns `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` only. Move the owned-set block verbatim into `ownedPaths`; `planUpdate` calls it. Add `ReleaseIdentityMissing`, `loadReleaseTrees`, and a cwd-parameterized tree read (`gitTry` gains an optional `cwd` defaulting to `process.cwd()`); `readMarker`/`readTree`/`planUpdate` observable behavior unchanged. No tests added here; the existing `test:factory-update` suite is the proof.
- Shared test resources: none (fixture suite runs at verification, not inside the unit).
- Depends on: nothing.

### Wave 2

**U2 — scan scope, migration findings, identity detection.** Owns `.claude/hooks/infrastructure/default-browser-policy.ts` only. Adds `identity` option, `migrationFindings` on the result, `detectScanIdentity`, and the consumer-mode partition after the unchanged collection/scanning pass; MCP violations partition by the same owned-set rule (`/.mcp.json` is shared-root so always non-owned on consumers → migration finding; `.claude/mcp-tools.json` partitions by ownership). `loadReleaseTrees` is only invoked in consumer mode; `ReleaseIdentityMissing` propagates to the caller. Imports `ownedPaths`, `loadReleaseTrees`, `ReleaseIdentityMissing`, `Tree` from the updater script, plus `execFileSync` (or existing `fs`/`path` pattern) for the remote probe in `detectScanIdentity`.
- Shared test resources: none.
- Depends on: U1 (consumes `ownedPaths`/`loadReleaseTrees` exports).

### Wave 3

**U3 — selftest updates and consumer fixtures.** Owns `.claude/hooks/tests/default-browser-policy.test.ts` and new files under `.claude/hooks/tests/fixtures/` only if static fixture content is needed (git-backed consumer fixtures are built in `os.tmpdir()` at runtime and never committed). Updates every `scanDefaultBrowserPolicy` call site to pass `{ identity: 'source' }` for snapshot/fixture scans; the live-repo tests call `detectScanIdentity(process.cwd())` and pass the result. New tests:
- consumer fixture: tmpdir git repo, a commit acting as installed release, marker file, a committed consumer file with a relay path (unchanged-since-installed and consumer-changed variants), and one release-shipped file carrying a relay path → expect `violations` naming only the shipped file, `migrationFindings` naming both consumer paths with connector replacement, exit-safe result.
- consumer fixture without marker (and with unreadable/garbage marker) → `scanDefaultBrowserPolicy(root, { identity: 'consumer' })` throws `ReleaseIdentityMissing`.
- `detectScanIdentity` on a marker-bearing tmpdir → `'consumer'`; on a bare tmpdir git repo without remote/marker → `'source'`.
- Doc line: `.claude/docs/browser-default.md` gains one sentence in Verifier Overview stating consumer checkouts scope the blocking verdict to release-owned files and report the rest as migration findings. No other agent or human doc is affected.
- Shared test resources: none beyond `os.tmpdir()`.
- Depends on: U1+U2 (asserts the new result shape and identity detection).

## Verification (done-criterion → proof)

| # | Criterion | Proof command | Failure caught | Size | Rerun trigger |
|---|-----------|---------------|----------------|------|----------------|
| 1 | Consumer fixture: unchanged and changed markerless relay docs are migration findings; release-owned relay file blocks | `bun run hooks:selftest` (new U3 tests inside `default-browser-policy.test.ts`) | Wrong partition, missing path/replacement in findings, missing violation | minutes | Any edit to `default-browser-policy.ts`, the updater exports, or the test file |
| 2 | Missing/unreadable release identity → named error | same selftest run, `ReleaseIdentityMissing` cases | Silent empty pass or generic throw | seconds | Same as 1 |
| 3 | Updater plans unchanged: marker-bearing retirement removes, incoming adoption adopted, installed-path-absent-from-HEAD not owned | `bun run test:factory-update` (existing `retirement.fixtures.ts`, `markerless-*`, `untouched.fixtures.ts`, `ownership-files.fixtures.ts`) | Owned-set extraction drift, removed adoption/retirement ops | minutes (the updater suite is the leaf's slow run; it runs to completion without a restart boundary — `run-fixtures.ts` sequences `*.fixtures.ts` and propagates failures) | Any edit to `run-factory-update.ts` or `root-files.ts` |
| 4 | Framework source scans whole tree, `hooks:selftest` exits 0 | `bun run hooks:selftest` on this worktree after `bun install`; live-repo tests pass `{identity: 'source'}` via `detectScanIdentity` | Full-tree scan regression, identity misdetect (worktree has no marker and no `tamdomasource` remote → 'source') | minutes | Any edit to scan or test file |
| 5 | Same exported `ownedPaths` feeds selftest and `planUpdate`; `planUpdate` reads no consumer root; no second ownership computation in `.claude/hooks/` | `grep -n "ls-tree\|ls-files" .claude/hooks/infrastructure/default-browser-policy.ts` → no matches (all git reads live in `loadReleaseTrees`); `bun run hooks:typecheck` | Parallel ownership logic, disk reads inside `planUpdate` | seconds | Any edit to either file |

Supporting checks (run once at the end): `bun run hooks:parity`, `bun run contracts:verify` (the configured `checks.test` pair), `bun run skills:typecheck`. Worktree needs `bun install` before typecheck or selftest (lesson: missing deps poison baselines). `merge_checks` (`bun run framework:verify`) runs at merge only — the brief names no whole-suite criterion.

## Notes

- Brief vs design conflict: none found; brief criterion 1's "unchanged/changed legacy markerless doc" cases are both non-owned paths (absent from the installed tree), so both demote uniformly.
- Open limitation preserved: a consumer checkout with no marker and no `tamdomasource` remote is indistinguishable from a source tree and scans as `source` (fail-closed full scan); criterion 2's named error is guaranteed once the marker or remote exists. Delivered live to Doctor Lanna through the normal update path, per the handoff's "no consumer-side run".
- Doc checklist: `.claude/docs/browser-default.md` — one line (U3). No agent files, SKILL.md, or other docs affected.
