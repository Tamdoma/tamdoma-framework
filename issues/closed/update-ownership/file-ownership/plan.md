# Plan: file-ownership

Direct synthesis. `debate: no` in state.yaml, so this plan comes from brief.md and design.md plus live code. No positions or rebuttals exist.

Scope is locked by design.md. This plan only fixes implementation choices the design leaves open.

## Read-first

Implementers read these before changing code:

- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (U, the rewrite target)
- `.claude/skills/admin-factory-update/test/fixture-harness.ts` (harness migration target)
- `.claude/skills/admin-factory-update/test/release-publisher.ts` (fixture release builder)
- `.claude/skills/admin-factory-update/test/run-fixtures.ts` (suite entry, globs `*.fixtures.ts`)
- `.claude/skills/admin-factory-update/test/replay-consumer.ts` (live path; design.md cites `test/replay-consumer.ts`, which does not exist)
- `.claude/skills/admin-factory-update/SKILL.md` (stop-output wording)
- `package.json` (scripts `test:factory-update`, `skills:typecheck`, `framework:update`)
- `.github/workflows/release-branch.yml` (producer transform, read-only, must not change)
- `docs/reference-index.md`, `.claude/skills/AREA.md`, `learnings/LESSONS.md` (already consulted)

Relevant lesson: 2026-09-22 predictable-tmpfile-symlink. Every temp file (pathspec list, commit body) uses `mkdtempSync` plus join, never `tmpdir()/fixed-<pid>.txt`. Current U commit-body temp violates this and goes away in the rewrite.

No credentials. Brief `Needs: None`; design names zero variables. No `.env` check applies.

## Needed interfaces

Exactly as design.md. `planUpdate` and `refuseWorktreeClashes` are pure and exported for fixtures.

```ts
type TreeEntry = { path: string; mode: string; blob: string };
type Tree = ReadonlyMap<string, TreeEntry>;
type Operation =
  | { kind: "write"; path: string }
  | { kind: "remove"; path: string };
type Refusal = { path: string; reason: "file-dir-clash" | "consumer-path" | "unmatched-overlap" | "dirty" | "reserved" };
type UpdatePlan = { operations: Operation[]; localEdits: string[]; refusals: Refusal[] };
type PlanInput = {
  head: Tree;
  incoming: Tree;
  installed: Tree | null;
  shipped: ReadonlySet<string> | null;
  excluded: ReadonlySet<string>;
};
type Worktree = {
  tracked: ReadonlySet<string>;
  untracked: ReadonlySet<string>;
  ignored: ReadonlySet<string>;
  dirty: ReadonlySet<string>;
  types: ReadonlyMap<string, "file" | "dir" | "symlink">;
};
const planUpdate = (input: PlanInput): UpdatePlan => { /* pure */ };
const refuseWorktreeClashes = (ops: readonly Operation[], worktree: Worktree): Refusal[] => { /* pure */ };
const readShippedTuples = (incoming: string, genesis: string, paths: ReadonlySet<string>): ReadonlySet<string> => { /* walk */ };
const readTree = (ref: string): Tree => { /* ls-tree -r -z --full-tree */ };
const readWorktree = (): Worktree => { /* ls-files + status, once */ };
```

`excluded` is always the empty set in this leaf. It is the seam root-files uses later.

## Decisions

