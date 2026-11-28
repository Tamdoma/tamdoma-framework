# Opening territory map (slot B): update-consumer-path (#932)

Mapped inside `forks/signposts.md` (`## Taken`: 1a, 2b, 3a, 4a, 5a, self-contained `scripts/` hard limit) and `forks/seed-decision-932.md` (`## Taken`).

## 1. Material forks

### F1. Recovery route for marked `consumer-path` (`HEAD` present, `installed` absent, `incoming` present)
- **F1a (pick): Reclassify marked `consumer-path` as an exit-2 local edit (`operations` write + `localEdits`), cleared by `--overwrite` and recorded in the commit body; remove `"consumer-path"` from `Refusal["reason"]`.**
  - *What changes*: In `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (`planUpdate`, `Refusal`), a differing marked `consumer-path` joins `operations` (`write`) and `localEdits` instead of pushing a refusal; `runUpdateWithGenesis` stops at exit 2 with `SEED_LINE`, `--check` prints `write:` + `local-edit:`, and `--overwrite` replaces the file and lists it under `Overwrote local edits:` in the commit body. `consumer-path.fixtures.ts` shifts from exit-1 refusal to exit-2 stop + `--overwrite` adoption.
  - *What it could break or invite later*: Re-decides `update-ownership` Q36 (`file-ownership/design.md` `## Binding decisions, verbatim`), widening `--overwrite` from "consumer edits to previously shipped framework files" to "tracked consumer files whose path a new release claims". A reflexive `--overwrite` can overwrite a consumer-authored file at a newly claimed path (mitigated: the file is already committed in `HEAD`, so git history preserves it; Q3 stop-and-list still halts first without `--overwrite`; untracked/ignored files remain blocked at exit 1 by `refuseWorktreeClashes` `file-dir-clash`; uncommitted edits remain blocked at exit 1 by `dirty`; markerless `unmatched-overlap` stays locked at exit 1 per `#781`).
- **F1b: Keep Q36 exit-1 refusal (`--overwrite` barred) and add a manual clearing step to the `consumer-path` refusal line (`git rm` / rename + commit, then rerun).**
  - *What changes*: `planUpdate` and `consumer-path.fixtures.ts` keep exit 1 with and without `--overwrite`; `printRefusalsAndExit` prints the clearing instruction for `consumer-path`.
  - *What it could break or invite later*: Preserves the exact multi-step friction `#932` hit whenever a consumer fixes a bug locally in a new file before upstream ships it — manual `git rm`, extra cleanup commit, then a second stop at exit 2 for sibling modified framework files (`INTAKE.md` `## Observation`, `## Urgency`). Also risks incomplete shell advice when the consumer's local directory has extra sibling files.
- **F1c: Keep `--overwrite` barred (literal Q36) and add a separate flag (e.g. `--take-consumer-paths`) to clear `consumer-path`.**
  - *What changes*: Adds a flag in `parseArgs`, `runUpdateWithGenesis`, and `SKILL.md` (`## Command`, `## Flags`), named by the `consumer-path` refusal line.
  - *What it could break or invite later*: Violates signpost 1a (*remove the cause, add only what removal cannot prevent*) and the operator's ask for a simple solution; forces consumers with both edited framework files and a colliding new file (the `#932` case) to pass two flags, and invites a pattern of per-refusal override flags.
- **Pick: F1a.** It collapses the entire `#932` scenario (local edits + colliding new file) into one stop-and-list pass and one `--overwrite` commit, removes the dead end at its cause, keeps Q3 (no silent overwrite) and `#781` (markerless `unmatched-overlap`) intact, and collapses `planUpdate`'s marked write rule to one invariant: a write is a local edit iff `HEAD` differs from the installed baseline (absent when unshipped, equal when shipped).

### F2. Byte-identical marked `consumer-path` (`entriesEqual(h, n)` true, `installed` absent)
*(Only live if F1a is picked, or if F1b narrows Q36.)*
- **F2a (pick): Skip silently when `entriesEqual(h, n)` (equality check runs before the `i === undefined` case).**
  - *What changes*: In `run-factory-update.ts` (`planUpdate`), an incoming path whose `HEAD` mode and blob already match `incoming` produces no operation and no local edit. `consumer-path.fixtures.ts` case A2 changes from refusal to clean exit-0 update.
  - *What it could break or invite later*: Silently transfers ownership of that path to the framework, so a later release retiring it removes it without prior notice. However, `consumer-path.fixtures.ts` (case B) already accepts that exact outcome via the retired-path `shipped`-tuple rule, and both markerless `planUpdate` (`run-factory-update.ts`) and `planPackage` (`root-files.ts`, newly declared consumer keys with equal values) already skip equal content silently.
- **F2b: Still stop at exit 2 when `HEAD` is byte-identical to `incoming`.**
  - *What changes*: Adds the path to `localEdits` with no write op (or a no-op write), forcing `--overwrite` for explicit ownership acknowledgment.
  - *What it could break or invite later*: Forces `--overwrite` when `git diff` against the release is empty and logs the path under `Overwrote local edits:` in the commit body even though zero bytes changed.
