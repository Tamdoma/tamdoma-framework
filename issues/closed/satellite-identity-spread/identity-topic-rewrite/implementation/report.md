# Implementation report: identity-topic-rewrite

Base: 43537173fcfcdb17c4ab0fb893d2c1a4d0ea6a35 (origin/main, carries
deployed-persona-keep). Initial head: b6085b2a7f20992113309feaf20365ded67784b2.
Repaired head: 5eba6ff713f9ce3bf052ebfb82b58d9255937496.
Run mode: serial-solo (every wave holds one unit; A implemented directly).

## Changed files and reasons

- `.claude/skills/arch-define-entity/data/editorial-identities.json` — all 20
  records' `site_reason`, `topic_focus`, `research_method` rewritten at topic
  level as reader questions and evidence habits that hold for plumbing, a
  medical spa and family law (D1). `voice`, `identity_id`, record order,
  count and `_schema_version` unchanged.
- `.claude/skills/arch-define-entity/test/select-identity.test.ts` — new
  `selection_ids_pinned_across_rewrite` case (criterion 2 pins: ed-16,
  ed-14, ed-13 draws plus count and id sequence); `validPersona` fixture
  refreshed to the rewritten ed-03 text (D4, schema input was stale pool
  wording; no assertion reads it).
- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` — new
  `medical-spa persona carries its pool record verbatim into every brief`
  case (criterion 3: real `generatePersona` + real `prepareBriefsMain`).

Commits: c7b67b1a4 (tests first, `Test-Change` trailers), b6085b2a7
(rewrite + fixture refresh, `Test-Change` trailer).

## Criterion 1 judgment (the red-first record and the new-pool verdict)

Base-commit pool judged record by record against plumbing, a medical spa and
family law — records that fail:

- Fails for non-trade niches on `topic_focus`/`research_method` (trade-bound
  concepts a medical spa or family law lacks): ed-01 (fix-or-replace
  judgments, product documentation, inspection checklists), ed-02 (tool lists,
  inspection checklists), ed-03 (materials, warranties, spec sheets), ed-04
  (maintenance intervals, failure reports), ed-05 (product specifications),
  ed-07 (insurer guidance), ed-08 (upgrade
  payback, incentive programs), ed-09 (materials, manufacturer specs,
  climate), ed-10 (tool count, permission constraints), ed-11 (warranty
  documents), ed-12 (manufacturer care instructions, wear studies), ed-14
  (spec sheets, material grades), ed-15 (insurance claim patterns), ed-17
  (service-life data), ed-18 (material sourcing, emissions), ed-19 (bids vs
  estimates), ed-20 (workmanship standards).
- Niche-neutral records that pass the judgment as written: ed-06, ed-13,
  ed-16. Seventeen base records fail. This confirms #325's mechanism: the pool assumed
  physical work or products, and #284's single non-trade replay passed it.

New-pool verdict (repaired head): every record's three fields hold for all
three niches without inventing products, repairs, materials or paperwork the
niche lacks. Examples checked concretely: ed-11's "agreements you sign"
covers med-spa consent forms and attorney retainers as well as plumbing
contracts; ed-12 now addresses interacting constraints and competing
priorities, grounded in documented complex cases. Examples are restricted
access plus competing repair needs in plumbing, conflicting goals and
aftercare constraints in a medical spa, and contested custody with competing
family priorities in family law. The earlier heavy-use/wear framing failed
family law and is removed from the three reviewed fields;
ed-09's "local conditions and timing" reads on regional patterns, not
materials or climate per se. Reader purposes stay pairwise distinct —
severity vs escalation (ed-01/ed-15), prep vs stage-planning (ed-02/ed-17),
total cost vs fair price vs budgeting (ed-03/ed-19/ed-06), sustaining results
vs resolving interacting constraints (ed-04/ed-12), urgency vs DIY boundaries (ed-07/ed-13), marketing
value vs label claims (ed-08/ed-18) — preserving the original spread.
Mechanical corroboration: `pool_content_ban_uc2` and `pool_file_shape_uc1`
green on the rewritten pool (no banned words, digits, or blank fields).

## Commands run

- `akrogon run-check --name 'criterion2-select-identity' -- bun test
  --timeout=30000 ./.claude/skills/arch-define-entity/test/select-identity.test.ts`
  — exit 0 on plan head c7b67b1a4 (log
  `implementation/check-criterion2-select-identity-1792585944362-5241.log`,
  7 pass) and exit 0 on head b6085b2a7 with the rewritten pool (log
  `implementation/check-criterion2-select-identity-1792586169256-177301.log`,
  7 pass). One earlier run red on a wrongly computed pin (ed-01 vs actual
  ed-13), fixed before commit — expectation error, not product.
- `akrogon run-check --name 'criterion3-brief-verbatim' -- bun test
  --timeout=30000 ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`
  — exit 0 on c7b67b1a4 (log
  `implementation/check-criterion3-brief-verbatim-1792585969461-25276.log`)
  and exit 0 on b6085b2a7 (log
  `implementation/check-criterion3-brief-verbatim-1792586172528-177418.log`;
  the med-spa case passes, 31 pass).
- `akrogon verify` — `verify leaf
  b6085b2a7f20992113309feaf20365ded67784b2: green`; cheap receipt
  `implementation/check-cheap-1792586369935-199270.log`. Wall time ~5 min.
- `bun run framework:verify:cheap` (preview, exempt printed `checks`
  command) — green; lint warnings are pre-existing base noise (2574
  warnings/16458 infos, none in touched files).

## Proof results

- Criterion 1 — reviewer judgment recorded above: base-pool failures named
  (17 records fail on trade-bound fields), repaired-pool verdict pass.
- Criterion 2 — `selection_ids_pinned_across_rewrite` green on b6085b2a7:
  identity-seed/[] -> ed-16, identity-seed + ed-01..03 -> ed-14, med-spa
  generatePersona -> ed-13, count 20, ids ed-01..ed-20, schema and shape
  unchanged (`pool_file_shape_uc1`, `persona_schema_1_1_0_roundtrip_uc3`).
- Criterion 3 — med-spa persona's `editorial_identity` `toEqual`s the live
  pool record in every emitted brief on b6085b2a7, and each brief validates
  against `page-brief.schema.json`.

## Refresh record

- Start of implement: branch already on origin/main 43537173f; rebase
  no-op. End of implement: identical, no moves.

## 2026-10-21 check.fix (F3 from a red merge ending)

Handed to A (review-B.md): F3 — the merge land run `8e625157` rejected the
leaf: `bun run framework:verify` -> `test:satellite-network-plan` ->
`site-draws-preview.test.ts` criterion 1 red on
`site-1/01-persona/persona.json` hash (rejected head 5eba6ff71, base
43537173f). Reproducing command and rerun:
`akrogon run-check --name 'f3-repro' -- bun test --timeout=60000
./.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts`.

- Reproduced red on the rejected head: exit 1, same first failing hash
  (log `implementation/check-f3-repro-1792586987421-480984.log`). The
  test loop reports the first mismatch only; a full replay of its own
  staging + `runPlan` showed exactly four persona.json hashes stale
  (site-1..site-4) and nothing else of 135 entries — identity ids were
  read back and unchanged (ed-15/ed-10/ed-08/ed-06).
- Repair: regenerated the four stale persona.json baseline entries in
  `plumbing-plan-baseline.json` (commit 8b656c5fe), cited source = brief
  criterion 1 (the rewrite changes persona text bytes) + review-B F3;
  `Test-Change` trailer carried. No assertion, code or test logic
  changed.
- Green rerun on the repaired head: exit 0, 6 pass (log
  `implementation/check-f3-repro-1792587066215-584413.log`).
- `akrogon verify` on committed head 8b656c5fe: green, receipt
  `implementation/check-cheap-1792587122091-608265.log`. Wall time ~5 min.
- B's unrelated ffmpeg-static install failure in `hooks:selftest` is a
  recorded separate infrastructure failure in review-B.md; not touched
  here.
- B's earlier check.repair (F1/F2) at 5eba6ff71 is unchanged; criterion-2
  and criterion-3 proofs ran green on that head by B
  (`check-criterion2-select-identity-1792586570841-227414.log`,
  `check-criterion3-brief-verbatim-1792586571411-227488.log`) and their
  inputs did not change in 8b656c5fe.

## 2026-10-21 check.fix round 2 (F4 from review-B re-check)

B's re-check (review-B.md F4) required a green rerun of the full rejected
merge command `bun run framework:verify`, unchanged scope, on the repaired
head — the targeted single-file rerun + cheap receipt did not satisfy the
red-merge recovery rule.

Rejected run, verbatim from review-B.md: `bun run framework:verify`, exit 1
on base 43537173f / head 5eba6ff71, attempt 8e625157; failing output:
`site-draws-preview.test.ts` criterion 1
`site-1/01-persona/persona.json should be byte-identical to the recorded
baseline` (expected 79cdb6fa..., received 33fecb45...), plus the unrelated
`hooks:selftest` `satellite-live-replay-cases.test.ts` ffmpeg-static
install failure.

Reruns on repaired head 8b656c5fe (base 43537173f), kept via
`akrogon run-check --name 'f4-merge-verify' -- bun run framework:verify`:

- Run 1 (log `implementation/check-f4-merge-verify-1792589495189-2763195.log`):
  exit 1 — `hooks:selftest` `capture-failure-mode.test.ts` "a failing
  second prepareRun still removes the first scratch root" timed out at
  120s inside `git status`. The repaired `site-draws-preview` test
  passed; the ffmpeg case did not fail. Cause: host load average ~30
  across five active leaf worktrees — environmental flake, no file in
  this leaf's diff involved. Marked inconsistent: the same file passes
  standalone (`bun test --timeout=130000
  ./.claude/hooks/tests/capture-failure-mode.test.ts`, 3 pass).
- Run 2 (log `implementation/check-f4-merge-verify-1792589874128-3183480.log`):
  exit 1 — same environmental signature: `capture-failure-mode` timeout
  plus beforeEach/afterEach timeouts in `phase-capture.test.ts` and
  `satellite-live-replay-cases.test.ts` (44s and 42s hooks, normally
  sub-second). Still no leaf-diff cause.
- Run 3 (log `implementation/check-f4-merge-verify-1792590153962-3539902.log`):
  exit 0 — the full rejected command green on 8b656c5fe at unchanged
  scope (~5 min cheap + ~4 min core). Includes `site-draws-preview`
  criterion 1 on the corrected baseline and the `hooks:selftest` cases
  that flaked earlier.

F4 required result met: green rerun of the actual rejected command with
kept log, exit, and rejected/repaired base and head recorded.

## Known limitations

- Criterion 1 is a judgment proof per the locked design; no mechanical
  fixture can judge niche fit (design Q2). The record of the base-pool
  verdict is the red-first evidence; the new-pool verdict is reproduced by
  re-reading the committed JSON.
- `voice` values were left unchanged by plan D1; they are not judged by
  criterion 1.
- No model launch, live run, secret or outside call was needed (design
  standing interpretation); nothing slow ran, so no wall-time section beyond
  the verify line above.

## check.repair verification

Repaired head: `5eba6ff713f9ce3bf052ebfb82b58d9255937496`.
F1's product change is commit `5eba6ff71`, limited to ed-12's three topic
fields. F2 corrects the base-pool judgment above as a leaf artifact.
Criterion 1's repeated judgment passes all 20 repaired records in all three
niches. Full before/after judgments and evidence are in `review-B.md`.

- Exact planned criterion-2 command rerun: `check criterion2-select-identity: 0
  implementation/check-criterion2-select-identity-1792586570841-227414.log`
  (7 pass).
- Exact planned criterion-3 command rerun: `check criterion3-brief-verbatim: 0
  implementation/check-criterion3-brief-verbatim-1792586571411-227488.log`
  (31 pass).
- `akrogon verify`: `verify cheap: 0
  implementation/check-cheap-1792586602880-227756.log`; repaired head green.

All three logs read back with `akrogon log`. No merge checks run. No open
Fixes, Nits, operator actions or handoffs remain.
