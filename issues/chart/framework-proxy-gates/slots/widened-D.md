# Widened D: framework-proxy-gates

Prefixes: `S/` = `.claude/skills/`, `A/` = `S/dev-build-astro/`, `I/` = `issues/`. Code read at main 5de547004a, 2026-11-17. Lines marked (r) come from my Haiku readers and were not re-opened. All others I spot-checked today. No check was run.

Count of 17 items: 11 lose at least one blocking check (REMOVE or EVIDENCE), 3 are kept whole, 2 are FIXED, 1 is a BUG. Assumed owners: S1 P1, S2 P2, S3 P3 with the 404, S4 P6, S5 C6 pins, S6 publisher names (#635). No file I may read defines S6.

## W: one line per item

- W1 P5: REMOVE both.
  - Check 7 (`A/scripts/lib/architecture/structure-checks.js:269,297`, call `A/scripts/verify-astro-architecture.js:999`). 80% of mockup `<section>` tags, no source.
  - "If any page < 50%: HALT" (`A/subroutines/phases/whole-skill-default.md:625`). Prose only, no source.
  - Audit errors: check 7 is not wired to the blocking gate (`A/verification-gates.json:39` has no `--mockup-path`). The two rules measure different things (components versus extracted entries) (r).
- W2 P7: three verdicts.
  - `alias-shadow.js`: REMOVE. Regex on model code, no source (call at `A/scripts/verify-composition-coverage.js:80,1227`).
  - `HERO_H1_EYEBROW_DUPLICATION`: EVIDENCE, low confidence. Its source is the framework's own style rule (`S/write-content/kit/contracts.md:274`), a wording call, with no operator words behind it.
  - `N1_SOURCE_DUPLICATE_BODY`: KEEP. Exact equality of two stored bodies from one source (`verify-composition-coverage.js:466-483`). Audit error: the check is not in `n1-source.js`.
- W3 P8: KEEP. Outside standard, Consent Mode v2 (`A/verification-gates.json:116-121`), and it protects consent. Audit error: `verify-script-execution.js` covers only the grant path, not defaults, ad signals or regions (r).
- W4 P9: EVIDENCE. `S/design-satellite-homepage/scripts/check-homepage-directions.ts:143,146,224,230`. The two-thirds cap is A's autopilot pick with B's dissent "no operator ratio" (`I/chart/network-spread/forks/design-axes.md`, Taken). Keep enums and the exact duplicate-site check. Audit error: two rules, both only at 3 or more sites, cap is floor(2n/3).
- W5 P11: KEEP. The operator said "the number and source bindings … stay" on 2026-11-11 (`I/chart/writer-checker-rule-source/forks/check-reduction.md`, Taken, Q2). Audit error: the `Source:` line and "of " form are exemptions (`S/write-satellite-content/scripts/content-weaver-contract.ts:917,1153`) (r).
- W6 P12: KEEP under signpost W3. `COPY_RESIDUAL` is operator residue acceptance (`S/write-satellite-content/scripts/verify-network.ts:2691,2703`). The 2-round limit is a process bound. Audit error: only findings that route to no page halt here. The rest become repairs (r).
- W7 P14: split. `S/_shared/scripts/pool-smell.ts`.
  - Exact duplicate (`:123`, r): KEEP.
  - Phrase patterns (`:82,126`) and the 0.05 share (`:83,130-131`): EVIDENCE. No origin for 0.05, and no minimum pool size.
  - Counter-evidence: the operator kept the ban on 2026-09-28 by approving a recommendation (`I/chart/pool-smell-freeze/forks/owner.md`, Taken). Those words do not name the outcome, so I do not count them as a source.
- W8 P15: KEEP the merge bands, REMOVE the thin band. `S/arch-create-ia/scripts/ia-plan.ts:186,225,232-235`.
  - Bands 3+ and 0-1: operator "e9 - yes", 2026-11-15 (`I/chart/ia-revamp/forks/page-selection.md`, Taken).
  - Thin below 3 is "the planner's pick" (`S/arch-research-keywords/data/settings.yaml:30`). E9 calls thin "inconclusive", but the code forces `keep`. A read with under 3 competitors cannot reach 3 shared pages, so without the thin band the operator's bands still give keep or model.
  - Audit error: the `model_decides_shared: 2` setting is never read (r).
- W9 P16: EVIDENCE. `S/arch-create-wireframe/scripts/wireframe-evidence.ts:312,321`. The 60% share is A's autopilot pick, and the fork says it has "no primary source" (`I/chart/serp-wireframing/forks/evidence.md`, Taken Q3). The flag drops a lock and writes a ban by itself (`assemble-wireframes.ts:182,197`). Audit error: it omits the 5-page floor per side.
- W10 P17: four verdicts.
  - `--min-providers` default 12 (`S/arch-discover-providers/scripts/build-providers.ts:420,478`): REMOVE the default. Keep the halt when the handoff passes a number, because then the handoff is the source.
  - `GROUP_MINIMUMS` 3 and 2 (`build-pools.ts:162,472`): EVIDENCE, low confidence. No reason on record.
  - `CAPTURE_MIN_CHARS = 2000` (`topic-facts.ts:36,229`): REMOVE. What still catches a bot-check page: every fact's excerpt must occur verbatim in its capture (`topic-facts.ts:461`), plus the 2xx status.
  - `citationRejection` (`build-pools.ts:165`): KEEP. Literal bot-check and error-page markers. They protect references. Audit error: it lives in `build-pools.ts`, not `topic-facts.ts`.
- W11 P18: split.
  - `broken-relation` suffix pairing (`S/design-create-compositions/scripts/lib/candidate-binding.js:694`, rules `:710-759,779-802` r): REMOVE. Keep "one end of a relation is unclaimed" and "steps out of order inside one prop" (r).
  - `'local-area'` (`S/arch-create-wireframe/scripts/verify-section-traceability.ts:164-165`): KEEP. Literal contract key (`S/arch-create-wireframe/kit/contracts.md:196`). write-content reads it to pick area-using pages.
- W12 C3, #674: REMOVE. Model-read counts, no source: `S/meta-create-skill/subroutines/phases/whole-skill-default.md:58,232,421,434,558-559`, `S/meta-create-skill/libraries/skill-quickref.md:23,39`, `S/test-audit-deliverable/libraries/rules/meta.md:40`, `S/meta-update-skill-subroutines/SKILL.md:364,423`, `subroutines/spec/validate-schema.md:95,171`. Audit error: the two template files state no number.
- W13 C4: BUG. Aim "a section is not blank" has one right answer. The inputs are wrong: a shape list that misses lines starting with `**` or a number (r), and a title-word skip (`.claude/hooks/validation/validate-body-blocks.ts:119-124`). Audit error: it only warns in the default profile (`.claude/hooks/infrastructure/validation-profile.ts:50`).
- W14 C5: REMOVE the keyword-proximity reject (`S/test-audit-backlink-portfolio/subroutines/validation/source-citation-check.md:96`, script copy `scripts/verify-validation-fixtures.py:130`). KEEP the four folklore strings and the placeholder strings, which are literal lists. Audit errors: 9 keywords, not 7. The script uses 120 characters where the doc says 12 words.
- W15 C7: split.
  - `.claude/workflow/scripts/check-variant-count-proofs.ts:376`: REMOVE. The next line already checks the requirement id.
  - `run-context-acceptance.ts:1285`: REMOVE the wording regex. The standing line says a driver never advances on model wording.
  - `check-context-acceptance.ts:490-491`: KEEP. They test declared keys in product files.
- W16 C8: FIXED. No shipped rule blocks: 0 hard-fail rows in the design rule table, 11 advisory rows in the humanizer table (r). Advisory numbers are already evidence.
- W17 C10: FIXED. None blocks (`.claude/hooks/posttool/posttool-core.ts:305-309` warns only, r). One exception rides S11: "40-80 words" (`S/_template/SKILL.md:11`, `S/meta-create-skill/kit/skill-template.md:6`, `S/meta-create-skill/SKILL.md:128`) is a sourceless count in S11's files.

## Leaves

Extensions, no new leaf:
- S1 gains W11 suffix pairing (same file, `candidate-binding.js`). Done: two unnumbered props that bind one price source pass. An unclaimed relation end still fails. Proof: own test.
- S2 gains W2 (same files). Done: a page using `data.a || data.b` passes `composition-coverage`. The H1 label line prints and does not fail. Two identical bodies from one source still fail.
- S3 gains W1 (same files). Done: the architecture gate has no component-count check. The 50% halt text is gone and the ratio still prints.
- S6 gains the `CAPTURE_MIN_CHARS` removal (S6 already owns `topic-facts.ts`). Done: a short 2xx capture supplies a fact whose excerpt is in it. A fact whose excerpt is absent still halts `TOPIC_FACTS_INVALID`.

New leaves, each owns files no other leaf edits:
- S7 satellite-research-counts (W7, W10). Owns `pool-smell.ts`, `build-pools.ts`, `build-providers.ts` and the smell call in `S/write-satellite-content/scripts/prepare-briefs.ts`. Sources: none. Blocked-by: none.
  - Done 1: a pool with a `top-N` phrase or a repeated phrase key builds. The hits and the share print for the pool research session. An exact duplicate still halts.
  - Done 2: provider discovery with no `--min-providers` in the handoff does not halt on a count. With the flag it halts as before.
  - Done 3: a group below 3 or 2 records builds and prints its count. Unproven: nothing mechanical then stops a one-record group.
- S8 homepage-spread-evidence (W4). Owns `check-homepage-directions.ts`, `check-design-instructions.ts` and the spread text in `units/network-plan.md`. Sources: none. Blocked-by: none.
  - Done 1: a directions file where one value covers every site passes the `homepage-directions-valid` gate, and the per-axis counts print at network-plan. Done 2: two sites with identical directions still fail.
- S9 ia-thin-band (W8). Owns `ia-plan.ts` and the thin key in `settings.yaml`. Sources: none. Blocked-by: none.
  - Done 1: a pair with a read under 3 competitors gets the band its shared-page count gives under the operator's bands. Done 2 (model choice): for a `model` pair the IA session decides merge or keep on the printed counts and records the reason where it already does (`S/arch-create-ia/subroutines/mapping/local-pages.md`). The reviewing seat reads it on a recording it already has. No paid call.
- S10 wireframe-punished-evidence (W9). Owns `wireframe-evidence.ts`, `assemble-wireframes.ts`, `verify-section-traceability.ts`, `wireframe-defaults.json`. Sources: none. Blocked-by: none.
  - Done 1: counts and `inconclusive` still print per topic. No script drops a lock or writes a ban from the share.
  - Done 2 (model choice): the finalize session decides each lock drop and ban on the counts. It records it in the waiver and prohibited-topics entries it already writes. The gate checks the entry names a real read and topic and has a reason, never the share.
  - Pitfall: the three wireframe recordings were refreshed today. If replay breaks, the leaf says so and buys no new recording. `serp-wireframe-e2e` (plan.synthesis) should land after S10, or it pays to record the old rule.
- S11 authoring-quotas (W12, W17). Owns the meta-create-skill, `_template`, `rules/meta.md` and meta-update-skill-subroutines files in W12. Sources: #674. Blocked-by: none.
  - Done 1: no authoring text states a minimum number of checks or a word count, and `INSUFFICIENT_VERIFICATION` is gone. Done 2: the authoring text tells the author to name a one-right-answer source for each script check, or leave the call to the model. Proof: the reviewing seat reads the text. No test pins its wording.
- S12 wording-match-removals (W13, W14, W15). Owns `validate-body-blocks.ts`, `source-citation-check.md`, `verify-validation-fixtures.py`, `check-variant-count-proofs.ts`, `run-context-acceptance.ts`. Sources: none. Blocked-by: none.
  - Done 1: a section whose only line starts with `**` or a number counts as filled, and a section with no body line is still reported. Proof: own test.
  - Done 2 (model choice): the citation checker decides whether a percentage range has a source and records it in its validation report. The script rejects only the literal lists.
  - Done 3: the committed variant-count recordings still pass without the word "conflict". The context driver's `heaviest-route` case passes on the structured answer. Unproven: the driver is a paid hand run, and the leaf does not run it.
- No leaf: W3, W5, W6, W16, and the KEEP parts of W2, W7, W8, W10, W11, W15.

## Open points for the door

- D1 W6 is where signposts W1 and W3 pull apart. A per-item operator stop is a proxy under W1. W3 keeps operator residue acceptance. I followed W3.
- D2 The brief's item list leaves out four sets of checks that W1 also covers. They need a verdict in the leaf that owns their files:
  - P3 checks 9, 11, 17, 24.
  - P4 checks 1, 4, 18 and the 200 KB cap.
  - P6 "one `data-section` per file".
  - P13's two caps.
- D3 Low confidence: W2 H1 rule, W7 patterns, W10 group minimums. Each has a framework-written reason on record but no operator words, outside standard or consumer.