- D1: Owned set is `(installed ∪ incoming) ∩ (HEAD ∪ incoming)` at file granularity, minus protected paths (top-level `.spec`, top-level `issues`, `.claude/installed-release`). A path in neither HEAD nor incoming never enters a git pathspec.
- D2: `readTree` runs `git ls-tree -r -z --full-tree <ref>` with an explicit `maxBuffer` above the measured 411,960 path bytes (use 64 MB). A `160000` submodule entry in a release tree refuses with exit 1. Forbidden-top check reads first segments of the recursive incoming listing.
- D3: Per-path table from design.md, tested in order, `consumer-path` before any equality test. Exit precedence: refusals exit 1 first, then local edits exit 2. `--overwrite` clears local edits only, never refusals.
- D4: Markerless rules produce no `remove`. HEAD entry equal to incoming means nothing; HEAD absent means write after clash check; HEAD tuple in `shipped` means write; else refusal `unmatched-overlap`. Markerless with zero operations still writes the marker and commits, so adoption converges.
- D5: Provenance is `readShippedTuples(incoming, genesis, paths)`. Production passes constant `RELEASE_GENESIS = "b8026b2b444f4c860851be637ad91b706f0a4ac7"` (verified: first published release, parent is main `11f7bf66a1430b6d3857c19c3a834f228a81f1c0`). No env var or flag changes it. Shallow clones deepen once via `git fetch --unshallow tamdomasource`, then walk first parents to the genesis inclusive, reading one `ls-tree -r -z <commit>` at a time and keeping only tuples for incoming paths present in HEAD. Missing objects, unreachable genesis, or root-without-genesis stop with exit 1 naming commit and cause.
- D6: Fixtures reach provenance through test-only entry `test/run-with-genesis.ts`, which runs the same exported runner with the fixture chain genesis. `bun run framework:update` cannot reach it.
- D7: Worktree facts gathered once: `git ls-files -z` plus `git status --porcelain=v1 -z --ignored --untracked-files=all -- . ':(exclude).spec' ':(exclude)issues'`. Clash rules: operation path with a tracked, untracked, or ignored entry under `P/`; operation path whose ancestor is a tracked, untracked, or ignored file or symlink; untracked or ignored file exactly at a `write` path with HEAD absent. Entries the same plan removes do not count. Dirty check scopes to operation paths. Reserved check covers `.claude/installed-release` in incoming or installed tree, and top-level `.spec` or `issues` in either.
- D8: Every release-derived path list runs under `git --literal-pathspecs` and travels by file: NUL-joined operation paths in a `mkdtemp` file, one `git --literal-pathspecs checkout --no-overlay <incoming> --pathspec-from-file=<f> --pathspec-file-nul`. Whole-tree reads (`diff`, `status`, `ls-files`) run without `--literal-pathspecs` with fixed excludes `-- . ':(exclude).spec' ':(exclude)issues'`, filtered in process. No argv pathspec is ever built from the owned list.
- D9: Recovery text is one fixed command: `git diff --cached --name-only -z | git --literal-pathspecs restore --source=HEAD --staged --worktree --pathspec-from-file=- --pathspec-file-nul`. Valid because the index is empty on entry.
- D10: Marker written after checkout and install succeed, staged with `git add -- .claude/installed-release`, committed in the update commit. Prior marker state (bytes or absent) is captured first; on staging or commit failure the updater restores that state in worktree and index, leaves other staged changes for the recovery command, and exits 1 with git output. A failed adoption leaves no marker.
- D11: `--check` prints operations then local edits, sorted by path within each section, exits 0, writes nothing beyond the fetch: `write: <path>`, `remove: <path>`, `local-edit: <path>`. Refusals print as `refusal: <path> <reason>` and exit 1 in `--check` exactly as in a real run. Exit 2 keeps the existing U seed line so SKILL.md wording stands unless the list format itself changes.
- D12: Harness replaces `unionTops`/`ownedTops` with `ownedFiles(dir, installed, incoming): string[]` using the D1 formula. `assertOutsideOwnedUnchanged` and `assertOwnedMatchesRelease` switch from `topOf` to exact paths. `replay-consumer.ts` migrates its two `ownedTops` uses to `ownedFiles` the same way. Deletions per design.md: `MARKER_EXCLUDE`, `checkCollisions`, `computeOwned` top-level listings, every argv pathspec from the owned list, `owned.join(" ")` strings.
- D13: Kept as-is: `ensureRemote` canonical-URL guard, `handleUnfinishedOp`, empty-index entry check, `needsInstall`/`runInstall` (recovery text per D9), already-at short-circuit, `MAX_ARG_STRLEN`-safe `-F` commit body via `mkdtemp` file.

## Acceptance criteria

From brief.md, condensed. Every item is a fixture under `.claude/skills/admin-factory-update/test/` run by `bun run test:factory-update` unless it names another check.

