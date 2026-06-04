# 04s Ideation-Stop Precondition

Status: verified from the merged `04s-pr-prompt-intake` implementation plan.

## Verified Surface

The `04s-pr-prompt-intake` implementation records a distinct `filled-prompt.md` surface, keeps the master prompt body and Phase 7 weights immutable, and carries anti-index steering through sanctioned variable fields. It also records that the dormant bounded overlay is pre-specified, delimited, evidence-gated at `05s`, and never written back to `.temp/pr-prompt.md` or `source-pr-prompt.md`.

## 05s Requirement

Before a live `pr-angle-review` run, the submitted prompt must carry a non-mutating instruction to run through Phase 7 scored ranking and halt before Phase 8 "Choose one winning campaign" and all drafting. If the submitted prompt cannot carry that appended instruction through the `filled-prompt.md` or overlay channel, reopen `04s`; do not mutate the master prompt body in this leaf.

## Evidence Consulted

- `issues/open/pr-blueprint-phasing/02-chatgpt-prompt-flow/04s-pr-prompt-intake/implementation/plan.md`
- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/filled-prompt.md`
