# Design: sourced-name-allowlist

## Binding decisions, verbatim

From issues/chart/satellite-name-checks/forks/sourced-names.md, Taken (A's pick under autopilot, 2026-10-21):

- Q1: one shared helper in content-weaver-contract.ts extracts the checker's run shape from sourced text: each provider fact `claim` of the geography and the ranking label. Shorter contiguous forms of two or more tokens inside a run pass ("Dr. Vaidehi Patel" and "Vaidehi Patel" from "Dr. Vaidehi Patel, MD"); punctuation handling is the plan's, proven by the done-criteria. Scope is the geography, as the builder already is. `buildReviewProperNounAllowlist` adds the helper's output, so prep and verify agree. Reason: one rule, only sourced text, works on existing dossiers. Rejected: whole claims (fail #319), declared names field (research and schema change plus re-research), methodology-paragraph exemption (lets invented names in), per-page-subject scope (narrower than today's builder for no reported failure).
- Q2: assembly allows the helper's output over `brief.provider_context` in addition to `brief.proper_noun_allowlist`; writer text (write-satellite-content/SKILL.md proper-noun paragraph, kit/quickref.md, page-kind templates that limit names to the allowlist) states that names in the brief's provider facts and ranking label are allowed. Reason: prep and repair briefs already carry `provider_context`, so in-flight networks pass without re-prep or an operator-run script, and the writer is told the same rule. Rejected: refresh script and third leaf (new surface, networks stay broken until someone runs it); assembly rebuilding from network inputs (new lookup contract).
- Binding proof: an unrelated two-token name still fails in both checkers; a pre-fix brief (no label, old baked list) naming a fact person assembles.
- Standing dissent: B keeps that a passing old-body assembly is not proof the writer was allowed to write the name; answered by the writer-text change, not by a refresh.

From issues/chart/satellite-name-checks/forks/criterion-label.md, Taken: the label is read only through criterion-label's parse function; the two checker implementations are not unified (C: one throws per body, the other names the paragraph), and this leaf changes only allowlist inputs and the shared helper.

Excluded here (owner criterion-label): the label field, its producer and schemas, and the methodology check.

/home/ivan/.akrogon/releases/92dddada7b2d0a1b37fcb3b1bce9993d535bb62b/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: proof is bun:test cases beside content-weaver-contract.ts, assemble-page.ts and verify-network.ts, run by the repo's `checks`, at the exported-function or script boundary. The negative case (criterion 2) is a done-criterion, not an afterthought, and runs in both checkers. Criterion 4 uses a brief file in the pre-fix shape written by the test (a committed or test-built JSON), never one produced by the new prepare-briefs. Writer and checker share one rule: the writer text states the same allowed sources the helper reads, with no second code copy. Criterion 5 is checked by reading the diff in review. No model or outside call.

## Leaf architecture

Owned surfaces:

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`: the exported extraction helper (name is the plan's); `buildReviewProperNounAllowlist` adds its output for every fact claim of the geography and the parsed ranking label.
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts`: where `unknownProperNoun` is called with `brief.proper_noun_allowlist`, the list is extended with the helper's output over `brief.provider_context` (when non-null); `unknownProperNoun`'s rule is not changed.
- Writer text: write-satellite-content/SKILL.md proper-noun paragraph, kit/quickref.md, the page-kind templates under subroutines/targeted/ that limit names to `proper_noun_allowlist`, and the `unknown_proper_noun` and closing allowlist lines of repair-links.md, repair-paragraphs.md and repair-review.md (criterion-label owns only their `methodology_note_missing` line). (B,C)

Consumers that rely on the changed state:

- `prepare-briefs.ts` `siteInputs` bakes the larger list into new briefs for all page kinds on a dossier geography; the allowlist grows only by runs from that geography's sourced text.
- `verify-network.ts` `loadSite` rebuilds the site allowlist with the same builder, and `buildPageProperNounAllowlist` unions page-subject entries as today. `repairBrief` spreads the prep brief's old list; criterion-label replaces its `provider_context` with the loaded geography, and assembly's union over `provider_context` covers the fact names.
- `runReviewPageChecks` passes `ctx.allowlist` from verify; assembly does not call its proper-noun leg.
- Open for the plan: how the helper splits a run at punctuation and enumerates shorter forms so criterion 1 passes and criterion 2 still fails; on a pre-fix brief, `provider_context.ranking` has no label, so assembly reads the label through criterion-label's parse function before extracting its runs.

Exclusions: unifying the two checker implementations; changing link stripping; per-page-subject scoping; dev-render-satellite; any path under `issues/`.
