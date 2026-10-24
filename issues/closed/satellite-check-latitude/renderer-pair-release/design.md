# Design: renderer-pair-release

## Binding decisions, verbatim

Source: `issues/chart/satellite-check-latitude/forks/renderer-pair-halt.md`, Taken, A's picks under autopilot, 2026-10-24.

- Q1: remove the halt in a new renderer version frozen by `freeze-renderer.ts`. Reason: a source-only edit changes no pinned site. Rejected: edit frozen bundles (breaks recorded expectations), keep (same false halt as C16).
- Q2: keep hex-only. Reason: it mirrors the schema boundary (`satellite-tokens.schema.json` `$defs/hexColor` `^#[0-9A-Fa-f]{6}$`). Rejected: normalize (conflicts with the schema).

Source: `forks/declared-contrast.md`, Taken Q3: accept the hover/focus gap; no new declared check is added in the renderer either. Reason: a declared hover/focus check halts before any page renders that state, the same false halt G7 hit. Standing dissent: C.

Source: `forks/test-pinning.md`, Taken: each leaf re-pins only its own checks' tests to function, keeps exact literals where exact propagation is the contract, and keeps every failing case for real breakage. Rejected: a general test sweep.

Excluded here: the audit's parse check (owned by `declared-pair-parse`), content caps (owned by `content-length-caps`), C1/C2/C3/C7 (owned by `homepage-chain-recording`).

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Interpretation for this leaf: no model or outside stage and no live run. Proof is the renderer's own tests in `dev-render-satellite/test/`. Criterion 1 is a behavior change: its test is red on 1.11.0 and green on the new version. Criterion 2 keeps real failures. Criteria 3 and 4 use the existing freeze script and expectation recorder (existing machinery, not built here). Recorded expectations are written by `freeze-renderer.ts` via `test/record-expectations.ts --record`, never hand-edited. No recorded model stage's input changes: the homepage-chain spine and fixture networks keep their pinned version.

## Leaf architecture

Owned surfaces: `dev-render-satellite/scripts/tokens-css.ts` (`assertSemanticCarrierPair`), `templates/styles.ts` (`schemeDecls`), `scripts/render-sites.ts` (`RENDERER_VERSION`), the source `modules.json` `renderer_version` field, which must equal the new version before freezing because `freeze-renderer.ts` copies it unchanged and `scripts/variant-assignment.ts` `loadVariantModuleTable` halts `RENDERER_MODULES_MALFORMED` when it differs (B,C), the `SEMANTIC_CONTRAST` entry in `dev-render-satellite/SKILL.md`'s halt list, scoped to earlier versions (C), the new `renderers/<new version>/` directory, its expectations file under `test/fixtures/renderer-expectations/`, and renderer tests that pin the removed halt for the current version.

Changed state: the current renderer accepts palettes it used to refuse. Consumers:
- `templates/styles.ts` emits CSS custom properties from the same tokens; unchanged output for palettes that passed before.
- `check-colour-allowlist.ts` runs over deterministic renderer personas (C); unchanged.
- Version consumers: pinned sites keep their version. Open for the plan: which code chooses the version for a new site or an upgrade pin (`render-sites.ts`, `modules.json`, the upgrade-pin input in `SKILL.md`), and whether `homepage-design-render.ts`, `templates/context.ts` or `_shared/libraries/homepage-design.test.ts` name `1.11.0` as a minimum or an exact version that must accept the new one.
- Open for the plan: new version number (patch `1.11.1` unless the plan finds a reason for a minor bump) and whether `runtimes.json` and `closure.json` need anything beyond what `freeze-renderer.ts` writes.
- Open for the plan: whether the renderer's own `test/record-expectations.ts` historical-bundle checks must name the new version's behavior separately from older bundles (B: `bundleHaltsBodyH1` already distinguishes bundle behavior by version).

Kept: `hexString` hex-only check, unresolved-reference halts, `SEMANTIC_CONTRAST` behavior inside every earlier frozen bundle.

Not proven by this leaf: rendered contrast of the resulting pages (judged by the audit's measured check); hover and focus colours (accepted gap).

Concurrent work: `homepage-chain-recording` pins renderer 1.11.0 for its paid run and spine; this leaf does not change that pin.
