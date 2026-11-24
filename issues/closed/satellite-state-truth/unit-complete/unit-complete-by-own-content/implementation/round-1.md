# Implement round 1 — unit-complete-by-own-content

Head: `7188b443f0` on leaf branch `unit-complete-by-own-content`.

## Units

- U1 `16fe07953a` — `.claude/skills/_shared/libraries/page-evidence.ts` (checkPageEvidence, isSatellitePageUnit, unitSlug). Worker smoke-tested all reason shapes.
- U2 `9488b99078` + repair `7188b443f0` — unit-outcomes: evidence_path hashed into artifact_revision for satellite page units, domainCheck runs the shared check. Worker caught one real defect A fixed: declared evidence_path needed resolveDeclaredPath (repo-relative spellings resolved at cwd otherwise).
- U3 `8e0c4ae81d` — finalize preflight through checkPageEvidence; halt lines gain `(reasons)`; generation_missing remedy now points at assemble-page.ts.
- U4 `f212b063bb` — verify checkPage: five inline blocks → one shared call; per-leg stale details replace the merged `evidence,manifest` form.

## Worker mismatches — all test-side, resolved by A

1. choice-1 seed aliased evidence_path onto its own artifact → distinct evidence file (aace2a582f).
2. finalize writeEvidence lacked schema-required claim_bindings → added (aace2a582f).
3. verify-network: two assertions pinned merged `evidence,manifest` detail; T3b never staled manifest judgmentsHash → corrected (aace2a582f).
4. U1-reported: T1 declared `path` absolute; unitPathOf resolves output_dir-relative → corrected (39bb4ef166).
5. expected-work kind-missing test: page overwrite must precede writeEvidence now that preflight hashes the live page → reordered (8dba3bc2e).

## Kept checks (implementation/)

- impl-t1-green2 0 · impl-t2-green 0 · impl-t3-green 0 · impl-prep-briefs2 0 · impl-expected-work2 0 · impl-typecheck 0 · impl-hooks-typecheck 0 · impl-cheap 0
- Baseline re-recorded once (7188b443f0): unit-outcomes.json gains evidence_path keys only.

## Known limitations (unchanged from plan)

- Nested slugs (`contact/thank-you`) are schema-invalid evidence → evidence_missing; file-stem skip in finalize keeps them out of scope (D4).
- `evidence_missing` conflates absent/unreadable/schema-invalid by design (D1).
