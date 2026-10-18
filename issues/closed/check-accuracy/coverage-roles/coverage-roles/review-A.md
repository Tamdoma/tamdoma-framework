# Review A: coverage-roles

Base `bfa6c4fbb`, reviewed head `469c3d9c4` (leaf repo head at review time; last commits are trailer-only).

## Verification evidence

- Full diff `bfa6c4fbb..469c3d9c4` read: product files (data-extractor, handoff, coverage-core, types, matcher), contract files (section-shape-contract.ts/.md, section-contract.js), test files (composition-spine stage-12, section-field-roles, approved-render-coverage, coverage-dist-root), all fixture maps and dist edits, doc edits.
- Reported checks spot-read in `implementation/`: `check spine-full: 0` (77/77 incl. all six new stage-12 cases), `check render-fixtures: 0` (12/12), `check field-roles: 0`, `check extractor-unit: 0`, `check typecheck: 0`, `verify leaf 8be282aea: green`.
- `check review-docs: 0 .../check-review-docs-1792271547689-1227730.log` — INDEX.md still documents deleted mechanism; `collectTypedValues`/`TYPED_SKIP_KEYS` absent from lib source; `RENDER_PARAGRAPH_MISSING` is the only failure finding code.
- AREA.md: none touched by the diff.
- Real-shape probes: stage-10 `composition.json` props are `{literal|ref}`-wrapped (literalValues shape-correct); `cta` section binds `consumer_id: cta` and the data `cta` record carries `sectionId` (private-container skip does not drop it). Fixture maps all bind every entry key.

## Judgment notes

- `classifyLeaf` ordering matches plan D1 + the recorded step-0 note; `BLOCK_SHAPE_PATH`, `ENTRY_ENVELOPE_KEYS`, `SECTION_IMAGE_KEYS` (+`treatment.*`), vocabulary declared-then-all lookup, bound-entry copy default, archetype `SECONDARY_PROSE_KEYS`, else `unclassified` — all present and in order.
- `literalValues` requires `shown` and `props[shown].literal`; `{ref}` props correctly contribute nothing.
- `labelBodyPair`/`pairMatches` keep the relation per D5 (post-miss only, both re-normalized sides required).
- `unclassified` route-fails via `missing_count > 0 || unclassified.length > 0`; report-level `unclassified` present. `composition_maps_path` resolves test-verify → producer in/out, `MISSING_INPUT` on absence, dist resolved first (order correct for `coverage-dist-root` semantics).
- `verify-fixtures.ts` `.tmp` cleanup restored; no `.tmp` dirs under `kit/` on disk; tree clean.
- Test-proof rules: stage-12 green logs postdate the test additions (spine run `1792271020344` covers C1–C6 cases); reconciliation commit carries correct `Test-Change` trailers; C4/C5 green-pre-change cases are labelled regression guards in plan and report.
- `emitLeaf` content-reference: sibling-key references skipped, target subtree walked normally (real producer shape: `content` sibling key under the same parent).

## Findings

### F1 — Fix. Library INDEX.md documents the deleted mechanism and omits the new contract

- Source: `render-paragraph-coverage/INDEX.md` "Typed Payloads" section describes `collectTypedValues` and the `TYPED_SKIP_KEYS` skip-key list (line 27) — both deleted in this diff; the Algorithm section still says "Collect typed payloads separately … scalar props"; the Contract and Pairing sections never mention the now-required `composition_maps_path` input (a handoff without it halts `MISSING_INPUT`); the Report Shape line `{status, checked_routes, failed_routes, skipped_files, skipped, reports: [...]}` omits `unclassified` on both levels; Algorithm has no mention of role classification or composition binding.
- Realistic source: this is the index page the consuming skill/operator reads to interpret a coverage run.
- Consequence today: an agent reading INDEX.md learns a collection algorithm that no longer exists, cannot discover why a handoff without `composition_maps_path` halts, and cannot find `unclassified` in the documented report shape — misdiagnosis of exactly the failure class this leaf introduces.
- Criterion/gap: changed-behavior doc rule; the leaf's own criterion 6 reporting surface is undocumented.

### F2 — Fix. Unclassified-only route failures report as `RENDER_PARAGRAPH_MISSING:<route>:0`

- Source: `coverage-core.ts` fails a route on `unclassified.length > 0`, but `render-coverage.md` still instructs "Cite `RENDER_PARAGRAPH_MISSING:<route>:<count>` … using that route's `missing_count`" and the repairs mapping emits "the report's missing paragraph excerpts". On a route failing only on unclassified fields the emitted finding is `RENDER_PARAGRAPH_MISSING:<route>:0` with an empty excerpt list.
- Realistic source: C6 is a live failure mode — the spine test `synthetic: a field outside the copy projection reports unclassified by path` produces exactly this report today.
- Consequence today: the repair mapping emits a finding that says zero paragraphs are missing while the route failed; the actual defect (the unclassified paths) is in the report JSON but the documented finding schema does not surface it, so the repair agent gets a mislabelled, content-free finding.
- Criterion/gap: criterion 6 requires unclassified fields "reported by its path"; the findings channel drops the path.

## Nits

- N1 `section-shape-contract.md` link row lists `cta.ctaHref` etc. but omits `hero.ctaHref` (line 205 in the `.ts` is also link). Doc table incomplete; loader unaffected (reads `.ts`). Promotes to Fix if the table is ever parsed or cited as complete.
- N2 `imagePath === ''` edge: a `SectionImage`-shaped record sitting directly at file root yields `relativeToImage` offset-by-one for nested `treatment.*` (children keys still classed asset via `fieldName`). No real file does this (spine/fixtures all nest images inside entries); the root-record skip also blocks the path on non-archetype files. Promotes to Fix if a template file ever stores a bare image record at root.
- N3 C6's unclassified assertion proves report plumbing only for a root scalar; nested unclassified paths (e.g. `hero.slogan`) rely on the same `scope.path` join but have no dedicated case. Existing machinery covers it; promote only if a nested unclassified path is ever reported wrong.
- N4 `emitLeaf` runs `isContentReference` only when `fieldName === 'content'`; a `blocks[].content` array of strings (non-schema) would emit leaf paragraphs under `content[]`. Schema forbids the shape; no realistic source today.

## Verdict

`fix` — F1 and F2 both gate the leaf's reporting contract; the diff's code itself matches plan D1–D8 and all criterion proofs are green.
