# Design: brief-direction-kinds

## Binding decisions, verbatim

Copied from the chart `issues/chart/satellite-content-gaps/`. A's picks are A's under the operator's Full autopilot words (2026-12-03), never operator words.

### Signposts (forks/signposts.md, Taken, with the picked options verbatim)

A's picks under Full autopilot (signposts: A), 2026-12-03. Not operator words. 1a 2a 3a 4a 5a 6a 7a.

- 1a (recommended) Fix the earliest producer so it stops emitting what the page may not say. Add a downstream check only as a deterministic floor over evidence verify already records (#1007). Never add a new model veto layer or a growing list of prompt clauses. Steers: #1004, #1006, #1007, #1008, #1009.
- 5a (recommended) No migration layer. Fixes apply on the next run or rewrite. A fix supersedes the consumer's local edit in function so framework:update can overwrite it. Existing persona ids and shipped windows are not invalidated. Steers: #1002, #1004, #1006, #1008.
- 7a (recommended) Carry 1a (chart a report only when current destination source still has the defect, since every report cites an installed consumer copy at an older release), 2a (narrow blocking to deterministic invariants), 5a (fix in the owning repo, no wrapper), 6a (delete legacy surfaces with no live caller) and 7a (#795, #809-#811, #848, #855, #856, #858 stay on N5-N9). Drop 3 and 4 as spent. Steers: which reports close on inspection and chart count.

Exclusions: 2a, 3a, 4a and 6a do not apply to this leaf.

### Content gaps (forks/content-gaps.md, Taken)

A's picks under Full autopilot, 2026-12-03. Not operator words.

#### Q1 · 1a

thank_you and contact briefs carry no `direction` block. They join the existing `dilutor_choice` skip (`page-brief.ts:153`). One exported kind set in `editorial-direction.ts` feeds prep.md's Editorial direction step (no intents asked for these kinds), the gate's missing-kind loop and cross-site collision loop (both skip the set), `page-brief.ts`, and `projectDirectionPages` (`prepare-briefs.ts:611-619`, including its sitemap seed) so required-fact landability ignores these pages. Stored entries for these kinds stay schema-valid and unread (no migration, signpost 5a). `page-kind-thank_you.md` and `page-kind-contact.md` drop the `direction.section_intents` splice line and the section-plan and precedence sentence. `kit/quickref.md:34`, `verification-gates.json:23` and `write-review-copy/subroutines/lanes/satellite.md:11` change in the same diff. Tests that pin direction on every brief, the `direction.` token in every page-kind file or the contact byte baselines are updated as false expectations with reasons.

Reason: both kinds pin their content and forbid saying what happens to a message; the consumer files show the free intents asking for exactly that on both kinds (signpost 1a). Removing the block reuses an existing branch and keeps the brief schema strict (B). Rejected: 1b section_intents-only (loosens the brief schema for all 15 kinds); 1c thank_you only (contact defect observed); precedence line (stored contradiction stays). Dissent: none standing.

Exclusions: the other two questions of forks/content-gaps.md belong to their own leaves (brief-direction-kinds, identity-text-truth, within-site-heading-floor) and do not apply here.

### Standing design

Installed path: /home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md

Interpretation: a bug fix in scripts and instructions with no outside call. The cheapest sufficient proof is the existing satellite content suite (`bun run test:satellite-content`, in the merge verify, not in `checks`) with its fixture networks and `runPrep` harness: criterion 1 is the red-first reproduction (the gate refuses on the base), criterion 2 covers the legacy stored shape seen in the consumer files, criterion 3 the landability path, criterion 4 through the existing instructions agreement test (`test/direction-instructions.test.ts`), which reads the set from `editorial-direction.ts` rather than a copied list (writer and checker share one rule definition). (A,B,C) No browser, live or paid run, no new machinery. Rewritten tests are false expectations with reasons.

## Leaf architecture

Owned surfaces (all under `.claude/skills/`):
- `write-satellite-content/scripts/editorial-direction.ts`: exported kind set (name chosen by the plan), used by every reader below. `DIRECTION_SCHEMA` is unchanged, so stored entries for the set stay valid.
- `write-satellite-content/scripts/page-brief.ts`: the `direction` skip tests the set instead of `dilutor_choice` alone.
- `write-satellite-content/scripts/check-editorial-direction.ts`: `loadSiteDirection`'s missing-kind loop and `main`'s cross-site collision loop skip kinds in the set.
- `write-satellite-content/scripts/prepare-briefs.ts`: `projectDirectionPages` excludes the set in its sitemap seed and its resolution loop (today only `dilutor_choice` in the loop, B final check), so `plannedDirectionPages` callers (the gate's `requiredFactDiagnostics` and prep) ignore these pages.
- `write-satellite-content/subroutines/phases/prep.md` Editorial direction step; `subroutines/targeted/page-kind-thank_you.md` and `page-kind-contact.md` (splice line, section-plan and precedence sentence removed; the forbidden-claim paragraphs stay); `kit/quickref.md` direction line; `verification-gates.json` `editorial-direction-complete` description; `write-review-copy/subroutines/lanes/satellite.md` direction mention; `subroutines/targeted/repair-paragraphs.md`, whose sentence that repair prose follows the brief's `direction` is reworded for briefs that carry none. (A,B)
- Tests under `write-satellite-content/test/`: `direction-gate.test.ts`, `direction-instructions.test.ts` (today it requires the `direction.` token in every page-kind file), `prepare-briefs.test.ts` (expects `direction` on every brief), `direction-fixture.ts`, and the byte baselines `test/fixtures/page-brief-baseline/site-1/contact.json` and `site-3/contact.json`. Each changed expectation is a false expectation with its reason in the diff.

Changed state and its consumers:
- Briefs of the set carry no `direction`. Consumers: the writer (`page-kind-*.md` for these kinds read only `editorial_identity` and `entity_intake` after the change); the brief schema `data/page-brief.schema.json` (top-level `direction` is already optional); `verify-network.ts` `repairBrief`, which builds repair briefs through the same `page-brief.ts` branch and validates them against that schema, so contact and thank-you repair briefs also carry none (C); the paragraphs repair writer (`repair-paragraphs.md`, owned above) (B). `assemble-page.ts` reads no brief `direction` (its `direction` is a ranking sort field) (B). `prepare-briefs.ts` calls `projectDirectionPages` directly as well as through `plannedDirectionPages` (C).
- Direction files no longer need entries for the set. Consumer: `editorial-direction.ts` `requireIntentsFor`, which is only reached for kinds outside the set after the change.

Exclusions: the other 13 page kinds keep free intents and the precedence sentence (C's question about narrowing it is recorded, not taken). No migration of stored direction files (signpost 5a). No keyword check on intent text. Open for the plan: `dilutor_choice` joins the set's other readers (gate loops, `projectDirectionPages` seed); confirm whether a `dilutor_choice` page can appear in a sitemap and keep today's gate behavior for it. (A)
