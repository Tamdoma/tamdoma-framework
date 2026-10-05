# Implementation report: batch-size-fit

Base: `f9fab1274` · Head: `e7b03d62f` (15 commits on `batch-size-fit`).

## What landed

- `f6bef454c` (U1): `batch-size-fit.ts` — `batchHandoffJson`/`createBatchItems` shared constructors, `fitSlot`, `probeFit`, `refusalLine`. `batch-lane.ts` — `fit` subcommand, `emitHandoffs` backstop (probe + per-batch fit, stage discarded on refusal), repair chunking by largest fitting prefix bounded by count. Verified byte-identical handoff construction.
- `0514c5619` (U2c): `parallel.md`, `skills/AREA.md`, `_example-prep.md`, `meta-create-skill` kit templates — fit contract, refusal words.
- `618497dba` (U2a): fit+regroup step in 9 prep subroutine docs + init-manifest + 2 script-owned pointer lines.
- `c4ecf2cd4` (U2b): fit+regroup loop in `prepare-briefs.ts` and `prepare-rendered-review.ts` (bisect offending batch, renumber, re-run; cap 32; non-fit failures halt).
- `64ea3a13b`, `b53e70ada` (U3 fixture repair): `batch-scripts.test.ts` temp worker fixture maps emitted types/kinds; `step-commit.test.ts` `u4-skill` gains `batch:` frontmatter — leaf backstop refuses handoffs the worker cannot render.
- `60890cfe1` (U3): `hooks/tests/batch-size-fit.test.ts` — spine stage, 21 tests covering criteria 1-6.
- `d26631a69` (A): `--batch-type` scope for `create`/`fit` (mixed-type files, e.g. compute-audit-batches), audit doc Step 3.5, parallel.md note, spine test case, surgical checksum update for the three hook-test entries.

## Criterion proofs

| # | Proof | Result |
|---|---|---|
| 1 helper pages == rendered slot pages | `batch-size-fit.test.ts` equality test (`fit` `pages=` vs `--page 1..10` body count on create-emitted handoffs) | 22 pass |
| 2 writers use the helper and regroup | per-worker `fit` sweep (12 workers), oversize pool → `context-over-limit` then singleton `unit-over-limit`; script-boundary proofs: `prepare-briefs.test.ts` regroup + refusal-preserves-canonical cases (real dilutor-choice overflow via `idea_id`/`cycle_id` in `path`/`evidence_path`), `run-fixtures.ts` regroup + refusal cases for rendered-review; all writer docs stage candidates and publish after fit | green |
| 3 `emitHandoffs` refuses >10 pages before publishing | oversize `create` exits 1 `context-over-limit`, handoff dir empty | green |
| 4 repair largest fitting prefix, size+count bound | repair fixture cut at the first non-fit item in stable order | green |
| 5 `unit-over-limit`/`handoff-over-limit` | singleton refusal names `unit=`; empty-items probe `batch=shared`; `line-over-page` passthrough | green |
| 6 spine stage | `bun run hooks:selftest` → 2104 pass, 0 fail (142 files, 98s) | green |

Commands (all on lane HEAD): `bun test ./.claude/hooks/tests/batch-size-fit.test.ts` 22 pass; `bun run hooks:selftest` 2104 pass / 0 fail (1m38s); `AKROGON_BASE=f9fab1274 bun run hooks:parity` 17 pass; `bun run contracts:verify` ok (pre-existing `test-audit-backlink-portfolio` warnings); `bun run hooks:typecheck` clean.

## Resolutions and limitations

- **U2a mismatch resolved**: `compute-audit-batches.md` mixes `batch_type` subsets for two workers in one file; `--batch-type` added so each worker fits/creates its subset. Documented in the doc and `parallel.md`.
- **U2b (resolved)**: `write-satellite-batch`/`test-rendered-satellite-batch` unit bytes reach the render only via serialized `work.items`. A real overflow axis exists in `prepare-briefs`: dilutor-choice `path`/`evidence_path` embed `cycle_id`/`idea_id` verbatim, so ~11KB idea ids overflow one batch and ~30KB ids hit `unit-over-limit` — proven end-to-end by the new regroup case. `test-rendered-satellite-batch` real inputs cannot overflow (fixed short keys, filesystem-bounded site ids): its regroup proof drives the exported `fitRegroup` through the real `fit` CLI and its refusal proof is a real end-to-end `BATCH_FIT_REFUSED` run.

## check.repair (fix_rounds=1)

B's review (`review-B.md`) fixed F2 (fit stdout buffered until all batches pass: `74bfbc750`, `b405477d1`, `0651c4545`) and F4 (template stages inputs before fit: `387ac7600`) itself, and handed F1/F3 to A. A's repair:

- `8fac15ff1` — both scripts stage `_batch-assignments.candidate.yaml`, regroup the candidate only, `renameSync` it over the canonical path once accepted; refusals `rmSync` the candidate and preserve any previously published `_batch-assignments.yaml`. `prepare-briefs` keeps `NO_UNITS` (publishes naive chunks, no fit run).
- `57ada1071` — all 10 prep docs now stage candidate assignments, fit the candidate, publish on success, remove the candidate and report on refusal (mirrors B's F4 template fix).
- `a9ce2552c`, `e7b03d62f` — four script-boundary proofs with recorded deliberate breaks; both carry `Test-Change:` trailers.

Proofs: `prepare-briefs.test.ts` 28 pass; `test:audit-satellite-network` all PASS; hooks suite 2105 pass / 0 fail; `hooks:typecheck` clean.
- **U3 note**: only `design-variant-batch` declares `inject.create`; size-driven create cases use it. Repair sizing is driven by `items` payloads (inject skips repair items).
- Deliberate-break proof: truncating the joined render turned the equality test red; a `fitSlot` short-circuit turned the backstop off (both reverted, reported by workers).

## Known limitations / unverified criteria

- Rendered-review overflow is not producible by real inputs (bounded site ids); its regroup proof exercises `fitRegroup` + the real `fit` CLI rather than the full prep path.
- Pre-existing flake observed (confirmed at HEAD before repairs): full `write-satellite-content/test/` dir run intermittently ENOENTs inside `network-plan` `drawPersona`; passes standalone. Not introduced by this leaf.
- `merge_checks` (`bun run framework:verify`) deferred to merge per protocol.
