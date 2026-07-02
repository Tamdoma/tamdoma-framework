# Parity Notes — polish-astro-builder

Per-file evidence that observable behavior is unchanged. Parity instrument: the Stage-0 harness (13 lanes × stdout+stderr+exit code, plus `git hash-object` of all 22 `kit/` files) diffed byte-for-byte after every stage; `diff -r baseline afterN` returned empty at every checkpoint.

## Stage 1 — `verify-astro-architecture.js` (2,661 → 630 lines)

Verbatim line-range extraction (sed slicing, not retyping) into:

| New module | Contents |
|---|---|
| `scripts/lib/walk-files.js` | `walkFiles` (verbatim) + `walkFilesCached` process-lifetime memo |
| `scripts/lib/component-map.js` | `componentMapCandidateDirs`, `loadComponentMap` (architecture flavor: strict `JSON.parse`, throws on malformed map — used by checks 12/13) |
| `scripts/lib/architecture/scan-helpers.js` | tag constants + 11 pure scan/parse helpers |
| `scripts/lib/architecture/structure-checks.js` | checks 1–7 |
| `scripts/lib/architecture/rendering-checks.js` | checks 8–13 + markdown-field helpers |
| `scripts/lib/architecture/project-setup-checks.js` | checks 14–15 |
| `scripts/lib/architecture/composition-checks.js` | checks 16–18 + comp-id/render-order helpers |
| `scripts/lib/architecture/css-checks.js` | checks 19–22 |
| `scripts/lib/architecture/head-slot-check.js` | check 25 (`checkHeadSlotCarrier`) |
| `scripts/lib/architecture/motion-check.js` | check 23 |
| `scripts/lib/architecture/url-synthesis-check.js` | check 24 (`checkInlineUrlSynthesis`) + URL helpers |

Entrypoint keeps: full header comment, `main()` (all 25 check sections and both self-test lanes verbatim), `require.main` guard, and `module.exports = { checkHeadSlotCarrier, checkInlineUrlSynthesis };` re-exporting the same function identities from their modules.

Non-verbatim deltas (3, all mechanical):
1. Check 15 catalogue path: `path.resolve(__dirname, '..', '..', ...)` → four `'..'` segments — module sits two directories deeper; resolves to the same `_shared/constants/plugin-class-catalogue.json`.
2. Checks 15 and 17: the inline candidate-dirs expression (byte-identical to `componentMapCandidateDirs`) replaced with a call to that helper — same semantics including the `statSync` tolerance.
3. Check modules bind `walkFiles` to `walkFilesCached` (single-walk refactor, below).

### Single-walk refactor (Decision 6)

`walkFilesCached` memoizes per `(dir, ext)` for the process lifetime and returns a fresh copy per call. Safe because every consumer is a one-shot CLI (gates spawn a fresh process; fixture runners spawn a subprocess per fixture) or reads static fixture trees (route-source runner), and the only file the composition verifier writes (`.render-coverage-report.json`) sits outside every walked subtree. Deterministic recursion order is preserved, so cached results are byte-identical to repeated walks. Runtimes (before → after): route-source 58→64ms, arch self-tests 57→62/54→57ms, canonical 1188→1215ms, required-fields 1876→1928ms, n1 1159→1170ms, image-prop 2036→2055ms — all within run-to-run noise on fixture-sized trees; the refactor's payoff scales with real project size (the architecture gate walks `src/pages`/`src/components` ~15 times per run).

### Check-22/23/25 ↔ kit-template lockstep

Checks 22 (global CSS via frontmatter import), 23 (motion observer mount + teardown + reduced-motion CSS), and 25 (`<slot name="head" />` carrier) assert literal patterns that `kit/pattern-layout-template.astro`, `kit/pattern-motion-observer.js`, and `kit/pattern-motion-styles.css` emit. The checks and templates move in lockstep: editing either side alone breaks generated projects against the gate. This pass froze both sides (`kit/` hashes unchanged, check regexes verbatim).

## Stage 2 — `verify-composition-coverage.js` (1,794 → 1,215 lines)

Verbatim extraction along the fixture-runner partition into `scripts/lib/composition/`:

