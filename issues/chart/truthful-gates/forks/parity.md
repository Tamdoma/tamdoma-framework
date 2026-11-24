# Variant parity owns only the mockup (#809)

## Question

Q1. How do items 1 to 7 of the walk's fix land?
Q2. Item 8: what happens when an approved client-review change leaves `_variant-code/` stale?

### Carries

Seed decision #809 (forks/seed-809.md): items 1 to 7 "becomes canonical … after the operator verifies the walk's results" (N3). Expected behavior text in the seed (not a lock): "caught with a message naming its owner".

## Findings

- `verify-variant-parity.ts`, `kit/contracts.md`, `component-construction.md`, `fail-layout-box/dist/index.html` are byte-identical between the walk base and main; only `post-build-gate.md` drifted (B, C).
- The walk never ran `bun run test:variant-parity` (B).
- The diff's mockup-matched filter keeps `.footer-top` required, so item 8 still fails (B D10). Dropping `code-selectors` leaves `diffBoxes` and scenarios failing on renamed sections (B D11). Owner message alone blocks build-verify on every approved design change until a paid design rerun (B D12). "Superseded after any review round" disables layout and motion checks for the site's life (C 8).
- `apply-site-annotations.md` "Step 5: Atomic Manifest Append Last" writes `applied-annotations-v1` rounds whose entries carry `disposition` `applied_design` or `applied_content` (B D13; A read it).
- Charting proof: `bun run test:variant-parity` on main 9c9a9f63d7, 2026-11-22, exit 0. Limits: main's fixtures only, not the walk's six.

## Taken

A's pick under autopilot, 2026-11-22, corrected after the final-shape check (slots/final-shape-B.md X9 to X11, final-shape-C.md line 7).

Q1: copy the four base-identical files and the six fixture folders byte for byte from the walk; hand-apply only the post-build-gate.md scope sentence; run `bun run test:variant-parity` before and after. Reason: what lands is what N3 verifies (B D9). Rejected: semantic re-typing (C).

Q2: a `code-selectors` selector absent in dist fails with a message naming design-create-components as the owner of `_variant-code/` and saying the site changed after the carry. No review record is read. Reason: the seed's expected behavior; Buffalo's footer change went through `apply-change`, which writes no review manifest, and mockup refine rounds share the manifest schema, so no record can say a selector's absence was approved (B X9 to X11, C 7.2, 7.3); the blueprint's site-review fix loop never reruns build-verify (`local-business-website.md` "Fix loop"), so the failure appears only on a manual rerun after review. Rejected: superseded after a review round (A's earlier synthesis, withdrawn: misses apply-change, silences untouched sections); drop `code-selectors` (renamed sections still fail diffBoxes and scenarios, B D11). An approval record written by every route that applies a design change would be new machinery outside this chart. Standing dissent: C, drop `code-selectors`.

Q3: parity enters the registry on route `build-verify` with `${chosen_variant_path}`, `${component_library_path}`, `${dist_root}` and `--out ${project_path}/.variant-parity` declared as its artifact (the shape `architecture-compliance` uses for `.render-coverage-report.json`); the script reads `<component_library_path>/_variant-code/manifest.json` and `<component_library_path>/_motion-record.json` itself, so `--code` and `--record` leave the call; the blueprint's development-build-verify inputs gain `chosen_variant_path` (the mockup HTML under `design/mockups/`), and `component_library_path` where build-verify does not already bind it (`architecture-compliance` binds it on the same routes); a clean no-op line when `_variant-code/` is absent. Reason: one gate path (gate-path.md) and an entry point that finds its own inputs (signpost 3a); without the blueprint input the call fails `GATE_INPUT_UNBOUND` (C 7.1).

### 2026-11-22 correction after the leaf review (../slots/leaves-review-B.md, ../slots/leaves-review-C.md)

A's corrections under autopilot.

- Inputs (B P1, P2, C): `chosen_variant_path` and `component_library_path` are bound on development-build-verify in every blueprint that dispatches it (`local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, `advertising-landing-page.md`, `global/blueprints/_template.md`), with the path form those blueprints already use on development-page-assembly; `gate-route-binding-live-list.test.ts`'s handoff gains both keys. `component_library_path` is the library HTML file, so the script reads `_variant-code/manifest.json` and `_motion-record.json` beside it (the parent folder, as `lib/component-map.js` `componentMapCandidateDirs` does). The CLI becomes `--variant --library --dist --out`; `--code` and `--record` are removed. The walk's bytes land first with the self-test green; the input change follows, moving each fixture's `manifest.json` and `record.json` to `_variant-code/manifest.json` and `_motion-record.json` with contents unchanged.
- Message (B P3): a carried selector absent in dist names both readings: the build dropped it (dev-build-astro), or the site changed after the carry (design-create-components owns `_variant-code/`).
- Registry entry: `timeout_ms` 600000, as `first-paint` (B P4); `artifacts` lists only a file the script writes, never the `--out` folder, which the runner refuses with `GATE_ARTIFACT_NOT_FILE` (C). `gate-route-binding-replay.test.ts` `deferred` gains the script.
- The walk's `post-build-gate.md` scope sentence is not applied: the prose step is deleted, and the script header holds what parity checks (C).
