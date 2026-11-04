# Writer skeleton and heading repeats (#526, #530)

## Question

Q1: What replaces the fixed coverage-part lists ("Cover these parts", `required_sections`, `optional_sections`) in the home, about and topic_hub writer templates (`.claude/skills/write-satellite-content/subroutines/targeted/page-kind-{home,about,topic_hub}.md`) and their mirror `scripts/page-kind-parts.ts` `PART_LABELS`, so sibling sites stop sharing one section skeleton ("who writes it", the 6-part about order, "what we cover", "where to start", child list, next steps)? Which page kinds are in scope?

Q2: Where may the client link sit in home and about bodies, now that `body_link_host` names one fixed part ("who writes it", "the community connection")? How is "never in the paragraph where the publisher describes itself, and the client is not singled out as the one provider the site reads" enforced: writer instruction only, a deterministic check, or the model reviewer?

Q3: Required-fact convergence: all 5 sites' editorial direction carry "Say that the page is general education and not medical advice", and "general education" appears on 85 of about 90 pages. Does this need a change (prep, `check-editorial-direction.ts`, disclaimer instruction), or is it the disclaimer rule working as designed?

Q4: Heading repeats (#530): why did the existing deterministic `cross_site_heading_repeat` floor (`scripts/verify-network.ts`) not fire on exact repeats such as "What we cover" on 6 sites, and do paraphrases of one slot ("Where to begin"/"Where to start") need a check once the fixed slots are gone?

Q5: Existing stock and proof cost: do these leaves repair frozen bodies of already-written networks, or only new writes? Do the template changes force a paid re-recording of writer sessions under a grant, or can every done-criterion be proven deterministically?

### Carries

- Split: issues/chart/fixture-clock/forks/split.md Taken (this chart; leaves per surface).
- Opening map: issues/chart/fixture-clock/slots/map-merged.md section "4 sameness-contracts" and Cross-cutting R1-R3 (remove the mandate, keep the judges; state new vs frozen output).
- Lock: issues/chart/archetype-templates/forks/heading-repeats.md Taken (2026-10-29, A under autopilot): identical heading text across sites is the deterministic `cross_site_heading_repeat` floor routed to `paragraphs` repair; no paraphrase detector; the "ranked list" heading ending stays.
- Lock: issues/chart/archetype-templates/forks/archetype-templates.md Taken Q2 correction (judge scope not widened).
- Related: issues/chart/satellite-page-structure/forks/writer-recordings.md (writer recordings under a grant, 2026-10-21).
- Operator words: INTAKE.md "Source: operator door pane wA:pMT 2026-11-02T18:26:29Z" (systems thinking, remove rather than add).

## Findings

- Exchange: blind notes slots/notes-B.md, notes-C.md, notes-D.md; merged slots/notes-merged.md; rebuttals slots/rebuttal-B.md, rebuttal-C.md, rebuttal-D.md (2026-11-02). Corrections X1-X3 in the merged file.

- better-than-training, 2026-11-02: part names are read only by `write-satellite-content/scripts/page-kind-parts.ts` `PART_LABELS` -> `assemble-page.ts` `part_label_heading` (banned heading) and `test/direction-instructions.test.ts` (labels and `required_sections` token in each template). No code checks parts are present; no code reads `body_link_host` (A,B,C,D).
- `write-review-copy/subroutines/lanes/satellite.md` Input: "A `required_sections` entry the body lacks is a brief miss: restore it as its own section." The review lane runs in network-rendered-review, after content-verify, and does not rerun `verify-network.ts` (B,D; A confirmed in `satellite-network-v2.md` order).
- The review lane's Rule input is `write-satellite-content/kit/quickref.md` `## Writing brief`, the same brief the writer reads, so one rule reaches both (A).
- `check-editorial-direction.ts` `main` compares `section_intents` only; `prepare-briefs.ts` copies every site `required_fact` into each page brief; "general education" is in no source file (A,B,C,D).
- The heading floor (`verify-network.ts` `headingRepeatFindings`, commit 0c971d4f98) is in release 521ffe4a; it runs in content-verify only, when affected sites exist (A,B,C,D). Cause of the dr-v-wellness miss unproven: the consumer's default branch holds no network folder (gh api tree, 2026-11-02).
- Spine recording `.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/` is asserted by subroutine marker, not template text; `(e-compat)` stays green when mandates are removed; `(e-untouched)` expects `part_label_heading` on the old capture (B,C,D).
- Rebuttal B F1 (adopted): scope facts the operator requires stay; the fix is no stock wording and no automatic per-page repeat. Rebuttal C 1, 2 (not adopted): keep PART_LABELS; extend the comparator to required_facts.

## Taken

A's pick under autopilot, 2026-11-02 (not operator words): 1a 2a 3a 4a 5a.

- Q1 · 1a: all 15 `subroutines/targeted/page-kind-*.md` lose `required_sections`, `optional_sections`, `body_link_host` and the "Cover these parts" part lists; each kind keeps its real duties as duties (topn_list ranked list under a heading ending "ranked list" and methodology note, comparison table and methodology note, topic_hub/topic_cluster children each linked once, contact and thank_you rules, no opening where the site describes itself, dilutor link count, sentinel 0 or 1, disclaimer pointer); `direction.section_intents` is the only outline. Delete `scripts/page-kind-parts.ts`, the `part_label_heading` finding and its mapping, and the `satellite.md` restore sentence. Reason: removes the mandate and its mirror instead of guarding it. Rejected: 1b three kinds only (C; mandate stays on 12 kinds); keep PART_LABELS as a ban (C,D; a vocabulary nobody is told any more).
- Q2 · 2a: no fixed host; one rule in `kit/quickref.md` `## Writing brief`: the client link never sits in a paragraph where the publisher describes itself or its method, and copy never presents the client as the one provider the site reads or recommends. No new check. Rejected: paragraph classifier (A,B,C,D), repointed fixed host (B,C).
- Q3 · 3a: `subroutines/phases/prep.md` Editorial direction states that `required_facts` are facts the site must carry, placed where relevant, never stock wording and never an instruction to repeat a disclosure on every page; an operator-required scope fact stays (B F1). Rejected: comparator extension (C; adds a comparison when the prep rule removes the cause), banned phrase list.
- Q4 · 4a: heading floor unchanged, no paraphrase detector (lock). Removing the restore rule (Q1) removes the known post-floor path. #530's uncovered part (why the floor did not fire on dr-v-wellness) stays open on GitHub. Rejected: rerun the floor after the review lane (D; new gate step without evidence).
- Q5 · 5a: new writes only; deterministic proofs; no paid recording, no grant. `(e-untouched)`'s expected refusal is updated with its reason, captured bytes untouched.
- Standing dissent: C on PART_LABELS and the required_facts comparator; D on the floor rerun.
