# Implementation report: retired-file-removal

Serial-solo run (one unit in plan.md); no workers, no sub-briefs.

Base: `e5c0d452d` — Head: `73109e718` (tests `e81701704`, product `9a0a161be`, trailer-only `73109e718` for per-file Test-Change citations). No rebase moved the branch; `origin/main` already held the base at refresh. `akrogon verify` ran on `9a0a161be`; `73109e718` changes no content.

## Changes

- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` — `UpdatePlan` gains `unresolvedRetired`; `planUpdate` computes retired candidates (`head` minus `owned` minus `isProtected`) and emits a `remove` op on an exact shipped tuple else an `unresolved-retired` entry; `runUpdateWithGenesis` computes candidates once and calls `readShippedTuples` once with candidates ∪ markerless-differing paths (`shippedTexts` still markerless-only); `--check` prints `unresolved-retired:` lines after `local-edit:` and before `shared:`.
- `.claude/skills/admin-factory-update/SKILL.md` — `--check` bullet names `unresolved-retired:` lines.
- `.claude/skills/admin-factory-update/test/markerless-pre-adoption-untouched.fixtures.ts` — flipped per design for #255 (committed red, `Test-Change` trailer): adoption removes `shared/legacy.md`, keeps consumer `shared/mine.md` and `issues/consumer-note.md`; R2 update keeps both outcomes; R2 run uses the genesis entry (leftover candidates force the walk).
- New `test/retired-leftover.fixtures.ts` (criteria 1,2,5) and `test/retired-unresolved.fixtures.ts` (criteria 3,4,5,7).
- Runner migration per plan D8 — stamped runs whose consumers track files outside incoming now walk to genesis, so those consumers' `runRunner` calls became `runRunnerWithGenesis(dir, args, pair.oldReleaseSha)`: `retirement` (case A only), `ownership-files`, `literal-paths`, `install` (3 calls), `root-lock` (7 calls), `root-package-keep` (3 calls), `root-package-fields` (1 call), `consumer-path` (r2 run), `markerless-adopted-then-retired` (r2 run), `clashes` (`expectClash`), `root-check` (case C).
- Expectation corrections under `Test-Change`, cited in the product commit trailer: `consumer-path` case B (verbatim shipped `custom/p.md` is retired by the R2 update — design accepted cost), `ownership-files` `--check` (requires `unresolved-retired:` lines for consumer files), `root-check` case C (`unresolved-retired: .npmrc` in the exact-output `want`), `transition-five` (names `run-delta-scan.ts`'s retired removal as the allowed outside-owned change).

## Proofs (all on head 9a0a161be)

| Criterion | Command | Result |
|---|---|---|
| 1,5 | `bun test/markerless-pre-adoption-untouched.fixtures.ts` + `retired-leftover.fixtures.ts` | `check pre-adoption-flip-final: 0` (…1847324.log), `check retired-leftover-final: 0` (…1846435.log) |
| 2 | `bun test/retired-leftover.fixtures.ts` | same log: same-release update removed the leftover (delta 1), second run `nothing to do` (delta still 1) |
| 3,4,5,7 | `bun test/retired-unresolved.fixtures.ts` | `check retired-unresolved-final: 0` (…1846649.log): `unresolved-retired:` preview lines, dirty matched refusal exit 1, dirty/clean unmatched kept, `--overwrite` keeps them |
| 6 | `bun test/retirement.fixtures.ts` | `retired-removed-ok`, `retired-overwritten-ok`, `retired-deleted-ok` inside the suite run |
| suite | `akrogon run-check --name factory-update-final -- bun run test:factory-update` | `check factory-update-final: 0` (…1850287.log): all 49 fixture files passed |
| cheap gate | `akrogon verify` | `verify cheap: 0` (check-cheap-…1819211.log); `verify leaf 9a0a161be: green` |

Red-first evidence for the new tests is in `plan.md` (retired-leftover-red, retired-unresolved-red, pre-adoption-flip-red, all exit 1 on the pre-fix code).

Wall time (minutes-sized): the 49-fixture suite ran in ~40s; `akrogon verify` cheap in ~7min.

D9 walk cost measured: same fixture consumer (`marker:` R1, one shipped-then-dropped file, one consumer file), stamped update to R1. Base runner 30ms vs head runner 43ms (~13ms for the 2-release candidate walk). The walk runs only when the candidate ∪ differing set is nonempty.

## Notes for review

- `run-factory-update.ts` `readShippedTuples` signature and genesis constant unchanged; `planUpdate` is the only consumer of `unresolvedRetired`.
- Serial-solo: no worker worktrees, no shared test resources.
- Standing limitation carried from design: files dropped before the real release genesis are unreachable (`stray-rule-loading` chart).
- No `.env` values, grants, or outside calls were needed; `akrogon status` showed no `Missing:` entries.

## check.fix 2026-10-17

B's review found F1: never-shipped consumer paths were classified `unresolved-retired:` in the preview (realistic source: `--check` on a consumer tracking app files; violates the published-path candidate rule in brief What and design 1.1).

B repaired the product in `119e9dc44` (published-path membership gates classification) and added the regression test in `82c2a7e2` (`retired-consumer-preview.fixtures.ts`, red-then-green). B's verify on that head was green. The check.fix refresh rebased the branch onto current `origin/main` (`84e675a64`, prior base `e5c0d452d`, prior reviewed head `73109e718`); repair commits replayed as `4810fa0b4` (test) + `9cccc683e` (product). Handed-off base `84e675a64`.

A repaired the three handed-to-A test expectations in `035ab33d6` (Test-Change trailers per file): `retired-unresolved` (drop ONLY assertion, add rejection), `ownership-files` (reject unresolved lines for consumer-only paths), `root-check` case C (remove `unresolved-retired: .npmrc` from `want`).

Proofs after repair, on head `035ab33d6`:

- `check factory-update-fix: 0` (...2064231.log): all 50 fixture files passed, including B's new `retired-consumer-preview.fixtures.ts`.
- `akrogon verify`: `verify cheap: 0` (check-cheap-...2086690.log), `verify leaf 035ab33d6: green`.
- Each Handed-to-A item verified: `retired-unresolved` exits clean through its dirty/overwrite case (`dirty-refusal-and-overwrite-ok`), `ownership-check-ok` and `check-exit2-lock-rebuilt-ok` printed by their fixtures.

## check.fix 2026-10-17 (red merge ending)

Rejected merge run: `akrogon verify --attempt ed207666` on applied top `6b9f410fa`, base `b800b5792`. Recorded command: `akrogon run-check --name 'verify' -- sh -c '... bun run framework:verify ...'` — `verify verify: 1` (...2246844.log).

Reproducing command: `bun run test:factory-update` (the failing runner inside `framework:verify`). Red on rejected head `6b9f410fa`: `transition-five.fixtures.ts:137` and `transition-single.fixtures.ts:143` fail `assertOutsideOwnedUnchanged` with `removed:.github/workflows/release-branch.yml` — `check transition-five-repro: 1` (...3377441.log), `check transition-single-repro: 1` (...3378192.log). Cause: sibling leaf release-workflow-strip (merged) drops the workflow from releases, so this leaf's retired rule removes the consumer's verbatim copy — intended behavior from the two leaves together.

Repair `77fe461d0` (Test-Change trailers): both fixtures name `release-branch.yml` as an allowed retired removal and assert its absence post-adoption; all other outside-owned assertions stay.

Rerun evidence on repaired head `77fe461d0` (base `b800b5792`):

- `check factory-update-merge-repro: 0` (...3383361.log): all 51 fixture files pass.
- `akrogon verify`: `verify cheap: 0` (check-cheap-...3405880.log), `verify leaf 77fe461d0: green`.
- B's separate `test:remote-image` failure also observed on the rejected run: reran `node proxy-control.js && node run.js` on this head, `check remote-image-repro: 0` (...3402225.log); the internal `[FAIL] no network attempts` line is not a leaf change (no remote-image code touched) and the command exits 0.
