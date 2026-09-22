# Review A: qa-transition-pools

Base: `e75bc9a6147f0e7624f1b2f78bb826083c2672b3`. Reviewed head: `2e92d338c`. Debate off, no positions/rebuttals expected.

## Verification evidence

- `bun test ./.claude/skills/arch-define-entity/test/`: 19 pass / 0 fail, 229 expect() calls (C5).
- Independent pool audit (script, not the shipped test):
  - 14-term lowercase substring scan over `transitions.json`, `banned-transitions.json`, `universal-bans.json`: 0 hits (C1, C3).
  - Each QA archetype: 26 entries, 26 unique phrases (C2).
  - QA pairwise phrase intersections: 0. QA vs legacy phrase overlap: 0 (D1).
  - Per QA archetype: banned pool 8 entries / 8 unique, sig∩ban=0, sig∩univ=0, ban∩univ=0, so `pickMany(..., 7)` on banned succeeds after exclusions (brief criterion 2, D4).
  - All 104 QA phrases end in a connective (`is`/`on`/`with`/`to`); spot-read of `master_practitioner` shows the decisive voice and the three D2 shapes preserved (`for a decision maker reading this, the safest distinction is` / `in practical terms, the answer turns on` / `before weighing an option, the evidence to check is`).
- Diff scope: only `transitions.json` (one hunk, QA block) and `generate-persona.test.ts`. `banned-transitions.json`, `universal-bans.json`, `generate-persona.ts`, `archetypes.json` untouched per D4/D7.
- Fixture check (C4): `signature_transitions` appears only in `examples/persona.{info_or_blog,partner_business,review_or_comparison}.json`, all pinning legacy archetypes (`luxury`, `editorial`, `clinical`) whose pools are untouched. No QA fixture exists; no-op is correct.
- Doc surface: `SKILL.md` and `kit/quickref.md` document pool shapes, not contents or depth; `docs/reference-index.md` has no voice-pool entry. No documented behavior changed.
- Test quality: `local_qa_generation_per_qa_archetype` runs real `generatePersona` per QA archetype through `runPersona`/`archetype_override` asserting 7+7 and empty intersection; negative case exercises the pure scanner inline. No mocks of the unit under test, no prose-wording assertions.

## Findings

- N1 (nit): `generate-persona.test.ts` declares a local `qaBrandArchetypes` array duplicating `siteTypeEligibility.local_qa`, which is already imported. Using the imported constant would remove a drift point: if the QA archetype set changes in `generate-persona.ts`, the local copy silently tests the wrong set. Minor; the current lists agree.

## Verdict

`nits`. All acceptance criteria C1-C5 verified with independent evidence; the single nit does not affect correctness.

## Merge pass

- Rebase: `origin/main` `92c08936e` (content-weave-ban-inputs, disjoint surface). No conflict. Prior reviewed head `2e92d338c` → rebased head `3f0859cd5`. `AKROGON_BASE` refreshed to `92c08936e48657d5876b21bd13b4aef49ac3ebe9`.
- Checks post-rebase: `hooks:parity` 17/0; `contracts:verify` ok (pre-existing test-audit-backlink-portfolio warnings only); `test_changed` with refreshed AKROGON_BASE green; `hooks:selftest` 1543/0 across 101 files.
- Nit N1 not recorded as a lesson: single-file constant duplication, no reusable mechanism.

## Merge pass, second attempt

- First push rejected non-fast-forward: `layout-plan-retirement` (`f9a8221bf`) landed on main. Rebased again, no conflict; head `6361cfee9`. `AKROGON_BASE` refreshed to `f9a8221bf36c97a99af75c5950a80093c574f014`.
- Checks re-run post-rebase: `hooks:parity` 17/0; `contracts:verify` ok; `test_changed` green; `hooks:selftest` 1543/0.
- Push: `f9a8221bf..6361cfee9 HEAD -> main` fast-forward.
