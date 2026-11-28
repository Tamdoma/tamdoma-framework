# Final shape proposal: office-page-choice (A's autopilot pick, one round)

The pick and its binding mechanisms are in /home/ivan/Work/infra/tamdoma/framework/issues/chart/office-page-choice/forks/office-pages-list.md, section `## Taken` (picks 1a, 2a, 3a, 4a). Corrections against the merged map (slots/map-merged.md), marked:

- [changed] Q3 reachability: the frozen-pages leak is reachable through the homepage term (B, C rebuttals). New mechanism: report.yaml and the IA take each read's pages from the current reads-plan.yaml.
- [new] group-terms.md keeps an existing groups.yaml that passes check-groups.ts (B rebuttal 5).
- [changed] `office_pages: []` kept as present-and-empty in plan.yaml, never omitted (B 3, C R5). `pins` stays required.
- [kept] Q1 overrides.yaml, C's 1b recorded as standing dissent.
- [kept] IA re-derivations in cityBand / suggestionsDue untouched; 3a removes their wrong input.

## Proposed split (one issue `office-page-choice`, sources Tamdoma/tamdoma-framework#882 on both leaves, no blocked-by)

1. `read-pages-from-plan`: `competition-reads.ts` `buildReport` writes each read's `pages` from the planned read; `ia-plan.ts` `readInputs` gives each loaded read the pages of its report entry. Proof: hand fixture where one saved read's frozen pages hold a page the current plan no longer has (and one where the plan adds a page): report.yaml and the IA's read pages follow the plan.
2. `office-pages-list`: `overrides.yaml` `office_pages` (optional, present-or-absent) read by `plan-keywords.ts` into `plan.yaml`; refusals (one distinct office city over all GBP offices, unknown or repeated service); `buildPhrases` filter; `planReads` cap over services with a page; `group-terms.md` reuse rule; docs (`local-offerings.md` example, `SKILL.md` Run Rules, `arch-create-ia/subroutines/mapping/local-pages.md`). Proof: Buffalo replay in `.claude/hooks/tests/ia-spine.test.ts` with a list (one listed service ranked past 10 at an office), absent list unchanged, `[]` hubs only, targeted `--office` merge keeps the subset, IA hand fixture passes `check-page-plan` without the dropped keys, refusals exit 1.

Both leaves are independent: each proof stands alone, and they only share a file.
