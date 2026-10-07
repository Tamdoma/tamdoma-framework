# Brief 1 — release-owned-scan: updater owned-set extraction

## 1. Goal

Extract the owned-set computation inside `planUpdate` into one exported pure function `ownedPaths`, and add the exported release loader `loadReleaseTrees` with named `ReleaseIdentityMissing` errors — without changing any observable `planUpdate`, `readMarker`, `readTree`, or `--check` behavior. Plan decisions D1, D2, D6 in `issues/open/consumer-repo-health/release-owned-scan/plan.md` (authoritative leaf folder; do not write there — report back instead).

## 2. Numbered acceptance criteria

1. `planUpdate` produces identical `operations`, `localEdits`, `refusals` ordering and content for every existing fixture scenario — proven by the leaf's existing `test:factory-update` suite run by A after your return (you run only the `test_changed` command in section 7).
2. `ownedPaths({ installed, head, incoming, excluded })` is exported, pure (no I/O, no git, no mutation of inputs), implements exactly `(installed ∪ incoming) ∩ (head ∪ incoming)` minus protected paths (marker `.claude/installed-release`, top-level `.spec`, top-level `issues`, `excluded` members) with `installed` nullable, and `planUpdate` calls it with its own `PlanInput` fields.
3. `loadReleaseTrees(root)` is exported and returns `{ installed: Tree; head: Tree; excluded: ReadonlySet<string> }` where `excluded` is a `Set` built from `SHARED_ROOT_PATHS`. It reads `<root>/.claude/installed-release`, runs `git ls-tree -r -z --full-tree <marker-sha>` and `git ls-tree -r -z --full-tree HEAD` with `cwd` = `root`. Submodules are allowed in the HEAD tree (`allowSubmodule: true`) and refused in the installed tree (`false`).
4. `loadReleaseTrees` throws `ReleaseIdentityMissing` (an exported `Error` subclass; `name === 'ReleaseIdentityMissing'`) on: marker file absent, marker unreadable, marker content not a 40-hex SHA, installed tree unreadable, HEAD unreadable. The message names the failing stage (e.g. marker path, the SHA). It never calls `process.exit`/`failBoth`.
5. `gitTry` gains an optional trailing `cwd` parameter defaulting to `process.cwd()`; every existing call site is unchanged.

## 3. Read-first list

- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` — the whole file; the owned-set block is inside `planUpdate` around `:267-281`; `readMarker` ~`:190`, `readTree` ~`:210`, `isProtected`/`reservedPaths`/`topSegment` above them.
- `.claude/skills/admin-factory-update/scripts/root-files.ts` — `SHARED_ROOT_PATHS` export at `:14`.
- `.claude/skills/admin-factory-update/test/fixture-harness.ts` — `ownedFiles` (`:222` area) is the test-side reference of the same rule; useful to confirm semantics, do not edit.
- `~/.pi/agent/skills/implement-issue/ponytail.md` — style contract.

## 4. Change list and needed interfaces

Owns: `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` only.

Changes:
1. Extract the owned-set block verbatim from `planUpdate` into `export const ownedPaths = (input: { installed: Tree | null; head: Tree; incoming: Tree; excluded: ReadonlySet<string> }): Set<string>` placed just above `planUpdate`. Keep `isProtected` private.
2. `planUpdate` body starts `const owned = ownedPaths({ installed: input.installed, head: input.head, incoming: input.incoming, excluded: input.excluded });` — all downstream code untouched.
3. `const gitTry = (args: readonly string[], cwd?: string): GitTryResult` — use `cwd ?? process.cwd()` inside `execFileSync`. No other change to gitTry.
4. Extract tree-record parsing (the `splitNul`/`meta` loop incl. the submodule guard) out of `readTree` into a private pure `parseTreeRecords(stdout: string, ref: string, allowSubmodule: boolean): Tree` that throws `Error` on a disallowed submodule entry (message wording: same text as today's `failBoth` line). `readTree` keeps `failBoth` on git failure and wraps the parse throw into `failBoth(e.message, 1)` so its exit text is identical.
5. New exports:
   ```ts
   export class ReleaseIdentityMissing extends Error {
     constructor(message: string) { super(message); this.name = "ReleaseIdentityMissing"; }
   }
   export const loadReleaseTrees = (root: string): { installed: Tree; head: Tree; excluded: ReadonlySet<string> } => { ... }
   ```
   Loader internals: `existsSync`/`readFileSync` on `path.join(root, MARKER_PATH)`; absent/unreadable/not-40-hex → `throw new ReleaseIdentityMissing(...)`. Then `gitTry(["ls-tree", "-r", "-z", "--full-tree", sha], root)`; `!res.ok` → `ReleaseIdentityMissing` naming the sha and `stderr.slice(0,200)`; parse via `parseTreeRecords`, any parse throw → wrap as `ReleaseIdentityMissing`. HEAD tree via `ls-tree HEAD` with `allowSubmodule: true`. Return `excluded: new Set<string>(SHARED_ROOT_PATHS)`.
6. `type Tree`, `TreeEntry`, `MarkerRead` exports stay as-is; `MARKER_PATH` may gain `export` if needed by the loader (same module — not needed).

Must land first: nothing. Shared test resources: none. Consumed by wave-2 (scan imports `ownedPaths`, `loadReleaseTrees`, `ReleaseIdentityMissing`, `Tree`).

## 5. Do-not, reasons and exceptions

- Do not change `readMarker`, `planUpdate` ordering/output, `runUpdateWithGenesis`, or any other function — criterion 3 of the brief requires byte-identical updater behavior; the whole `test:factory-update` suite is the proof. Exception: none.
- Do not let `loadReleaseTrees` call `readTree` (it `failBoth`s = `process.exit`, which kills the importing hook process — that is the bug class this loader exists to avoid). Exception: none.
- Do not add exports beyond `ReleaseIdentityMissing`, `ownedPaths`, `loadReleaseTrees` (plus existing exports). Exception: none.
- Do not edit `root-files.ts` or any test file. Exception: none.
- Do not write to the leaf folder (`issues/...`) — A owns artifacts. Exception: none.
- Return a mismatch with evidence instead of changing an interface or scope; the exception is a revised brief from A.

Restated: identical updater behavior, no `process.exit` reachable from the loader, minimal export surface, no files outside the one owned file, mismatch over scope creep.

## 6. Ordered steps

1. Read `run-factory-update.ts` fully (AC1-AC5).
2. Apply changes 1-5 from section 4 in one pass.
3. `bun install --frozen-lockfile --ignore-scripts` (worktree is fresh).
4. Run section-7 command; fix any failure you caused.
5. Commit with message `release-owned-scan U1: extract ownedPaths + loadReleaseTrees` (or similar naming the leaf), report the commit id.

Advisory size: 1 file, under ~12 turns.

## 7. Commands

```
cd <worktree> && export AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 && : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All five ACs met; section-7 command passes; single commit on detached HEAD contains only `run-factory-update.ts`. Fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
