# Design: ranked-list-window

## Binding decisions, verbatim

From issues/chart/ranked-provider-lists/forks/ranked-data.md, Taken:

A's pick under full autopilot, 2026-11-04, not operator words.

- 1a. One derivation function in content-weaver-contract.ts, used by `validateDossierRanking` and `parseRanking`: when a custom criterion has no label, or its stored label is byte-equal to its own criterion string (the #528 shape baked into briefs), the label is the criterion's leading snake_case identifier with underscores as spaces (`treatment_menu_breadth: number of ...` gives "treatment menu breadth"); any other explicit label and the two Google labels are kept; a criterion with no identifier head still halts. `buildProviders` keeps requiring `label` on `operator_ranking`. Decided by signpost 2a: frozen dossiers repair with no client edit. Rejected 1b (hides the metric), 1c (a command where a reader fix exists). B accepts derivation but would not reinterpret a label equal to its criterion without an inspected example; taken because that equality is exactly the #528 artifact.
- 2b. No transform. The leaf states that a network holding pages that print the raw criterion re-enters at `content-review`, where content-verify refuses them and emits their repairs. Decided by 4a and removing over adding: the existing check decides. Accepted residual (B): a body carrying both the readable label and the raw criterion passes. Rejected 2a (a permanent legacy branch editing public copy outside the writer lane; URL and quote risk). B's standing preference for 2a if the refusal route is not proven: carried as a done-criterion.
- 3b. `page-kind-topn_list.md` and its repair contract drop "from rank 1" and the heading suffix: a ranked list is a contiguous run of `ranking.order` starting at any rank, numbered with its true ranks (`<ol start>` = first item's rank), and its introduction says which ranks it shows; on the planned top-N page the run still includes the client's item with its link. `rankedListItems` locates the list as the one `<ol>` whose items name providers of `ranking.order` (zero or more than one match halts `ranked_list_section_missing`); `assemble-page.ts` and `link-payload-core.ts` index items by rank minus the list's start. The archetype-templates repair line keeping the "ranked list" ending goes with it. Decided by 3a (remove the prescribed formula, never reorder) and the report's expected behavior. Rejected 3a-only (every list of four or more still opens identically, C). Stated limit: when the client earned rank 1 the planned page still opens at rank 1. Standing dissent (B): prefers rank-1 lists with free framing; accepts excerpts only with offset-aware indexing, carried as criteria.
- 4a. Two independent outcomes, no dependency. Both leaves carry both identities (one completion owner, the issue).

Corrections after the combined final-shape check and leaf review (slots/final-and-leaf-B.md, slots/final-and-leaf-C.md), A's, 2026-11-04, no new mechanism:
- 3b: the introduction states the displayed rank range in words ("third through fifth"), so rank scope needs no provider-fact citation from `assertNumberCoverage` (B S1). `page-kind-comparison.md` tables the same kind of run (any start, true ranks stated), with no check added for it (C S1). The locator is `rankedListItems(root, order)`; callers `assemble-page.ts` (brief `provider_context.ranking.order`), `link-payload-core.ts` (`rankRow.providers`) and `arch-plan-satellite-network/test/one-client-link-e2e-runner.ts` (dossier order), each selecting the client item by absolute rank minus the list start (B L1, C S2). Renderer bundles already emit `<ol start>` (markdown-it in 1.9.2; only `ol` CSS is breadcrumbs), so no renderer version (C S3).
- 2b: proven through the real content-verify entry, not a unit refusal (B L2, the carried dissent).

Signposts carried (issues/chart/ranked-provider-lists/forks/signposts.md, Taken): 2a reading-layer fix; 3a never fake difference, remove prescribed formulas, no new judge; 4a structured records decide; 5a framework code, instructions, schemas and framework fixtures only, never client `.spec`.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation here: bug fix, so the first criterion fails on the base and passes after; proofs run the real assembly and audit entry points on committed framework fixtures; writer instructions and checks share one rule (the instruction states the rule the check enforces); no model call, no outside call, no machinery.

## Leaf architecture

Owned surfaces:
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-topn_list.md`, `page-kind-comparison.md`, `repair-links.md`, `repair-paragraphs.md` (C);
- `.claude/skills/_shared/libraries/ranked-list.ts` `rankedListItems(root, order)` and its heading test (`test-audit-satellite-network/test/ranked-list.test.ts` `isRankedListHeading` block goes with the rule) (C);
- `.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts` `main` and its fixtures `test/fixtures/one-client-link-e2e/body-topn.md`, `body-topn-client.md`: supply the dossier order to the locator and select the client item by absolute rank minus the list start (B,C);
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` topn_list block (start check, client item index);
- `.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts` `evaluateClientLinkPlan` and `check-link-payload.md`;
- fixtures `two-geo-topn.body.md`, `best-tucson-hvac.body.md`, `write-satellite-content/test/fixtures/bodies/topn_list.body.md` and the existing tests where the proof cases land, chosen by the plan.

Consumers of the changed state: every caller of `rankedListItems` (assembly, link-payload audit, the one-client-link e2e runner); `assertClaimBindings` masks numbered-line prefixes only and `assertNumberCoverage` checks numeric prose, so the rank range is written in words (B); `verify-network.ts` heading floor reads body headings (free headings now count toward the cross-site floor like any other heading); the archetype-templates repair line on the "ranked list" ending is removed with this change.

Exclusions: binding decision 1a and 2b (owned by derived-criterion-label); no change to `build-providers.ts` ordering or criteria; no reorder, rotation or omission inside a run.

Open for the plan: where the shared provider-list locator lives so assembly and the audit cannot disagree. Renderer bundles already emit `<ol start>`; no renderer version is needed (C).