- C1: Five consumer files inside owned directories (`.claude/skills/mine/SKILL.md`, `.claude/workspaces/mine/x.md`, `.github/workflows/deploy.yml`, `integrations/letters/x.md`, `shared/mine.ts`) survive a release changing framework files in each directory: byte-identical, absent from local-edit list and `--check` output.
- C2: Retired file with HEAD equal to installed is removed, consumer sibling survives. Consumer-changed retired file stops exit 2 and `--overwrite` removes it and lists it in the commit body. Consumer-deleted retired file is neither operation nor local edit.
- C3: Both clash directions (consumer file where incoming ships a dir; consumer dir where incoming ships a file), each as tracked, untracked, and ignored: exit 1, tree, index, and marker unchanged.
- C4: With marker, release adding a path the consumer tracks that installed lacked refuses exit 1 with and without `--overwrite`, equal or different. Two-release fixture: identical consumer entry neither adopted by first update nor removed by second release dropping the path.
- C5: Incoming ships `fw[1].txt` and `a*.md`; consumer `fw1.txt` and `ab.md` byte-identical after update.
- C6: Committed and dirty files under `.spec/` and `issues/` unchanged, unnamed in `--check`, dirty state there does not block.
- C7: Incoming tree containing `.claude/installed-release` refuses exit 1 before any write. Installed tree containing the marker, top-level `.spec`, or top-level `issues` refuses exit 1.
- C8: 5,000-file release with NUL path list over 450,000 bytes installs, updates, and reports local edits without E2BIG.
- C9: Markerless adoption, one fixture each, no marker in consumer: copied-files adoption (exit 0, marker written); same blob at two paths; version from first-parent release commit only; main-history-only version refused exit 1; shallow clone deepened, unreachable genesis stops exit 1 naming missing history with no writes; CRLF-committed file refused exit 1 while LF blob checked out as CRLF is recognised; changed exec bit refused exit 1; consumer-authored file at incoming path refused exit 1 even with `--overwrite`; forced post-checkout `bun install` failure writes no marker and the printed recovery command restores the tree; pre-adoption-only file untouched by adoption and next update; adopted-snapshot file dropped by next release removed by that update.
- C10: Marker written and staged in the update commit only after checkout and install succeed. Failing runs leave prior marker bytes and index unchanged; failed adoptions leave no marker. Forced `bun install`, marker staging, and rejecting `pre-commit` hook failures, each with and without a prior marker.
- C11: Production reports fixed `RELEASE_GENESIS`; no env var changes it. Fixture chains use the test-only entry.
- C12: Printed recovery command after forced failure on a release shipping `fw[1].txt` restores that path and leaves dirty consumer `fw1.txt` worktree bytes unchanged.
- C13: `--check` prints planned writes, removals, and local edits with paths, exits 0, writes nothing beyond the fetch. Refusals exit 1 as in a real run.
- C14: Existing fixtures (`check-mode`, `collisions`, `install`, `lifecycle-*`, `refusals`, `transition-*`, `untouched`) pass after migrating `ownedTops`/`unionTops` to `ownedFiles`.
- C15: `rg` finds no `MARKER_EXCLUDE`, `ownedTops`, `unionTops`, `owned.join(" ")`, or `FACTORY_UPDATE_RELEASE_GENESIS` in `.claude/skills/admin-factory-update/`; `run-factory-update.ts` has no `ls-tree --name-only` call without `-r`.
- C16: `bun run test:factory-update`, `bun run skills:typecheck`, `bun run hooks:typecheck`, `bun run hooks:verify` pass.

## File and criterion checklist

Ordered. Each step is verified before the next begins.

1. `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`: full rewrite per D1-D11, D13; deletions per D12. Covers C1-C8, C10-C13, C15 (source half).
2. `.claude/skills/admin-factory-update/test/run-with-genesis.ts` (new): test-only runner entry per D6. Covers C9, C11.
3. `.claude/skills/admin-factory-update/test/fixture-harness.ts`: add `ownedFiles`, migrate the two asserts to exact paths, delete `ownedTops`/`unionTops`. Covers C14, C15 (harness half).
4. `.claude/skills/admin-factory-update/test/replay-consumer.ts`: migrate `ownedTops` uses to `ownedFiles`. Covers C14, C15 (replay half), keeps `skills:typecheck` green.
5. New fixtures, one file per group, each asserting exit code, tree state, and output: `ownership-files.fixtures.ts` (C1), `retirement.fixtures.ts` (C2), `clashes.fixtures.ts` (C3), `consumer-path.fixtures.ts` (C4), `literal-paths.fixtures.ts` (C5), `protected-paths.fixtures.ts` (C6), `reserved-marker.fixtures.ts` (C7), `scale.fixtures.ts` (C8), `markerless-*.fixtures.ts` one per C9 case, `marker-atomicity.fixtures.ts` (C10), `genesis.fixtures.ts` (C11), `recovery.fixtures.ts` (C12), `check-output.fixtures.ts` (C13).
6. Existing fixtures (`check-mode`, `collisions`, `install`, `lifecycle-*`, `refusals`, `transition-*`, `untouched`): migrate to `ownedFiles`. Covers C14.
7. `.claude/skills/admin-factory-update/SKILL.md` line 32: update only if the stop output wording changes; the seed line is kept per D11, so expect no change.