- **Pick: F2a.** Matches markerless `planUpdate` and `root-files.ts` `planPackage`, avoids a misleading commit body entry when nothing was overwritten, and lets consumers who cherry-picked an upstream file verbatim update without noise.

### F3. Output stream contract for single-printed stops (replacing `failBoth` and top-level `catch`)
- **F3a (pick): Write all non-zero stops (exit 1, exit 2, and top-level `catch`) to `stderr` only; keep exit-0 output (`outLine`) on `stdout`.**
  - *What changes*: Replace `failBoth` in `run-factory-update.ts` with a `stderr`-only `fail` helper and change top-level `catch` to `stderr` only. Migrate exit-1/2 `.stdout` assertions to `.stderr` across `.claude/skills/admin-factory-update/test/*.fixtures.ts` (and `replay-consumer.ts` `runAdoption`, which reads `stop.stdout`).
  - *What it could break or invite later*: Clean POSIX contract matching sibling scripts in the same skill (`schema-producer-gate.ts` via `schema-gate.fixtures.ts`, `print-framework-block` via `root-meta.fixtures.ts`), keeps `--check` `stdout` uncontaminated on failure, and keeps existing `err=" + result.stderr` diagnostics working. Could break an unseen external wrapper outside this repo that captures only `stdout` on non-zero exit `[low confidence — external consumer repos not inspected]`.
- **F3b: Split non-zero output by exit code (exit 2 on `stdout`, exit 1 on `stderr`).**
  - *What changes*: Keeps exit-2 fixtures and `replay-consumer.ts` `runAdoption` on `stdout`; migrates only exit-1 fixtures to `stderr`.
  - *What it could break or invite later*: Two-stream split for non-zero exits invites confusion and future stream mismatches in tests and callers.
- **F3c: Keep all `failBoth` output on `stdout` only (drop `stderr`).**
  - *What changes*: One-line removal in `failBoth` and top-level `catch`; zero existing `.stdout` assertions change.
  - *What it could break or invite later*: Violates POSIX expectations and blanks out unexpected-failure diagnostics across ~40 fixture files (e.g. `lifecycle-edits.fixtures.ts`, `consumer-path.fixtures.ts`) and `replay-consumer.ts` (`runAdoption` `--overwrite` error path) that report `err=" + result.stderr`.
- **F3d (reject): Gate duplicate write on `!process.stdout.isTTY`.**
  - *What it breaks*: Agent shells (like the `#932` run) capture merged pipes without a TTY, so lines would still print twice where the bug was reported, and behavior would diverge between TTY and pipes.
- **Pick: F3a.** Removes `failBoth` at its root cause (signpost 1a), preserves `stderr` diagnostics across the suite, matches sibling scripts in the skill, and the test migration is purely mechanical and proven by `test:factory-update`.

## 2. Practitioner questions

1. **Stray sibling files in a consumer-created directory**: If a consumer created `.claude/skills/admin-mini-blueprint/SKILL.md` *and* a local helper file under that same folder, and the release only adds `SKILL.md`, file-level ownership (`ownedPaths`) replaces `SKILL.md` under `--overwrite` and leaves the extra sibling file untouched. Is leaving non-colliding siblings intact the intended behavior (consistent with Q36 file-level ownership), or should `SKILL.md` mention checking for leftover files in a replaced directory?
2. **Visibility of newly claimed paths vs edited framework files at exit 2**: Under F1a, `localEdits` mixes "edited an installed framework file" and "consumer-created path newly claimed by the release". Does an operator reviewing `--check` or exit-2 output need a distinct marker for newly claimed paths, or is one uniform list (`local-edit:` / exit-2 list / `Overwrote local edits:`) better for simplicity?
3. **Dirty worktree on a `consumer-path`**: Under F1a, `planUpdate` emits `{ kind: "write", path: p }`, so `refuseWorktreeClashes` (`run-factory-update.ts`) checks `worktree.dirty.has(p)` and refuses `dirty` (exit 1) before exit 2 or `--overwrite` can touch uncommitted work. Under F2a (byte-identical), no op is emitted so nothing writes over a dirty file either. Confirm `consumer-path.fixtures.ts` adds a dirty-worktree case.
4. **Tracked symlink or gitlink (`160000`) at a `consumer-path` in `HEAD`**: `readTree("HEAD", true)` admits submodules in `HEAD`. If a consumer tracked a symlink (`120000`) or submodule (`160000`) at a path `incoming` adds as a regular file, `entriesEqual` is false and F1a sends it to `git checkout --no-overlay <incoming>`. Symlink-to-file replacement works cleanly; gitlink-to-file replacement in `git checkout --no-overlay` has not been tested `[low confidence]`.
5. **External callers of `bun run framework:update` reading non-zero `stdout`**: Inside this repo, every runner caller either inherits stdio (`runReleaseRunner` in `run-factory-update.ts`, `admin-fetchmerge/scripts/run-root-artifact-merge.ts`) or is a test/replay harness (`fixture-harness.ts`, `replay-consumer.ts`). Whether any consumer CI or script outside this repo parses non-zero `stdout` is unknown `[low confidence]`.
6. **Two-release provenance (`consumer-path.fixtures.ts` case B)**: Under F1a + F2a, if `R0` lacks `P`, `R1` adds `P`, `R2` drops `P`, and the consumer tracks `P` identical to `R1`, updating `R0 -> R1` now succeeds cleanly (instead of refusing) and `R1 -> R2` retires `P`. If consumer's `P` differs from `R1`, `R0 -> R1` stops at exit 2 (overwritten on `--overwrite`), and skipping `R1` to `R2` still leaves differing `P` untouched as `unresolved-retired`. Verify case B is rewritten to prove the exact intended matrix.

