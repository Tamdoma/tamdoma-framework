# Does the repo-path failure still exist at HEAD?

## Question
Q1: The report shows prep artifacts written to the wrong root (EACCES) and `website/dist` vs `dist` assets confusion. Reproduce at HEAD with a handoff in the documented repo-path form first and close if stale (A), or implement boundary normalization now on the report's evidence (B)?

### Carries
- `invoke-contract.md:124` promises marker-rooted and repo-relative forms and excludes native absolute paths. Keep that contract.
- readiness-semantics and registry-authority are parallel leaves, no dependency.

## Findings
- (B) `deploy-core.ts:123` reads the handoff, passes project_root to fs ops at `:1099/:1103`, config path `:1105`; `:287-293` computes output_dir relative to repo_subdirectory, halts at `:292`.
- (B) Drift: run-prep.ts is now a 5-line delegate; SKILL.md:60 already states output_dir is inside the repo clone and assets.directory is relative to repo_subdirectory. No EACCES reproduced at HEAD.
- Disagreements: none.

## Taken
Operator 2026-09-15: "3a".
- Reproduce at HEAD first. If it does not reproduce, the leaf closes with the reproduction record. If it does, normalize repo-path fields once at the deploy boundary (`deploy-core.ts:123`) and keep the handoff contract. Reason: the reported surfaces have already changed at HEAD, so a fix without reproduction targets stale code. Foreclosed: changing the handoff contract to accept absolute local paths.
