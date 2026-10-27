# Review A: ga4-direct-click-binding

Base: 3c7afa8d00969680c83b4cae31122829336be731. Reviewed head: 7fb5b0499.

## Diff vs plan

- `ga4-direct.md` section 2: matches D1–D3 and the implementation note. One delegated listener; `closest(event.selector)` per `on: click` entry; `<param>_attr` → gtag param on the matched element; `cta_click` keeps `cta_location`/`cta_text`; label skip gated on `el.contains(label.control) && !label.control.contains(target)`, which is stricter than plan text and correct — a click on a control wrapped by its label still counts.
- `verify-gtm-import.js`: `validateClickSelector` imported; `ga4DirectClickSelectorFindings` refuses `on: click` entries only, on the declined+ga4-direct path, diagnostic names event (`JSON.stringify(entry.name)`) and selector (inside `ClickSelectorError.message`) — matches D4. Self-test content check asserts code, event name and selector in stderr — matches criterion 2.
- `config-schema.yaml`: D8 line added.
- Tests: spec covers every scenario criterion 1 names (two configured events incl. non-default selector/name, child icon, target itself, keyboard activation, label-inside and label-outside forwarding, repeat click, neighbour zero, overlapping targets once each, `on: submit` zero). `gtag` is stubbed at the page boundary per standing design, not the unit under test — the verbatim doc snippet is what runs. Deliberate-break evidence exists: the tests-only commit ran red on the old handler (4/9 failures, all the missing configured binding) and the fail fixture passed before the gate existed.

## Evidence

- `check e2e-ga4-click-binding: 0` (head 44912ede2, log `check-e2e-ga4-click-binding-1792920469172-1343381.log`): 9/9, trace.zip recorded.
- `check gtm-import-gate: 0` (head 44912ede2, `check-gtm-import-gate-1792920466072-1342830.log`): self-test pass incl. fail fixture and stderr content check.
- `akrogon verify` leaf green (`check-cheap-1792920504701-1343683.log`).
- AREA.md: none in diff; no index lists `test/` folders — no dead pointers. Changed doc `ga4-direct.md` describes the new behavior itself; `component-build.md`'s `data-track-cta` convention stays true (default selector unchanged).

## Findings

- N1 (Nit): under the shipped schema example (`location_attr: data-cta-location`) `cta_click` emits `location` alongside `cta_location`. Reports are unaffected and the emission set is locked by the design's D2 reading, so this is deferred as a named consequence; promotion would need evidence a consumer or quota is hurt by the duplicate param, or a design amendment preferring `cta_location_attr` in the example.
- N2 (Nit): if a build emits `Analytics.astro` without the new `customEvents` wiring, `customEvents || []` makes tracking silent rather than visibly broken. Deferred: the doc instructs the wiring and the e2e binds the snippet; promotion would need a build-path verifier that generated components receive `customEvents`.

## Verdict

`nits` — criteria 1 and 2 proven on the reviewed head; two deferred concerns only.
