# Review A: batch-size-fit

Base: `f9fab1274` · Reviewed head: `d26631a69`. Verdict: **nits**.

## What was reviewed

- `batch-size-fit.ts` (new): `batchHandoffJson` byte-matches the object `emitHandoffs` serialized before (verified: worker showed byte-identical reconstruction; reviewed constructor field-for-field against the old emit body). `fitSlot` stages the exact handoff via `mkdtempSync`, renders through the real `buildSlotRender`, runs `checkFit`; reason mapping (empty items → `handoff-over-limit`, singleton → `unit-over-limit` + `unit=`, else checkFit reason) matches plan D1/D7.
- `batch-lane.ts`: `fit` is check-only (loads, partitions, probes, measures; no writes — verified by reading the function and by the worker's sha-identical file evidence). `emitHandoffs` backstop runs between staging and `copyFileSync`, so a refusal publishes nothing — criterion 3. `repair` takes the largest fitting prefix in stable order under the `per` cap and refuses a first-in-batch item with `unit-over-limit` — criterion 4. `--batch-type` scopes `create`/`fit` to matching rows while `validatePartition` still validates the whole file — verified live: `fit --batch-type` per subset exit 0, unfiltered refuses `batch-unmapped-unit-type`, `create --batch-type meta-tags` emits only batch 1.
- Spine stage: `hooks/tests/batch-size-fit.test.ts` covers criteria 1-6 with real workers/frontmatters; `bun run hooks:selftest` = 2104 pass / 0 fail on HEAD (rerun after the last commit).
- Checks: `hooks:parity` 17 pass; `contracts:verify` ok (pre-existing warnings); `hooks:typecheck` clean.
- Docs: all 9 prep subroutine docs + write-content's init-manifest (correct split — `fit` needs the manifest, which `extract-unit-specs` does not write) + 2 script pointers + templates + parallel.md/AREA.md. `compute-audit-batches.md` uses `--batch-type` per worker, matching the new flag.
- Test repairs: `batch-scripts.test.ts` (temp worker fixture) and `step-commit.test.ts` (`batch:` frontmatter) — the new refusal is the brief's outcome (a batch the worker cannot render must not publish), so the old fixtures contradict a real source; trailers present and judged sound.

## Findings

### Nits

- **N1**: `fit`'s flag parser collects any `--word <v>` into the flags map and ignores unknown keys, so `fit … --batch-typ meta-tags` silently runs unfiltered instead of usage-exiting. Mitigating today: the typo produces a full-file check that fails on foreign unit types (observed: `batch-unmapped-unit-type`), so the misfire surfaces as a refusal, not a silent wrong pass — and `create`'s flag parsing is strict. Promote to Fix if a real caller lands an unknown flag that still exits 0 while checking the wrong thing.
- **N2**: `batch-scripts.test.ts` and `step-commit.test.ts` write temp fixture skills into the real `.claude/skills/` tree during the run. A crashed run leaves residue in `git status`, and a concurrent spine file enumerating skills (`page-line-contract`, `context-paging-walk`) could observe them mid-run — the temp skills carry 10 ordered page lines so the observed content satisfies those walks, and the suite passed 2104/0. Promote if a flake or stale-dir failure is observed.
- **N3**: repair chunking renders the full slot once per accumulated prefix (O(items) `fitSlot` renders per group). Today's repair sets are small; promote if a real repair run shows the cost.
- **N4**: `prepare-briefs.ts`/`prepare-rendered-review.ts` regroup loop has no committed test driving a real oversize pool — `write-satellite-batch`/`test-rendered-satellite-batch` units reach the render only via serialized `work.items` (~250B each), so overflow needs out-of-band keys the scripts never produce. The shared machinery it calls is covered by the spine stage; promote if a regroup bug surfaces on a real run.

## Evidence

- `bun test ./.claude/hooks/tests/batch-size-fit.test.ts`: 22 pass, 0 fail (includes `--batch-type` case).
- `bun run hooks:selftest`: 2104 pass, 0 fail, 142 files, 98s (run on `d26631a69`).
- `AKROGON_BASE=f9fab1274 bun run hooks:parity`: 17 pass. `bun run contracts:verify`: contracts ok, warnings pre-existing. `bun run hooks:typecheck`: clean.
- Live `fit`/`create --batch-type` probe on a mixed-type fixture (results in section above).
- Worktrees removed; `git status` clean; no files under `issues/` on the branch.
