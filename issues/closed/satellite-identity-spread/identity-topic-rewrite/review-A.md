# Review A: identity-topic-rewrite

Base: 43537173fcfcdb17c4ab0fb893d2c1a4d0ea6a35 (origin/main).
Reviewed head: b6085b2a7f20992113309feaf20365ded67784b2.
Diff: origin/main...HEAD — 3 files (JSON data + 2 test files, 117/54).

## Criterion check

- C1 (niche judgment, recorded): inspected the rewritten JSON record by
  record against plumbing, a medical spa and family law. All 20 records'
  three fields hold in all three niches; the residual generic words
  (paperwork, agreements, quotes, fees, upkeep, standards) have a real
  referent in each niche. Reader purposes stay pairwise distinct
  (severity vs escalation, prep vs stages, cost vs price vs budget,
  durability vs heavy use, urgency vs DIY boundary, offers vs labels).
  The report names the 15 base records that fail the same judgment —
  matches my own read of the base pool (ed-01, ed-05, ed-06, ed-13, ed-16
  were already neutral). Judgment agrees with the report's verdict.
- C2 (ids/count/schema): `selection_ids_pinned_across_rewrite` pins
  ed-16/ed-14/ed-13 plus count 20 and the id sequence, run green on head
  (`check-criterion2-select-identity-1792586169256-177301.log`). `voice`
  untouched, `_schema_version` unchanged, `selectEditorialIdentity` reads
  only `identity_id` — selection cannot drift on a text rewrite, and the
  pin would catch it if it did.
- C3 (verbatim carry): the med-spa case runs real `generatePersona` and
  real `prepareBriefsMain` and `toEqual`s the live pool record, green on
  head (`check-criterion3-brief-verbatim-1792586172528-177418.log`). It
  asserts what the criterion names (verbatim carry), not wording.
- Checks: `akrogon verify` green on b6085b2a7, receipt
  `check-cheap-1792586369935-199270.log`.

## Test and evidence check

- Planned tests landed before product code (c7b67b1a4), both commits
  carry correct `Test-Change:` trailers citing plan D4 for the fixture
  refresh. The report's note that a first pin was computed wrong
  (ed-01 vs actual ed-13) is honest; the committed expectation is correct
  (verified the draw myself at planning).
- `validPersona` refresh mirrors the committed ed-03 verbatim — checked
  against the JSON.
- No test was skipped, filtered or weakened; the `toEqual(record!)`
  assertion couples to the live pool, so it cannot silently pass on a
  stale expectation.
- Exclusions respected: no archetype/name/snapshot/`issues/` paths
  touched; deployed-persona-keep mechanism untouched (not needed — ids
  and selection are identical).

## Docs check

- No `AREA.md` exists under the touched skills. `arch-define-entity`
  SKILL.md and `kit/quickref.md` describe the pool by shape (20 records,
  `ed-NN`, seed formula), not wording — no documented behavior changed.

## Findings

None. No Nits held; the only candidate (some `voice` lines read
trade-leaning, e.g. ed-04 "sticker price", ed-09 "climate") is out of the
criterion's named fields, matches no realistic source of harm, and the
voices are niche-neutral enough to stay.

## Verdict

ready