## 3. Pitfalls over the work's lifetime and what removes each

- **Fixing `failBoth` while missing the top-level `catch` block**: `run-factory-update.ts` duplicates output in both `failBoth` and its module-level `try/catch`. *Removed by*: routing both to `stderr` only and adding a fixture asserting `stdout === ""` and single-occurrence `stderr` on exit 1 and exit 2.
- **Dropping `stderr` instead of `stdout` (F3c) and silently emptying failure diagnostics**: ~40 fixtures and `replay-consumer.ts` print `err=" + result.stderr` when an unexpected update fails. *Removed by*: F3a (`stderr`-only for non-zero exits).
- **Accidentally weakening markerless `unmatched-overlap` (`#781`) or untracked `file-dir-clash`**: Untracked/ignored files at a write path have no git commit backup (`refuseWorktreeClashes`), and `#781` was re-locked 2026-11-25 (`forks/n1-legacy-crossover.md`). *Removed by*: touching only the `installed !== null` branch of `planUpdate`, proved by keeping `markerless-consumer-authored.fixtures.ts` and `clashes.fixtures.ts` green at exit 1.
- **Breaking `runReleaseRunner` self-handoff**: `runReleaseRunner` (`run-factory-update.ts`) copies only `.claude/skills/admin-factory-update/scripts/` to a temp dir when an older consumer runs `framework:update`. Any import outside that folder breaks live consumer handoff. *Removed by*: keeping all changes inside `.claude/skills/admin-factory-update/scripts/` with node builtins only, proved by `history-read-alone.fixtures.ts` and `release-runner.fixtures.ts`.
- **Missing `replay-consumer.ts` or `framework-history/` fixtures in the stream migration**: `replay-consumer.ts` (`runAdoption` reads `stop.stdout`) is outside `test:factory-update`, and `framework-history/*.fixtures.ts` runs conditionally (`run-fixtures.ts`). *Removed by*: sweeping all files under `.claude/skills/admin-factory-update/test/` including `framework-history/` and `replay-consumer.ts`, then running `test:factory-update`, `test:factory-update-proofs`, and typecheck.
- **Stale `SKILL.md` / reachability test mismatch**: `.claude/skills/admin-factory-update/SKILL.md` (`## Stopped runs`, `## Flags`) documents exit-2 behavior and is checked by `.claude/hooks/tests/write-lane-reachability.test.ts`. *Removed by*: updating `SKILL.md` in the same leaf and running that test if `SKILL.md` changes.

## 4. Proposed split

**One standalone leaf** (`blocked-by: []`).
- *Owned surfaces*:
  - `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (`planUpdate`, `Refusal`, `failBoth` -> `fail`, top-level `catch`, `runUpdateWithGenesis`)
  - `.claude/skills/admin-factory-update/SKILL.md` (`## Stopped runs` / `## Command` wording if clarified for newly claimed paths)
  - `.claude/skills/admin-factory-update/test/consumer-path.fixtures.ts` (updated to cover the F1/F2/F3 behavior + dirty guard + single-stream assertion)
  - `.claude/skills/admin-factory-update/test/*.fixtures.ts` (including `framework-history/` if affected) and `.claude/skills/admin-factory-update/test/replay-consumer.ts` (mechanical `stdout` -> `stderr` migration under F3a)
- *Why not split*: Both fixes live in `run-factory-update.ts` and are proved by `consumer-path.fixtures.ts` and `test:factory-update`; splitting would edit the same script and fixtures twice with no independent value. Consumer cleanup in `Tamdoma/yale-pest-control` stays off route (signpost 5a).

## 5. External operations needing real observation before handoff

- **No external or live-consumer operations** (ruled out by signposts 4a, 5a, and hard limits).
- **Local repo baseline checks before locking the leaf brief**:
  1. `bun run test:factory-update && bun run test:factory-update-proofs` — verify the fixture baseline passes today (including `framework-history/` fixtures) and see whether any `framework-history/` test asserts on non-zero `stdout`.
  2. Audit `.claude/skills/admin-factory-update/test/` (`*.fixtures.ts`, `framework-history/*.fixtures.ts`, `replay-consumer.ts`) for every non-zero `.stdout` assertion so the F3a file list in the leaf brief is exact.
  3. *(Optional, only if the gitlink edge case in Practitioner Question 4 is put in scope)* A local temp-repo probe of `git checkout --no-overlay` against a tracked gitlink (`160000`) at a write path.
