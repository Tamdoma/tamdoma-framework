# Brief-3: frozen versions, pin/upgrade, Q34 colour allowlist

## 1. Goal

Freeze the renderer into versioned bundles, enforce pin/upgrade/runtime selection, and gate colour emission with the Q34 static test. Plan D9, D15, D16 + implementation notes; brief C7, C13, C14.

## 2. Numbered acceptance criteria

1. `scripts/freeze-renderer.ts` writes `.claude/skills/dev-render-satellite/renderers/<version>/` from current source: single-file `render.js` (bun build; production steps 1,3,4 only: templates, markdown-it, token gen, assignment resolver, bootstrap + logo/background modules), `modules.json`, binary assets, `closure.json` (sha256 per file), `runtimes.json` outside closure with running Bun. Directory is generated, never edited. Production (`renderSites` + `--dev-source` split) always runs the frozen bundle incl. current version; `--dev-source` writes no record/ledger/audit.
2. Pin: site renders with its recorded `renderer_version` from `renderers/<version>/`; recorded version absent halts `RENDERER_VERSION_UNAVAILABLE` naming site+version. Approved upgrade writes `renderer_upgrade` operator intent (sites + both versions) via `updateNetworkLedger`, then rebuilds; ledger schema enum gains the intent id. Bun absent from `runtimes.json` halts `RENDERER_RUNTIME_UNTESTED` naming both. Tests: pinned render, missing-version halt, recorded upgrade, runtime halt.
3. `test/fixtures/renderer-expectations/<version>.json` (per fixture site: dist hash, tokens + manifest hashes) written once at freeze, never re-recorded. Tests: each shipped version reproduces expectations on every Bun in its runtimes.json (run on running Bun); closure.json matches directory bytes; static check fails when render.js imports anything but `node:` builtins; current-source output differing from frozen without a bump fails; old-pin temp-copy test (extend previous-pinned site with page + image slot, record separate baseline, mutate current token gen/bootstrap/template/markdown-it version, re-render, bytes equal baseline, untouched sites equal original); previous-pinned site using a module removed from current modules.json still parses/renders/passes repair validation.
4. Q34 `scripts/check-colour-allowlist.ts` + `test:renderer-colour` in `framework:verify:core`: reads every emitted `.css`, `<style>`, `style` attr incl. hover/focus/focus-visible/media + template CSS/SVG attrs; every colour-bearing declaration (longhands, border/outline/background/text-decoration/box-shadow shorthands, fill/stroke/stop-color/color) uses `var(--x)` of a generated token; unknown colour syntax fails; token redefinition outside the generated block fails; inherit/currentColor/transparent only where the mapping names the pair; literals only in the generated block equal to tokens.yaml; every hover/focus/responsive colour rule maps to `SATELLITE_COLOUR_PAIRS`. Six negatives fail naming file/selector/property: hex hover in template, rgb() media override, off-table focus var, hover `border: 1px solid red`, media token redefinition, template SVG fill literal.

## 3. Read-first list

- Plan D9/D15/D16 + implementation notes, design "Frozen renderer versions", "Version pin", "Colour emission"
- Brief-2 output: skill source tree, `RENDERER_VERSION`, source `modules.json` table (freeze from this; do not redesign)
- `SATELLITE_COLOUR_PAIRS` + `checkSatellitePairs` in contrast-core.ts; postcss + postcss-value-parser (already deps; copy nearest parser usage)
- `package.json` verify chain; ledger schema enum for operator intents
- Ponytail: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- New `scripts/freeze-renderer.ts`; new `renderers/<RENDERER_VERSION>/` generated tree; edit `render-sites.ts` for bundle selection (`<request_path>` JSON protocol: `{site_root, site_id, site_url, seed}` in; `{renderer_version, written[]}` stdout; `{code, message}` stderr on halt) + `--dev-source` + runtime gate.
- Bundle interface: reads 01-persona, 02-schema, 03-ia/sitemap.json, 04-content, 06-images/slot-plan.json, 07-build/variant-assignment.json when present; writes tokens.yaml, 06-images assets+manifest, assignment when absent (seeded), dist.
- `parseVariantAssignment` + repair-validation path validate against the assignment's own version table. Ledger schema: add `renderer_upgrade` intent id.
- New `scripts/check-colour-allowlist.ts`; `package.json` scripts `test:renderer-colour`, `test:renderer-expectations` (+ runner) wired into `framework:verify:core`.
- `test/fixtures/renderer-expectations/<version>.json` initial freeze.
- Tests red then green; expectations written once by the freeze run itself.

## 5. Do-not, reasons and exceptions

- Do not redesign renderer source or templates: brief-2 owns them; freeze what exists. Exception: mismatch return with evidence.
- Do not re-record expectations to make a failing test pass: C14 forbids it; fix source or bump version. Exception: none.
- Do not widen the colour allowlist beyond the design grammar: Q34 is a closed check. Exception: none.
- Do not touch audit/deploy: briefs 4-5 own them. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: freeze as-is; never re-record; closed grammar; no audit/deploy edits; mismatch over silent scope change.

## 6. Ordered steps

1. Freeze script + bundle (criterion 1): implement, run freeze, assert closure/self-containment; `--dev-source` split test red/green.
2. Pin/upgrade/runtime (criterion 2): selection logic, intent write, schema enum, halts; tests red/green.
3. Expectations (criterion 3): write-once file, all six test groups red/green.
4. Q34 checker (criterion 4): checker + 6 negatives + wiring; tests red/green; show chain entry.
5. Run section 7 command; repair within this brief only.

Advisory size: about 10 files and under 40 turns; beyond it return a mismatch with evidence, not a hard cutoff.

## 7. Commands

`export AKROGON_BASE=a96cd9eaf48495ec5b1bf7285256752d650adfed && : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted output and section 7 green. Report frozen version, closure files, and expectations path for briefs 4-5.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