| New module | Contents | Fixture lane |
|---|---|---|
| `constants.js` | `META_KEYS`, `COMPONENT_ID_REGEX`, `DATASOURCE_OWNED_DEFINING_PROPS`, `VARIANT_MANDATORY_PROJECTIONS` | (shared) |
| `section-contract.js` | babel AST helpers, `loadSectionRequiredFields` (module-load side effect preserved, `repoRoot` recomputed six levels up), `recordMessage`, `declaredSectionRoles`, `validateRequiredSectionFields` | `test:section-required-fields` |
| `canonical-data-source.js` | `isMetadataSectionId`, KIND/SOURCE constants, dataSource validators, `canonicalVariant`, `canonicalDatasetStem` | `test:canonical-data-sources` (byte-exact `expected.txt`) |
| `n1-source.js` | N:1 heading/slug/duplicate-signature helpers | `test:n1-content-source` |
| `image-prop-wiring.js` | `IMAGE_SOURCES`, path-safety and asset predicates, `validateImagePropWiring` | `test:image-prop-wiring` (inside `hooks:verify`) |
| `ts-extraction.js` | `extractTsCompositionSections`, `extractTsDataKeys` (heuristics preserved verbatim) | (covered via composition lanes) |
| `component-map.js` | composition-flavor `loadComponentMap` (returns `componentIds` set + tolerant error channel — semantics differ from the architecture loader, so NOT unified) | (shared) |
| `template-atoms.js` | `ATOM_CONDITIONS`, `CANONICAL_ATOM_ROLES`, `validateTemplateSectionAtoms` | (composition lanes) |
| `alias-shadow.js` | `checkAliasShadowPatterns` | (composition lanes) |

Entrypoint keeps the full doc header, `main()` verbatim (all closures — `resolveCanonicalKey`, `buildCustomSourceKeyIndex`, `checkN1DuplicateBodies`, `checkCanonicalDataset`, `checkDataSourceOwnedProps`, etc. — stay inside `main` because they capture shared mutable state), and the load-time `main();` call. No exports, exactly as before; usage lane still exits 2 with the same stderr line. `loadSectionRequiredFields` still runs at require time (leaf-05 coupling `_shared/schemas/section-shape-contract.ts` unchanged; it was already D-merge before Stage 1 began, so the mid-flight re-run trigger never fired).

Walker adoption: entrypoint and `alias-shadow.js` bind `walkFiles` to `walkFilesCached` (same safety argument as Stage 1).

## Stage 3 — prose

Operator-resolved fork edits in `subroutines/phases/whole-skill-default.md` (see deferred-ledger.md for the resolutions). Part II polish across `libraries/*.md` (15 files, 2 edited), `SKILL.md` (unchanged), and `subroutines/**` (7 files edited: verification-gates.md, content-extraction.md, media-asset-integration.md, whole-skill-default.md, analytics/apply-config.md, analytics/gtm.md, analytics/ga4-direct.md). Edits were tightening-only: removed verbatim-duplicate bullets, converted changelog-style phrasing ("As of v1.1.0", "now covers", "was `require`") to current-state, and deduplicated one of the seven repeated `verify-astro-architecture.js --strict` command blocks (verification-gates.md "Prohibition Enforcement Script" now points at the Gate 3 Commands block in the same file — the only occurrence where the executed context resolves the pointer; the two `whole-skill-default.md` copies stay because that file runs standalone). Frozen-token grep-diff across all prose: identical line content pre/post (line-number shifts only); per-file diagnostic-code and code-fence counts unchanged except verification-gates.md fences 26→24 (the intentional dedup).

C-fix snapshot reconciliation: `.claude/hooks/tests/fixtures/legacy-full-snapshots/dev-build-astro.txt` was regenerated from the current library-injection rule after the intentional Stage-3 library prose polish. The test remains byte-exact; `.claude/hooks/tests/test-library-injection.ts`, `bun run hooks:verify`, and `bun run framework:verify` pass with the refreshed snapshot.

## Frozen surfaces confirmed

- `verification-gates.json` — byte-unchanged.
- `kit/` — all 22 `git hash-object` values identical pre/post.
- Both entrypoint filenames, CLI arg parsing, exit codes, and `module.exports` shapes unchanged.
