# Implementation report: extension-routes

Base: `debdc6494c03d745c040ae63c22228400b524bb5` · Head: `0498c5c5c` · Mode: delegated (4 workers, 3 waves)

## Commits (lane order)

| Commit | Unit | What |
|---|---|---|
| `353a2281e` | U3 | Six redirect-continuity phases `subroutines:`→`route:`; fixture manifest drops both `subroutines` keys, review phase gains `route: invariant-adherence`; new routes `build-verify` (dev-build-astro), `redirect-inventory` (test-audit-technical-seo), `proposal`/`review-and-freeze`/`emission` (dev-build-redirects); sitemap note copied into `phases/build-verify.md` |
| `2a078567f` | U4 | Docs: extension-composition.md, extensions.md, fixture-extension-proof/extension.md, meta-create-extension (4 files) stop offering contribution `subroutines`; only structural `route:` resolution + `inputs` merge remain |
| `d9969e62b` | U2+U1 (merged, see plan Implementation notes) | `reject: true` schema rule wired through `ExtensionSchemaFieldRules`/`validateArrayItems`; `ExtensionContribution.subroutines` + coercion removed; obsolete merge-dup and contribution-subroutine checks deleted; 5 fixture manifests cleaned, 3 `fail-merge-subroutine-*` trees deleted, new `fail-subroutines-key` fixture |
| `0498c5c5c` | U5 | One inject-context test: `fixture-evidence-review` prints `verify/invariant-adherence`, not `verify/render-coverage` |

## Done-criteria → evidence

1. Rejection naming extension/phase/key — `bun test ./.claude/hooks/tests/extension-verify-gates.test.ts` (17/17). `fail-subroutines-key` findings: `phases[0].subroutines` → `key "subroutines" is not allowed on phase "quality-prep"`, `contributions[0].subroutines` → `…on contribution target_phase "build"`.
2. Shipped manifests + fixtures validate — same test file's `production extension registry` test passes; `grep -rn "subroutines" .claude/extensions/*/extension.yaml` → empty.
3. Rows W2/W4/N1/N6 — six `route:` names present in redirect-continuity/extension.yaml, each resolvable in the owning skill's `routes:` map (`phaseSubroutineFindings` check green).
4. `fixture-evidence-review` route — new inject-context test passes (26/26 in file); worker red-checked by flipping the route to `fixture-final` (test failed), then restored.
5. Docs — `grep -rn "subroutines"` on the four named docs returns only non-offering mentions (e.g. "it contributes no subroutines", "route: governs which subroutines execute").
6. Rejection survives obsolete-expectation removal — `fail-subroutines-key` asserts exactly two `extension-schema` findings; the deleted `fail-merge-subroutine-*` trees no longer exist to mask a regression.

## Commands run

- `bun test ./.claude/hooks/tests/extension-verify-gates.test.ts` — 17 pass, 0 fail (each landing + final)
- `bun test ./.claude/hooks/tests/inject-context.test.ts` — 26 pass, 0 fail
- `AKROGON_BASE=debdc6494… bun run hooks:parity` — 17 pass, 0 fail (each landing + final)
- `AKROGON_BASE=debdc6494… bun run contracts:verify` — `contracts: ok` (pre-existing warnings in `test-audit-backlink-portfolio` `outputs_written` entries only; unchanged from base)
- `bun run hooks:typecheck` — clean (worker U2+U1)

All sizes: seconds. No slow runs; no wall-time records required.

## Changed files

17 non-fixture files + fixture tree under `.claude/hooks/tests/fixtures/extension-verify-gates/` (5 manifests cleaned, 3 trees deleted, 1 added). 105 insertions, 361 deletions vs base.

## Known limitations

- Contributed `inputs` still have no runtime merge code (nothing reads `manifest.contributions` outside the registry/tests). Pre-existing; docs describe the authoring contract only; the merge is a separate off-route issue per the design. Recorded in plan.md D9 for review.
- `route:` names in `redirect-continuity` are verified against `routes:` maps statically (extension-verify-gates) but no live run of the redirect-continuity blueprint was executed — none is required by the brief.

## check.fix repair (merge-gate findings MF1–MF3)

B's review repaired F1 in commits `1a0dd6d28` and `4f733cf57` before merge. Merge then reported three findings; A's repairs:

- MF1 (schema version): `e19708a4f` bumps `extension.schema.yaml` top-level `version` 1.0.0 → 1.0.1 per the producer-gate convention (`analyze-schema-versions.ts` reads `version` at HEAD, so the bump must be committed). `test:schema-version-bumps` → `unbumped_paths: []`, `confirmation_required: false`.
- MF2/MF3 (markdown-it / typescript unresolved): environment, not a leaf defect — the leaf worktree had no `node_modules`. `bun install` (599 packages, 373ms) made `skills:typecheck` exit clean; `test:emdash-kit` rerun exits 0 (116 pass, 15 files, 7.88s). No dependency declarations changed.

Reproof after repairs: `bun test ./.claude/hooks/tests/extension-verify-gates.test.ts ./.claude/hooks/tests/inject-context.test.ts` — 43 pass, 0 fail; `hooks:parity` — 17 pass; `contracts:verify` — ok (pre-existing warnings only); `test:schema-version-bumps` — clean; `test:emdash-kit` — 116 pass.

## Unverified criteria

None.
