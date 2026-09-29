# Review B: variant-geometry (check.review, blind)

- Base: `172cdc14c`; reviewed head: `3609d0b22`; branch `variant-geometry` clean, 10 commits, 238 files.
- Peer review not read; verdict reached from plan, design, report, and diff alone.
- No `AREA.md` in the diff, so no area-path audit applies. Report makes no lesson claims, so no lesson-evidence check applies.

## Criterion assessment

- Brief 1 (distinct variant geometry): PASS. Diff shows three header structures (flex row space-between / centered column stack / compact brand-only) and three hero structures (lede / 2fr-1fr split grid with nav side card collapsing under 48rem / centered title-only with own padding). Columns/footer untouched. Measured boxes in report confirm pairwise separation (min header delta 26.41px, min hero delta 99.32px).
- Brief 2 (Playwright proof): PASS under the plan's flagged interpretation. `variant-geometry.test.ts` renders all 9 header x hero combos at 1440x900 and 360x800 with real Chromium + real `renderPage` (no mocks of the unit), asserts 24px+ separation per header and hero pair on boxes only, checks split-column disjointness and 360 no-overflow, and renders both variants of hierarchy/columns/footer with structural assertions. The literal reading (24px box diffs for non-geometric slots) is unsatisfiable since those slots provably do not move header/title boxes; the implemented reading is the only coherent one. Standing-design conformance holds (headless, trace retained, no video, `@playwright/test` import).
- Brief 3 (deterministic spread): PASS. `assignNetworkPairs` + `ensureNetworkAssignments` implement position + rotation + occupancy probe + least-used reuse exactly per D4; 7 unit cases cover distinct N<=9, coverage-before-reuse 10..18, rerun identity, recorded-kept, version grouping. Algorithm re-verified by hand for the occupancy/reuse cases.
- Brief 4 (frozen release): PASS with accepted N7 deviation (below). 1.0.2 frozen by script in the same commit as the bump (`341359463`), never edited after; `renderers/1.0.0` + `1.0.1` byte-identical (verified via git status); old-pin + removed-module scenarios pass.
- Brief 5 (fixture network on new version): PASS. `network spread` case renders all four sites on 1.0.2 with distinct pairs (verified post-freeze output: 4 distinct pairs) plus passing comparison; full `renders all sites` green.
- Brief 6 (report contents): PASS. Report lists the live-replay rehearsal command (script verified to exist on the live-replay branch) and per-site measured boxes; every site pair differs 24px+ on at least one metric (rechecked from the table).
- Brief 7 (suites): PASS except three base-proven pre-existing failures outside this leaf (below). Directly re-run at reviewed head: `test:render-satellite` 51/51, `variant-geometry` 11/11, `variant-assignment` 18/18, `hooks:parity` 17/17, `contracts:verify` ok. Report-pasted evidence accepted for the slow suites (`test:renderer-expectations` full green incl. scenarios, `test:renderer-colour`, `test:satellite-fixture-network` exit 0, both typechecks); nothing after those runs invalidates them (only change since is the inventory JSON, covered by its own green suite run).

## Design compliance

- Owned surfaces only, plus two justified extras: satellite fixture re-record (N5/N6, orphaned page-records u3 fallout blocking AC5/AC7; canonical tool run unmodified, tool byte-identical) and the enum-inventory 1.0.2 surface entry (mandated by that suite's discovery rule, mirrors the 1.0.1 precedent).
- Exclusions hold: no satellite-review/P2/gate change (inventory JSON is a test-audit fixture, not review logic), no live-replay paths in diff, no header behaviour/menu/nav-section work (hero side card is static hero geometry per D3), no paid API (all offline).
- Interface holds: variant ids unchanged, recorded assignments/versions honoured (verbatim + pin + old-pin tests green).
- Docs: quickref rewrite accurate; SKILL.md checklist line verified still accurate so unchanged; run.md has no variant claims; independent grep found no other seeded-assignment claims. No documented behavior changed beyond what the diff carries.

## Accepted deviations (no finding)

- N4 `siteRootFor` resolver: required for frozen-bundle hygiene (verified: bundled module imports node builtins + hash helper only); D4 behavior unchanged.
- N5/N6 fixture re-record: required by AC5/AC7; canonical tool output, reproducible by one command.
- N7 old-pin re-record vs brief-4 "expectations are unchanged": the brief letter conflicts with criterion 7 at base (verified: 1.0.1 pins recorded 19:44, page-records u3 changed inputs 20:56, so old pins could never reproduce). Re-recording pins-only while bundles stay byte-identical plus the passing old-pin scenario is the only coherent resolution; the design's binding requirements (immutable frozen dirs, rebuild-identity test) hold.
- E3 dual-generation e2e assertions: the only assertion set passing both pre- and post-freeze; geometry remains proven by the dedicated test.
- `framework:verify` single-command reds: `biome lint` 10 errors (7 files byte-identical to base, deterministic per-file tool; 0 errors on leaf files, re-verified), `test:cf-workers-deploy` 1 fail and `test:satellite-vocabulary-enums` 1 fail (both reproduced at clean base per report; files untouched by this leaf). Fixing any of them here would be unrelated-area surgery (including control-flow changes); correctly left out.

## Findings

No Fix. Two Nits:

- NIT-1: `test/variant-geometry.test.ts` fixture hardcodes `rendererVersion: '1.0.1'`. Inert (`renderPage` ignores it) but stale post-freeze; derive or bump to avoid misleading future readers.
- NIT-2: an explicit unknown site id now halts `VARIANT_ASSIGNMENT_INVALID` from the pre-pass instead of the loop's `CONFIG_SITE_MISSING`. Both loud and specific, untested either way, no downstream matches the old code (verified); consider skipping non-config targets in `ensureNetworkAssignments` to preserve the established diagnostic.

## Verification evidence (this seat)

- `bun run test:render-satellite` at `3609d0b22`: 51 pass, 0 fail.
- `bun test variant-geometry.test.ts`: 11 pass; `trace.zip` regenerates deterministically (was transiently absent from gitignored scratch between runs; present after suite run).
- `bun test variant-assignment.test.ts`: 18 pass. `hooks:parity` 17 pass. `contracts:verify` ok (1 pre-existing warning, untouched area).
- `git status --porcelain -- renderers/1.0.0 renderers/1.0.1`: empty. `renderers/1.0.2` appears in exactly one commit. Version-line commits: bump + freeze co-located per design.
- `grep readSiteSeed`: no external importers of the old location. Branch hygiene: 0 `issues/` files, 0 tracked `.temp` files.

## Verdict

`nits` — no defect warrants repair; the two nits are hygiene/edge-polish with no behavioral risk either way.
