# Run identity binding

## Question
Q1. Who binds `site_slug` and the generated `run_id` before dispatch, so output parity can resolve exact per-run paths: the handoff producer, or an explicit supported output-root input?

Q2. On retry, does setup resume the bound run or start a fresh one?
Q3. Where does the missing-vocabulary template go when setup may write only inside its exact run folder?
Q4. Does this chart bind technical SEO's crawl-run folder, or only repair its phase input contracts?

### Carries
- Operator 2026-10-12: "go with your recommendations first. I want the biggest impact changes first."
- [systemic structure](../../shared-contracts/forks/systemic-structure.md) Taken 2a (writer outputs paired with readers on one shared schema, checked before merge), 3a (fakes of pinned outside tools replay recorded real answers; what a recording cannot prove gets a real test at its owning chart), 4a (check what exists outside the route before any real change)
- [handoff-contract-gaps](../../handoff-contract-gaps/CHART.md) handed off, owns different resolved contracts (B)
- [backlink-audit-run](../../backlink-audit-run/CHART.md) needs this route working before its live proofs

## Findings
- `handoff` declared as required input: technical-seo `whole-skill-{setup,crawl,planning,validation}.md:8`, backlink `whole-skill-{setup,pull,analysis,review}.md:10-11`, meta-create-skill `whole-skill-default.md:8`; 9 files in 3 skills (A,B).
- Validator reads `inputs[input.key]` `.claude/hooks/validation/validate-handoff-schema.ts:995`, message at `:1000-1006`; block via `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts:79-82` (A,B).
- Reproduced: real `resolveEffectiveInputManifest` requires `["handoff"]` (technical-seo) and `["handoff","target_url"]` (backlink); real template helper left `seo/<site-slug>/backlink-pulls/<run_id>/` unchanged while `[key]` resolved (B, E3).
- Resolver substitutes square brackets only `.claude/hooks/infrastructure/subroutine-registry.ts:67-73`; output parity `validate-handoff-schema.ts:296`, `:327`, `:379` (A,B).
- A second placeholder language would widen the fix without a new requirement (B).
- Fork exchange 2026-10-12: [A](../slots/run-identity-binding-A.md), [B](../slots/run-identity-binding-B.md), [merged](../slots/run-identity-binding-merged.md), [B rebuttal](../slots/run-identity-binding-rebuttal-B.md). B accepts a skill-owned resolver script as the single derivation (rebuttal D1); a sibling template declared as a second setup output fails coverage and becomes an unconditional completion obligation (rebuttal D2, `validate-handoff-schema.ts:364`, `deliverable-verification.ts:96`, `:288`).

## Taken
2026-10-12, operator: "1a, 2a, 3a, 4a" (after a simplified restatement requested with "Elid").

1. 1a: a deterministic resolver script owned by test-audit-backlink-portfolio derives `site_slug` from the target URL (existing backlink normalization plus accepted override) and mints `run_id`; the orchestrator runs it before the setup dispatch and writes both into `handoff.inputs`. Per-run outputs_written use `seo/[site_slug]/backlink-pulls/[run_id]/...`; every `<site-slug>`, `<run_id>`, `<timestamp>`, `<run_root>` spelling goes. Setup stops minting run_id and records the bound identity in the manifest; pull, analysis and review handoffs carry the same identity read from the passed manifest. Reason: admission substitutes only flat `[key]` handoff inputs and refuses unresolved ones; one script is the only derivation, so it cannot drift. Foreclosed: 1b orchestrator applying prose rules; identity minted inside setup; a parent-directory or `/seo/` declaration; a separately chosen output root.
2. 2a: explicit resume keeps the bound identity; a new audit gets a new identity; setup refuses to overwrite an existing manifest unless resume is explicit. Reason: protects paid pull data. Foreclosed: 2b fresh run on every retry.
3. 3a: the resolver checks vocabulary presence before dispatch; when `target-vocabulary.yaml` is missing it stops before any dispatch, prints the exact path and the template text, and writes no file. Reason: no new write authority. Foreclosed: 3b resolver writes the template; declaring the template as a second setup output.
4. 4a: this chart only removes the nested `inputs.handoff` declaration from technical SEO's four phases (and meta-create-skill's default phase); binding technical SEO's crawl-run folder moves to seo-crawl-evidence. Reason: fastest unblock of both audits. Foreclosed: 4b binding the crawl folder here.
