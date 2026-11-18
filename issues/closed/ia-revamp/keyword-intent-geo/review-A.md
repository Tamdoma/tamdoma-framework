# Review A: keyword-intent-geo (check.review)

- Base 69d408c764, reviewed head 8b4e93bed5 (tree equal to 3301e67644).
- Read: plan.md including the implementation notes, design.md, brief.md, implementation/report.md, check-issue ponytail.md, and the whole non-fixture diff. Also read the recorded Buffalo `run/log.md` and `run/phrases.yaml`.

## Verification evidence

- akrogon verify on 3301e67644 is green: `verify cheap: 0 implementation/check-cheap-1794846938523-3530327.log`. The head adds only an empty trailer commit.
- Every criterion passes:
  - c1-c9 pass on ba0a9dd098 (`implementation/check-kig-c1..c9-*.log`).
  - c10 passes on 3301e67644 with 41 tests: `implementation/check-kig-c10-final-1794846951508-3542500.log`.
  - The only change after ba0a9dd098 is `skill-dependencies.yaml`, which the spine file does not read. The whole-file run covers it anyway.
- Launch count audit:
  - `issues/timings.jsonl` shows three capture launches for this leaf: u3-buffalo, u3-national and u3-ecommerce, all exit 0. That matches the three `check-u3-<case>-*.log` files and the report's count lines (grants[1] 3 of 6).
  - DataForSEO spend is $2.61 and 34 requests of $5.00 and 80. The Buffalo log lists $2.43 of spend.
  - No unexplained paid activity. No capture pair is left behind.
- Docs and scripts agree. The `cut-ideas.ts` printed line matches `discovery/keyword-volume.md` step 7. The `merge-office.ts` stdout matches `targeted/apply-change.md`. `--head-terms` and the `MISSING_INPUT: office` halt match `SKILL.md`, and the provider rules match `mapping/group-terms.md`.

## Fixes

### F1 Geo search-volume lines hit the DataForSEO per-minute limit, and the subroutine gives no way to recover

- Realistic source: the real Buffalo run on the real DataForSEO integration, recorded in `.claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/log.md` under "DataForSEO cost".
  - Following step 7 ("run each printed geo line ... one at a time"), the session ran the three geo files back to back.
  - `geo-volume-tasks-1.json` answered 9 tasks and failed 1 with 40202 (rate limit). Files 2 and 3 failed every task with 40202.
  - The session recovered only by improvising: it reran each file about 65 s apart.
- Trace: the integration retries only statuses `>= 50000` (`integrations/dataforseo/shared.ts:518`, `const retryable = failingStatus >= 50000`), so a 40202 task fails at once.
  - `geo_tasks_per_call` is 10, and the limit counts tasks (12 per minute here: 3 volume tasks plus 9 geo tasks, then failure).
  - So any local run with more than about 12 geo codes fails its second geo file on the first pass.
- Consequence today: the documented step fails as written on the leaf's own main fixture.
  - A session that follows the subroutine literally sees failed answers.
  - If it goes on, `build-phrases.ts` halts `ANSWER_MISSING` naming the geo file, after the paid grouping work is done.
  - The successful recording depends on behavior no doc states.
- Gap: design "Rules by function, cutIdeas" says `discovery/keyword-volume.md` runs each printed line, and "a rerun reuses saved answers at $0". The subroutine gives no wait and no rerun rule, so c5's "recorded Buffalo geo answers come from those files" holds only through improvisation.
- Repair inside the owned surfaces: add a rule to `discovery/keyword-volume.md` step 7. Start each geo line at least 60 s after the previous DataForSEO command. When a line reports failed tasks, rerun the same line after 60 s, since saved answers are reused at $0. Copy every cost line to the log.
  - The plan's rerun trigger lists subroutine changes, so whoever repairs judges whether the Buffalo recording must be re-recorded. 3 skill runs remain in grants[1].
  - The root fix, retrying 40202 in the integration, is outside this leaf's owned list (see N1).

## Nits

- N1 Retrying 40202 in `integrations/dataforseo/shared.ts` would remove the failure for every DataForSEO caller with the existing `RETRY_WAITS_MS` (10, 30 and 60 s), using a one-condition change. It is deferred because the design's owned list holds only the skill folder, so widening it is an operator or charting call. It is promoted if another skill hits 40202 on a real run.
- N2 D11 asks the `unresolved geo area:` line to keep the record text. `noteLines` (`keyword-research.ts:801`) prints the stripped area instead. It is deferred because the only unresolved Buffalo row ("North Buffalo") has no brackets, so the output is identical today. It is promoted by a real record row with brackets that fails to resolve.
- N3 `targeted/select-office.md` step 4 uses `cp -n`. GNU coreutils 9.2 alone exits non-zero when it skips a file. The local version is 9.12, which exits 0. It is promoted if a host with coreutils 9.2 runs the targeted route.
- N4 Coverage gaps from the report's mutation runs, all of them coverage only:
  - Dropping `search_volume` from the grouped-volume row identity stays green, because no hand case differs in volume alone.
  - `unique()` on geo codes stays green, because Buffalo has no duplicate codes and the integration refuses a duplicate task before spend.
  - A pinned term counted in the targeted build's `grouped_volume` stays green, because the pinned merge never copies grouped volume.
  - Each is promoted by a real input that reaches it.

## Docs

The changed behavior is documented in SKILL.md, the six subroutines, the local blueprint (lines 346, 754 and 765) and the ia-spine README stage 2. All state the new contract, and no stale town claim remains in them (`git grep -n -i town -- .claude/skills/arch-research-keywords` finds the description saying town pages are replaced, plus the kept function name `officeTowns` in keyword-research.ts:332, which now builds geo rows; a naming leftover with no behavior effect). No `AREA.md` is in the diff.

## Verdict

fix (F1)
