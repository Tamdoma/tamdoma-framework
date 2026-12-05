# Design: identity-text-truth

## Binding decisions, verbatim

Copied from the chart `issues/chart/satellite-content-gaps/`. A's picks are A's under the operator's Full autopilot words (2026-12-03), never operator words.

### Signposts (forks/signposts.md, Taken, with the picked options verbatim)

A's picks under Full autopilot (signposts: A), 2026-12-03. Not operator words. 1a 2a 3a 4a 5a 6a 7a.

- 1a (recommended) Fix the earliest producer so it stops emitting what the page may not say. Add a downstream check only as a deterministic floor over evidence verify already records (#1007). Never add a new model veto layer or a growing list of prompt clauses. Steers: #1004, #1006, #1007, #1008, #1009.
- 2a (recommended) Truth and the client printed inside its ranked list are hard rules. Variety yields: a smaller identity pool, or a repeated window, is accepted. A withdrawn dilutor with no replacement drops out through the existing repair lane and the page ships with one link fewer. Steers: #1003, #1006, #1008.
- 5a (recommended) No migration layer. Fixes apply on the next run or rewrite. A fix supersedes the consumer's local edit in function so framework:update can overwrite it. Existing persona ids and shipped windows are not invalidated. Steers: #1002, #1004, #1006, #1008.
- 7a (recommended) Carry 1a (chart a report only when current destination source still has the defect, since every report cites an installed consumer copy at an older release), 2a (narrow blocking to deterministic invariants), 5a (fix in the owning repo, no wrapper), 6a (delete legacy surfaces with no live caller) and 7a (#795, #809-#811, #848, #855, #856, #858 stay on N5-N9). Drop 3 and 4 as spent. Steers: which reports close on inspection and chart count.

Exclusions: 3a, 4a and 6a do not apply to this leaf.

### Content gaps (forks/content-gaps.md, Taken)

A's picks under Full autopilot, 2026-12-03. Not operator words.

#### Q2 · 2a

One rule over every identity field a page states (`site_reason`, `topic_focus`, `research_method`, `voice`): the text says how the site treats the sources it cites and names no kind of source, record or figure the site would have to show. Subject matter such as cost or pricing stays allowed; promised evidence (price ranges, fee schedules, complaint records, documented cases, line-item breakdowns, "shows its math") goes. All 20 ids keep their order; only text in `arch-define-entity/data/editorial-identities.json` changes. The rule is written once in `arch-define-entity/SKILL.md` Purpose, where the pool is described. The implementer records a verdict and reason per id and field in the implementation report; the reviewing seat reads it; no word-match or similarity test. Existing pins stay green: `BANNED_PATTERNS`, `selection_ids_pinned_across_rewrite`, `site_reason frames`; fixture copies at `select-identity.test.ts:74-75` are updated. Deployed snapshot personas keep their old text (signpost 5a), stated in the leaf as a limit.

Reason: a citation records no source kind, so no named kind is known true when the identity is drawn; the consumer files show `site_reason` and `topic_focus` producing intents like "price the answer", so a method-only rewrite leaves the producer (signposts 1a, 2a). Rejected: 2b method only; 2c a fixed id set; dropping the statement from pages; retiring the field; a draw that reads citations; deleting ids. Dissent: none standing (B would leave `voice` to the reviewer unless it names a record, which the rule already covers).

Exclusions: the other two questions of forks/content-gaps.md belong to their own leaves (brief-direction-kinds, identity-text-truth, within-site-heading-floor) and do not apply here.

### Standing design

Installed path: /home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md

Interpretation: which field breaks the rule is a model's choice, so it takes no test: the implementer decides, records each verdict and reason in the implementation report, and the reviewing seat reads it (model-choice line). What is mechanical is the draw staying unchanged and the existing pool content checks passing; the existing entity-identity suite proves both (`bun run test:entity-identity`: the selection pin `selection_ids_pinned_across_rewrite` passes untouched, `BANNED_PATTERNS` and `site_reason frames` pass on the new texts). (A,C) No new test, no machinery, no live or paid run.

## Leaf architecture

Owned surfaces (all under `.claude/skills/arch-define-entity/`):
- `data/editorial-identities.json`: text of the four fields per record; ids, order and record count (20) unchanged.
- `SKILL.md` Purpose: one statement of the rule.
- `test/select-identity.test.ts`: the `validPersona` fixture copies ed-03's `topic_focus` and `research_method` (B, C final checks); they are fixture literals and are updated to ed-03's new texts (B: nothing compares them to the pool). The only test literals copying pool text are `select-identity.test.ts:74-75` (C). Old pool text also sits in recorded brief fixtures under `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/briefs/`; they are recorded data and stay as they are (B).
- Wording constraints on the new texts: `BANNED_PATTERNS` refuses `writer`, `team`, `editors`, `patient` and any digit in every field, and `site_reason frames` refuses two records sharing their first three normalized words and any record opening with "This site" (`select-identity.test.ts`). The rule's natural phrasing ("what the writer does") cannot be copied into a text. (A,B)

Changed state and its consumers:
- New draws carry the new texts. Consumers: `generate-persona.ts` (`selectEditorialIdentity` copies the record into `persona.json`), `page-brief.ts` (copies `editorial_identity` into every brief), prep's editorial direction authoring (reads `persona.json`), and the page-kind files that state the fields (`page-kind-about.md`, `page-kind-home.md`, contact, thank_you). None parses the text, so no code changes.
- Deployed personas: `network-plan.ts` deployed-persona-keep stages a snapshot-covered site's persona from its snapshot, so those sites keep old text (signpost 5a).

Exclusions: no change to persona or brief schemas, no new field, no test that matches words or scores similarity on the texts (standing design model-choice line), no change to the draw, no retrofit of deployed personas.
