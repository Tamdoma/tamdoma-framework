# Design: writer-part-lists

## Binding decisions, verbatim

From issues/chart/sameness-contracts/forks/writer-skeleton.md, Taken. A's pick under autopilot 2026-11-02 (not operator words): 1a 2a 3a 4a 5a.

- Q1 · 1a: all 15 `subroutines/targeted/page-kind-*.md` lose `required_sections`, `optional_sections`, `body_link_host` and the "Cover these parts" part lists; each kind keeps its real duties as duties (topn_list ranked list under a heading ending "ranked list" and methodology note, comparison table and methodology note, topic_hub/topic_cluster children each linked once, contact and thank_you rules, no opening where the site describes itself, dilutor link count, sentinel 0 or 1, disclaimer pointer); `direction.section_intents` is the only outline. Delete `scripts/page-kind-parts.ts`, the `part_label_heading` finding and its mapping, and the `satellite.md` restore sentence. Reason: removes the mandate and its mirror instead of guarding it. Rejected: 1b three kinds only (C; mandate stays on 12 kinds); keep PART_LABELS as a ban (C,D; a vocabulary nobody is told any more).
- Q2 · 2a: no fixed host; one rule in `kit/quickref.md` `## Writing brief`: the client link never sits in a paragraph where the publisher describes itself or its method, and copy never presents the client as the one provider the site reads or recommends. No new check. Rejected: paragraph classifier (A,B,C,D), repointed fixed host (B,C).
- Q3 · 3a: `subroutines/phases/prep.md` Editorial direction states that `required_facts` are facts the site must carry, placed where relevant, never stock wording and never an instruction to repeat a disclosure on every page; an operator-required scope fact stays (B F1). Rejected: comparator extension (C; adds a comparison when the prep rule removes the cause), banned phrase list.
- Q4 · 4a: heading floor unchanged, no paraphrase detector (lock). Removing the restore rule (Q1) removes the known post-floor path. #530's uncovered part (why the floor did not fire on dr-v-wellness) stays open on GitHub. Rejected: rerun the floor after the review lane (D; new gate step without evidence).
- Q5 · 5a: new writes only; deterministic proofs; no paid recording, no grant. `(e-untouched)`'s expected refusal is updated with its reason, captured bytes untouched.
- Standing dissent: C on PART_LABELS and the required_facts comparator; D on the floor rerun.

Lock carried (issues/chart/archetype-templates/forks/heading-repeats.md Taken): identical heading text across sites is the deterministic `cross_site_heading_repeat` floor in `verify-network.ts`, unchanged here; the "ranked list" heading ending stays.

Exclusions: ranked-list order, client rank and the printed prefix belong to earned-rank (it edits the ranked-list duty in `page-kind-topn_list.md`, `page-kind-comparison.md` and `page-kind-provider_review.md`; this leaf removes only the part lists and host lines there, so rebase conflicts are textual). Ranking labels belong to ranking-label. Footer chrome belongs to footer-link-block. Frozen bodies of existing networks are not rewritten.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.

Interpretation: a removal of instructions and one refusal. No model call: the writer recording is asserted by subroutine marker, not template text, so template edits need no re-recording (fork Q5). Criterion 2 shows the removed refusal as one deliberate case in `assemble-page.test.ts` (a "## Who writes it" heading assembles clean) replacing the tests that asserted the refusal; their deletion reason is that the mandate they guarded is gone. Criterion 6 is the existing spine replay (`.claude/hooks/tests/client-voice-spine.test.ts`) with `(e-untouched)` and the satellite review replay updated from "refuses with part_label_heading" to the outcome real assembly now gives, without editing any captured byte. Instruction criteria (1, 3, 4, 5) are proven by reading the changed files in review; the existing agreement test `direction-instructions.test.ts` drops its part-label and `required_sections` assertions and keeps its other token checks. No new test machinery.

## Leaf architecture

Owned surfaces:
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-*.md` (15 kinds): remove the input lines and part lists; restate each kind's duties without part names; keep "direction.section_intents steers the section plan" and the reader-facing headings rule.
- `.claude/skills/write-satellite-content/scripts/page-kind-parts.ts`: deleted. `scripts/assemble-page.ts`: remove the `partLabelsFor` import and heading loop. `scripts/verify-network.ts`: remove the `part_label_heading` entry from the finding-to-gate map. `subroutines/targeted/repair-paragraphs.md`: remove the `part_label_heading` line.
- `.claude/skills/write-review-copy/subroutines/lanes/satellite.md` Input "Page job": drop the restore sentence.
- `.claude/skills/write-satellite-content/kit/quickref.md` `## Writing brief`: the client-link placement rule (stated once). `.claude/skills/write-satellite-batch/SKILL.md` page-unit step (line 74): "at the injected subroutine's host spot" becomes "where the writing brief's client-link rule allows"; the refusal for kinds that never host a body link stays; the stale pointer "(subroutines/phases/per-site.md step 3)" is dropped, since `subroutines/phases/` holds only prep, verify and finalize. (A,B,C,D)
- `.claude/skills/write-satellite-content/subroutines/phases/prep.md` Editorial direction: the required-facts rule.
- `.claude/workspaces/seo/satellite-network/schemas/page-kind-anatomies.schema.json` `$defs` page-kind anatomy: drop `required_sections`, `optional_sections` and `body_link_host`, with its example fixture `write-satellite-content/test/fixtures/page-kind-anatomies.example.json` and the schema case in `content-weaver-contract.test.ts`. No producer writes anatomy artifacts: the only readers are that test and `workflow/scripts/test-satellite-network-blueprint.ts`, which reads `page_kinds.required` (the kind list), unchanged. (A,C,D)
- Tests: `write-satellite-content/test/direction-instructions.test.ts`, `assemble-page.test.ts`, `content-weaver-contract.test.ts`, `.claude/hooks/tests/client-voice-spine.test.ts` `(e-untouched)` and the satellite review replay expectations, and the fixture READMEs that describe the refusal. (A,D)

Consumers of changed state:
- `content-weaver-contract.ts` `injectClientLink` and `assemble-page.ts` sentinel checks: count 0 or 1, replacement anywhere; unchanged, so moving the host needs no code.
- `content-weaver-contract.ts` `buildDryRunReport` `BODY_LINK_HOST_INFEASIBLE`: `noHostKinds` is a caller-supplied input with no non-test caller (only `test/batch-admission.test.ts`); it reads no template. Unchanged. (A,C,D)
- `editorial-direction.ts` `requireIntentsFor` and `check-editorial-direction.ts`: unchanged; they already make `section_intents` mandatory and distinct per site.
- `verify-network.ts` heading floor: unchanged.

Excluded: any new similarity check, rerunning verify after the review lane, rewriting frozen bodies, the `footer_line` binding.
