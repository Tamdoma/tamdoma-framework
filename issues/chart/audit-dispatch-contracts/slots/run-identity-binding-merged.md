# Merged notes: run-identity-binding (A = run-identity-binding-A.md, B = run-identity-binding-B.md)

## Q1 Who binds site_slug and run_id
- Handoff producer (orchestrator) binds before dispatch; setup stops minting run_id; later phases read the passed manifest and carry the same identity (A,B). Reason: admission substitutes only flat `handoff.inputs` `[key]` values and rejects unresolved ones, `subroutine-registry.ts:67`, `validate-handoff-schema.ts:327-337`; pretool-skill creates declared dirs at admission `pretool-skill.ts:309` (A,B).
- Derivation: one skill-owned deterministic resolver script the orchestrator runs (A); orchestrator applies the existing backlink normalization rules (B). Point of difference: script vs instructions.
- Representation: `seo/[site_slug]/backlink-pulls/[run_id]/...` fields (B); `[run_root]` (A). Both valid; B: a root must be derived from the same identity, never chosen separately, and stored-vs-derived root belongs to backlink-audit-run promotion-layout (B).
- Rejected: identity minted inside setup (A,B); parent dir or `/seo/` (A,B, operator lock); generic validator reading SEO manifests (B); free output-root input as authority (B).

## Q2 Retry (B)
- Explicit resume keeps the bound identity; a new audit gets a new identity; setup refuses to overwrite an existing manifest implicitly; admission mkdir is not a reservation (B).

## Q3 Missing-vocabulary template (B)
- `prep/target-resolution.md:55` writes `seo/<site-slug>/target-vocabulary.template.yaml` then HALTs; an exact run root cannot authorize it (B). A option: the pre-dispatch resolver checks vocabulary presence and writes the template before any dispatch, under lock 4a (A). Alternative: declare the exact template file as a second setup output (A,B).

## Q4 Technical SEO scope (B)
- Technical SEO writes a remotely named crawl folder `integrations/seo-spider/shared.ts:634-681`; renaming its placeholders to a handoff run_id would declare a path the writer does not use (B). Options: this chart only repairs its input contracts; or binds exact crawl-run paths too, which needs integration writer changes (B).

## Evidence
- Precedents: `[client_slug]` pre-bound in test-audit-journey-strategy `r0/record-intake.md:10,20` (B); write-destination inputs in dev-build-redirects `propose-map.md:11` (B); worker-side allocator `test-audit-design-impeccable/scripts/allocate-run-dir.ts:41` (B, not admission-safe).
- 17 backlink files use three run spellings `<run_id>`, `<timestamp>`, `<run_root>` (A).
- Completion re-resolves the same declarations and checks existence `deliverable-verification.ts:84-195` (B).

## Pitfalls
- Later phase mints another run: consumers read the manifest identity (A,B).
- Slug changes after binding: resolve once, reject manifest mismatch before writes (A,B).
- Fixture supplies inputs itself (LESSONS.md:108): real pretool-skill admission of a resolver-produced handoff (A); real route contracts with missing identity, fresh destination, mismatched manifest (B).
- Narrow dispatch is not commit ownership: stays in phase-lifecycle step-commit-ownership (A,B).

## Differences
- Script resolver (A) vs orchestrator instructions (B).
- `[run_root]` (A) vs `[site_slug]/[run_id]` (B).
