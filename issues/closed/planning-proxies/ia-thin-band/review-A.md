# Review A: ia-thin-band

Base: `70633028a9cb9e8d74e828fb8d50f2ca815011e3` (AKROGON_BASE after A's opening rebase). Reviewed head: `af14688482` (test `8770708651` + product `af14688482`). Diff: 2 files, `ia-plan.ts` +3/-3 equivalent, `ia-spine.test.ts` band cases.

## Judgment against plan and criteria

- **D1/D2 product edit.** `cityBand` computes `shared` for every read pair; `Band` drops `'thin'`; `pairOf` keep list is `['unread','city_phrase','keep']`. A thin pair now reaches the same band expression as any pair: `shared >= merge_min_shared` merge, `<= keep_max_shared` keep, else model. A thin read holds at most 2 competitor results, so `shared <= 2` — merge unreachable, matching settings.yaml's kept line.
- **Criterion 1.** `[ia-c3]` proves 2-shared thin → `decision: 'model', reason: 'shared'`, `band: 'model', shared: 2` per city; thin-1 and thin-0 → `decision: 'keep', reason: 'keep'`, `shared` 1/0. At the `plan-pages.ts` boundary via `handInputs`; fail-first red recorded at planning (`check-plan-red-thin-bands-...-4033595.log`), green on head (`check-ia-c3-bands-1794951509976-4037111.log`).
- **Criterion 2.** Model-choice criterion; `local-pages.md` line 36 requires every `model` pair + reason under Handoff Notes Decisions; `[ia-c1]` function-checks the recording (green inside the replay run). Reviewing read done on `fixtures/ia-spine/ia/buffalo/run/{ia.md,log.md}` Decisions sections — merge/keep + reason recorded where the run already writes them.
- **Criterion 3.** Kept audit log `check-thin-shared-audit-1794951336807-4032302.log`: 21 recorded thin pairs (buffalo 9 via `sanborn--flea-exterminator`, national 7, ecommerce 5), all shared 0 — none has 2 shared, so the replay passes unchanged; re-record operator blocker not triggered, no recording patched. Full replay green on head: `check-ia-spine-replay-1794951533765-4037633.log` (126 pass, 0 fail).
- **Checks receipt.** `akrogon verify` on `af14688482`: green (`verify leaf af14688482...: green`), configured `cheap` ran on fresh checkout.
- **Expectation change.** The old `decision: 'keep', reason: 'thin'` assert contradicted brief criterion 1 + design S9 — cited source, batch is the `[ia-c3]` thin block; `Test-Change` trailer on `8770708651` present.
- **Stale references.** Searched `arch-create-ia`, `arch-create-wireframe`, `.claude/hooks`, `.claude/workflow`: no consumer of `band === 'thin'` or `reason === 'thin'`; `mergeProblems` keys on `decision` only. `isThin` retained uses (`selection.thin`, `suggestions_due`, `expectedTitles`) all still reference `bands.thin_real_competitors_below` — consistent with V8 P15's "settings key and title-suggestion use stay".
- **Docs.** No doc claims a `thin` pair band or `thin` reason; SKILL.md describes pairs as merge/keep/model. `report.md` records the changed model-facing print (`band`/`shared`/`reason` for thin pairs) per standing-design.
- **Grant count.** No grants; no covered operation; count audit clean. No worker worktrees left.

## Findings

None. Every documented behavior claim checked against the live surface holds.

## Verdict

`ready` — all three done-criteria proven on the reviewed head with kept logs; no Fix, no Nit.
