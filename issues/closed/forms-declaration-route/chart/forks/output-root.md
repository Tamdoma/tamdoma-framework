# How does forms.yaml get a writable declared root?

## Question
Q1: page-assembly-finalize writes forms.yaml under the workspace deliverables tree while its three declared outputs sit under the Astro project, and a handoff has one deliverable_dir. Split the merge into a `finalize/forms-declaration` route with its own single-root handoff, and wire that route into the five blueprints that run page-assembly finalize (A), or give handoffs multiple output roots and migrate parity, window and schema (B)?

### Carries
- handoff-schema.md:227-238: outputs are log_path plus one deliverable_dir; no authority from path inputs.
- LESSONS 2026-09-12: routed subroutine manifests replace the skill manifest, so inputs go on the subroutine.

## Findings
- (both) Only dual-root route found in 68 subroutines. Reporter's three-edit split passed handoff validation and wrote forms.yaml on a consumer.
- (B) The route must be dispatched: blueprints local-business-website:158, national-brand-website:154, ecommerce-website:154, advertising-landing-page:117 and _template.md:98 go finalize to render verification with no forms step; forms-config.md:79-82 and page-assembly.md:131 name finalize as the single writer.
- (both) Secondary: orchestrator-write BLOCK (validate-orchestrator-work.ts:246-256) can list active windows' handoff paths; never assert one owning route (B R5). A folds it into this leaf as a criterion.

## Taken
Operator 2026-09-18: "3a"
- A: `finalize/forms-declaration` route with its own single-root handoff, finalize returns form_entries, five blueprints gain the dispatch step, orchestrator-write block lists active windows' handoff paths. Reason: keeps one root per handoff. Foreclosed: multiple output roots per handoff.
