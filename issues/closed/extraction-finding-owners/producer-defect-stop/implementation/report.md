# Report: producer-defect-stop

Serial-solo implement (one unit in the only wave). Base `43ce708ff3` (`AKROGON_BASE`, includes the merged `finding-producer`); head `058121ea44`.

## Changes

- `.claude/skills/dev-build-astro/subroutines/finalize/coverage.md` — Step 4 gains the producer-branch paragraph (plan D2–D5): only `dev-extract-batch` findings stay in the data repair flow; every other producer returns `HALT: BLOCKING_ERROR: producer <producer>: <finding lines verbatim>` for the orchestrator's `## Producer-Defect HALT`; rerun this coverage operation after the producer's repair, before saving. Validation Checklist gains the matching line.
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` — unchanged (producer labels already on the base from `finding-producer`).

## Deviation from source diff (recorded in plan D3)

Buffalo `61909e327` emits `HALT: PRODUCER_DEFECT:`. The locked done-criterion names no new HALT code, so the paragraph uses the existing `BLOCKING_ERROR` code carrying `producer <producer>`; routing into `halt.md`'s producer-defect step is unchanged because it applies to every HALT. Noted for review.

## Criterion 1 proof

Locked proof form: the reviewing seat reads `coverage.md` against `halt.md` `## Producer-Defect HALT` and `common-boilerplate.md#halt-protocol`. Mechanical literal pins added by the plan: `repair-rule-text.test.ts` criterion 11 asserts Step 4 contains `dev-extract-batch`, `HALT: BLOCKING_ERROR`, `producer <producer>`, `rerun this coverage operation`, and no `PRODUCER_DEFECT`.

- Red at planning (head `7c3b73d3c`, before the product change): `(fail) criterion 11 ... Step 4 missing "dev-extract-batch"`; 18 pass / 1 fail. Log: `implementation/check-coverage-producer-routing-red-1795232500213-2650015.log`.
- Green (head `058121ea44`): `bun test --isolate ./.claude/hooks/tests/repair-rule-text.test.ts` — 19 pass / 0 fail, 76 expect() calls. Log: `implementation/check-coverage-producer-routing-1795232531385-2664714.log`.
- `akrogon verify` on `058121ea44`: green (receipt 33492dd6-adaa-48c5-af7b-54dac8c2e5bd, tree 31f19491fe45af1d0a1ecc502855dfa5ee2b8f11).

## Unproven by construction

Whether a running finalize model applies the branch — the criterion's own proof is the reviewing-seat reading; no model stage runs in this leaf, and `## Subroutine: finalize/coverage` appears in no recording (design), so no re-record is owed.

## Known limitations

- Data (`dev-extract-batch`) defects still first surface at finalize; extraction workers cannot run the checker in their two-turn budget (design "not in scope", left open).
- `HALT: INCOMPLETE` is not used: this HALT fires with repair rounds intact and names the producer, matching `halt.md` Step 2's re-dispatch.

## check.fix 2026-11-21

B's check.repair landed `63c45f509f` (F1: finding lines carried in the dispatch log, single-line HALT linking `Log: <log_path>`). Handed to A: F2 — remove non-literal prose pins from criterion 11 and correct the proof mapping.

- Repaired in `58a958583d`: dropped `producer <producer>` and `rerun this coverage operation` pins; kept `dev-extract-batch` (checker-emitted producer label, literal consumer) and `HALT: BLOCKING_ERROR` (literal `HALT:` marker read by `halt-signal.ts`, existing code). `plan.md` criterion-1 proof mapping updated to name the literal contracts and assign the prose requirements to the reviewing-seat reading.
- Green rerun on `58a958583d`: `bun test --isolate ./.claude/hooks/tests/repair-rule-text.test.ts` — 19 pass / 0 fail, 74 expect() calls. Log: `implementation/check-coverage-producer-routing-fix-1795233001921-2805761.log`.
- `akrogon verify` on `58a958583d`: green.
- Prior reviewed head `058121ea44`, prior base `43ce708ff3`; handed-off base `43ce708ff3`, handed-off head `58a958583d` (no refresh moved the branch).
