# Rebuttal: tie-rule, slot C (2026-11-19)

Evidence tiers: **[repo-verified, 2026-11-19]** (framework `main` `9a0712d9a`), **[chart-draft, 2026-11-19]** (sibling chart drafts), **[intake-report, 2026-11-19]** (`INTAKE.md`).

## Facts
- Minor precision on bullet 7 (`tie-rule-merged.md:13`): `local-area-facts.test.ts` replays **S6 (`06-s6-review`) only**, not S5 (`05-s5-write-1`); verified via `rg "05-s5-write-1|s5/pages|snapshots.*s5" .claude/hooks/tests/` returning zero hits **[repo-verified, 2026-11-19]**. S5 is still a committed recording whose outputs feed S6's `review/before/` and whose standalone trivia survives verbatim into `review/after/` (see Q5 below).

## Q1 Where the rule lives and which leaf carries it
Accept **1a** on the leaf choice and drop 1c: `ls issues/open/` confirms no `writers-write-full-unique-pages` leaf folder exists **[repo-verified, 2026-11-19]**, and `writer-follows-spec` is another door's unhanded chart, so neither folding (1b) nor `blocked-by` (1c) is valid.

One disagreement with 1a's stated cost (`tie-rule-merged.md:18`):
- 1a says *"Cost: the later #721/#722 rewrite of § 5 must keep it."* It omits **`write-review-copy/subroutines/lanes/website.md`**: `writers-write-full-unique-pages/design.md:35,43,86` (`T9`) rewrites `lanes/website.md` too **[chart-draft, 2026-11-19]**, so the preservation note must cover both `writer-brief.md` § 5 and `lanes/website.md` steps 8 and 12.

## Q2 What the rule says
One wording disagreement (`tie-rule-merged.md:25`):
- The merged text collapses the anti-fake-bridge guard into *"the tie adds no claim about the place beyond the row and records"*. Those are two separate defects. A decorative appositive (*"Serving Sanborn, renamed in 1866 after Ebenezer Sanborn, for bed bugs"*) adds **no** unrecorded claim about the place, yet still bolts standalone trivia onto the sentence. State both explicitly: (1) no unrecorded claim added, and (2) the fact must genuinely bear on the page's subject/service in that place — never a grammatical bridge tacking the service name onto a founding date or name origin.

## Q3 Review lane
none (accept 3a; preservation cost under `#722` T9 noted in Q1).

## Q4 Wireframe topic text (`assemble-wireframes.ts:281`)
Disagree with **4a** and with the cost framing of **4b** (`tie-rule-merged.md:34-35`):
1. **Fixes the defect at its framework producer (signpost 3a).** `assemble-wireframes.ts:281` (landed in `fd7453163`, documented at `arch-create-wireframe/kit/contracts.md:202`) appends `Local facts about ${page.area}, this page's own area` to `local-area`'s `required_topics` on every page with `area` **[repo-verified, 2026-11-19]**. `place-pages/forks/page-identity.md` Taken 2 explicitly built this topic to replace Buffalo's hand-written `overrides.yaml` topic **[chart-draft, 2026-11-19]**, which `INTAKE.md:42,58` named as a main cause of standalone town trivia **[intake-report, 2026-11-19]**. Under 4a, the framework's own generated section brief keeps asking for bare area facts and expects § 5 to veto the brief on every town page.
2. **Not a second copy of the rule.** Rewording `assemble-wireframes.ts:281` (e.g., `Local facts about ${page.area}, tied to this page's subject`) aligns the section prompt's ask with the lock; it does not restate § 5's truth, omission, or Handoff Notes rules.
3. **Deterministic, low-blast-radius change ($0).** Verified via `rg "this page's own area" .claude/`: one constant in `.claude/hooks/tests/ia-spine.test.ts:4451` (`AREA_TOPIC_END`), 3 `arch-create-wireframe/test/section-traceability/fixture-*/` briefs, and the script-assembled Buffalo briefs (`ia-spine/wireframes/buffalo/{run,first}/`), regenerated deterministically by `assemble-wireframes.ts` **[repo-verified, 2026-11-19]**.
4. **Operator overrides do not justify leaving the framework default wrong.** Operator topics are free text (`arch-create-wireframe/kit/contracts.md:298`) **[repo-verified, 2026-11-19]**, which is why § 5 still binds every topic — but on every new project without a custom `local-area` override, `assemble-wireframes.ts:281` is the only topic the writer receives.

Pick remains **4b** as its own deterministic ($0) leaf (signposts 3a, 4a, 5a).

## Q5 Proof and recordings
Partial concession on 5b, plus one sharp disagreement with **5a** (`tie-rule-merged.md:39-40`):
1. **Concede against a brand-new standalone proof capture.** Under `standing-design.md:11` (*"a choice never buys a paid call by itself, and the leaf states what stays unproven"*) **[repo-verified, 2026-11-19]** and `forks/seed-decision-724.md` (no `Done when` requiring a live run), C drops its earlier proposal for a new synthetic capture solely to watch the model make tie-in choices. The instruction leaf itself should need **$0 / no paid launch** and ship immediately with rendered-context checks plus an explicit unproven note.
2. **Disagree with 5a's claim that `local/recording` S5/S6 stay fresh and can rely on `place-pages` to refresh them.**
   - *Known-non-zero behavioral effect on disk:* `05-s5-write-1` and `06-s6-review` both consume `writer-brief.md` and `lanes/website.md` (`write-content/SKILL.md:74`, `write-review-copy/subroutines/lanes/website.md:10`), and their committed post-review output literally exhibits the forbidden standalone trivia left untouched by S6 review **[repo-verified, 2026-11-19]**:
     - `.claude/hooks/tests/fixtures/client-voice-spine/local/recording/review/after/service-pages/sports-injury.md:47` (*"Summit, which was first incorporated as Summit Township on March 23, 1869... Nokia Bell Labs..."*)
     - `.claude/hooks/tests/fixtures/client-voice-spine/local/recording/review/after/service-pages/post-surgical-rehab.md:43` (*"The New Providence settlement was first called 'Turkey' or 'Turkey Town'..."*)
     - `.claude/hooks/tests/fixtures/client-voice-spine/local/recording/review/after/location-pages/summit.md:50,56` (*"Beacon Hill"*, *"John Day's Bridge to Chatham"*)
   - *Rule conflict:* Under `standing-design.md:16` (*"A fresh call is made only when a model-facing input changed... an input whose effect on a model stage is unknown is investigated, never silently reused"*) and `forks/signposts.md:10` (4a: *"a model stage is re-recorded by one real run only when a leaf changes its model-facing input, under an operator-approved grant; deterministic work is split from re-record work so a refused paid launch parks only the re-record leaf"*), a narrow test (`local-area-facts.test.ts:79-86`) still passing does not make a recording whose output directly violates the new instruction fresh.
   - *Cross-door contradiction:* Relying on `place-pages`'s `area-facts-follow-the-place` S1–S7 recapture repeats the exact cross-door dependency Q1 rejected: `place-pages` is another door's unhanded chart, and if its recapture runs *before* this leaf lands, `local/recording` S5–S6 remain stale.
   - *Proposed fix:* Split per signpost 4a — (a) **instruction leaf ($0, ships now)** with rendered-context proof and explicit unproven note, plus (b) a **separate re-record leaf parked on an N1 grant** to re-record `local/recording` S5–S6 (`capture-local.ts --case local`), which can be closed as superseded if `place-pages`'s S1–S7 recapture actually lands *after* the instruction leaf is on `main`.

## Q6 Out of chart
none.