Docs affected:

- `.claude/skills/admin-factory-update/SKILL.md`: agent doc; one-line wording change only if stop output changes (expected: unchanged).
- No human-facing doc is affected.

## Verification

Run from the worktree root, in order:

1. `bun .claude/skills/admin-factory-update/test/<each-new-file>.fixtures.ts` per new fixture.
2. `bun run test:factory-update` (C1-C14).
3. `rg -n "MARKER_EXCLUDE|ownedTops|unionTops|owned\.join\(\" \"\)|FACTORY_UPDATE_RELEASE_GENESIS" .claude/skills/admin-factory-update/` returns no match; `rg -n "ls-tree" .claude/skills/admin-factory-update/scripts/run-factory-update.ts` shows `-r` on every `--name-only` call (C15).
4. `bun run skills:typecheck`, `bun run hooks:typecheck`, `bun run hooks:verify` (C16).

Concrete scenario for review: consumer tracks `.github/workflows/deploy.yml` plus dirty `issues/plan.md`; incoming release changes `.github/workflows/build.yml` and retires `shared/old.ts`. Expected: update exits 0, `deploy.yml` and `issues/plan.md` byte-identical, `build.yml` replaced, `old.ts` removed, `--check` on the same pair lists `write: .github/workflows/build.yml` and `remove: shared/old.ts` and names neither consumer file.

## Open limitation

- L1: A markerless adoption retires nothing. A file the adopted snapshot lacks stays untouched even if an older published release shipped it, and a file shipped only before the adopted snapshot stays outside every later installed/incoming union forever. Later marker-backed runs retire only files present in the adopted snapshot. This is the design tradeoff for operator-free adoption.

## Dependencies

None. `blocked-by: []`.

## Implementation notes

Dated 2026-09-26. Implementation-only constraints found before coding. No locked decision changes.

- N1 (refines D6): the new `test/run-with-genesis.ts` is added to the `skills:typecheck` file list in `package.json`, so the test-only entry is typechecked like the runner it imports.
- N2 (refines D13): `parseArgs` keeps silently ignoring `--confirm-unbumped`, `--confirm-minor`, `--major-decisions`, `--origin`, and `--resume-paused-merge`. The retired-skill forward (`admin-fetchmerge/scripts/run-root-artifact-merge.ts`) passes arbitrary args through, so dropping tolerance would newly fail old callers with `Unknown option`.
- N3 (refines D4 for C14): `lifecycle-first-adoption` diverged case now completes with exit 0 on the first run. The consumer `docs/keep.md` blob was shipped in the old release, so the shipped-tuple rule adopts the upstream change instead of stopping. The exit-2, seed-line, and `--overwrite` expectations are replaced; the no-retirement-on-adoption assertion stays.
- N4 (refines D11 for C14): `check-mode` clean-check assertion drops the diff-stat wording (`changed`) and asserts D11 prefixes (`write:`, `local-edit:`). `collisions` needs no message change: its exit-1 plus tree-unchanged assertions already match `file-dir-clash` in all four refusal cases.
- N5 (refines D7 for C14): `refusals` dirty-marker case still exits 1 because the zeroed marker SHA fails the installed `ls-tree`, not via dirty scope. No fixture change needed.
- N6 (shared worker interfaces, fixed by B): the runner exports `runUpdateWithGenesis(genesis: string): void`, called by production `main` with `RELEASE_GENESIS`. The test entry usage is `run-with-genesis.ts --genesis <sha> [--check] [--overwrite] [<ref>]`. The harness exports `runRunnerWithGenesis(cwd, args, genesis, opts?): RunResult`. Markerless fixtures pass `pair.oldReleaseSha` as genesis.

## Repair notes (check.fix round 1, 2026-09-26)

- N7 (refines step 7; review A-F1 and B-F1): the SKILL.md `--check` bullet must describe the D11 operation lines, not the removed diff stat. Step 7 gated the SKILL edit on stop-output wording only and missed this line.
- N8 (refines D12; review A-N1): `assertOwnedMatchesRelease` compares via full-tree diff filtered in process against the owned set, with no owned path on argv, so glob-magic owned paths cannot mismatch. The marker exclusion stays exact.
