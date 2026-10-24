# Review A: citation-bot-check

Base: `da7b10fd55d7bda680e2c254bc726812ae964cf3` (AKROGON_BASE after refresh). Reviewed head: `33474bf38` — 3 commits, 3 files, +69/−2.

## Diff vs plan

- `build-pools.ts`: `BOT_CHECK_TOKENS` gains `'checking your browser'` as element 4; order and `citationRejection`/`assertCitationsAccepted` untouched. Matches D1/D3.
- `search-pools-citations.md` step 7: probe instruction and `PROBE_TRANSPORT_FAILED` drop kept; copied token list and worker title classification removed; names `POOLS_SOURCE_REJECTED` with drop-or-replace in `pool-observations.json`, never `citations.json`, then rerun. Matches D2 and finalize `build-pools-file.md` step 4's remedy.
- `build-pools.test.ts`: 3 committed cases (reCAPTCHA interstitial reject, boundary keep, step-7 doc pin). Matches D4/D5.
- Design exclusions held: `probe-source.ts` untouched, no other tokens, no body/URL matching, no `issues/` paths on the branch.

## Verification evidence

- `check probe-rejection: 0` — `implementation/check-probe-rejection-1792449455743-2895895.log` (C1 exit-1 halt naming url + `bot-check:checking your browser`, zero writes; C2 boundary builds and round-trips title).
- `check step7-doc: 0` — `implementation/check-step7-doc-1792449455725-2895897.log` (C4).
- `check build-pools-file: 0` — `implementation/check-build-pools-file-1792449449532-2893490.log`, 32/32 (C3: all prior rejections unchanged).
- `verify leaf 33474bf38…: green`, cheap receipt `implementation/check-cheap-1792449485839-2897045.log`.
- Red-first evidence kept in `plan.md`: C1 exited 0 pre-fix (`check-probe-rejection-…-2820623.log`), C4 red on token presence (`check-step7-doc-…-2821514.log`).

## Trailers

One `Test-Change:` trailer on `25b4e95de` naming the test file and that no existing expectation changed — the only test-file commit in range. Correct form.

## Docs surface

Changed behavior is documented by the changed doc itself (step 7); SKILL.md route table and `build-pools-file.md` step 4 remain accurate — the halt vocabulary is unchanged. No `AREA.md` in the diff; the token list now lives in exactly one place (`build-pools.ts` line 149) plus its reason-string appearance in the finalize halt doc, which documents the format rather than the list. `probe-source.ts` output contract untouched.

## Findings

- Fixes: none.
- Nits: none blocking. Two observations that do not meet the bar: (1) step 7 duplicates the build command already spelled out in `finalize/build-pools-file.md` step 2 — the subroutine runs before the finalize step, so the command has to live here, matching existing duplication elsewhere in the file; (2) the doc test pins tokens and anchors, not the "drop-or-replace" semantics — reviewed text satisfies the semantics, and deeper prose pinning is the wording-coupling pattern lessons reject.

Accepted limitation carried from plan D7: a legit article whose fetched title literally contains `checking your browser` is rejected — recorded for the record, per locked design.

## Verdict

`ready`
