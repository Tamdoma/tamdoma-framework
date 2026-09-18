# Brief 2: Mockup-prefix verifier MPA shape

## 1. Goal

Convert the mockup-prefix verifier and its fixtures to the MPA shape: no router markers, no `DOMContentLoaded`→`astro:page-load` bridge. Plan decision D4.

## 2. Numbered acceptance criteria

1. `scripts/lib/mockup-prefix/index.js` `inspectScript` no longer counts `mockupShims`; `routerViolation` fails when `routerMarkers > 0` OR when a `DOMContentLoaded`→`astro:page-load` bridge script is present; a document with neither passes.
2. `scripts/verify-mockup-prefix.js` self-test asserts the kit layout template carries the MPA shape: no `astro:transitions` router import, no `<ViewTransitions />`/`<ClientRouter />`, no `enableViewTransitions`, `DOMContentLoaded` + `pageshow` listeners present; the old `ViewTransitions`/bridge assertions are gone.
3. Every `scripts/fixtures/mockup-prefix/*/dist/*.html` that contains the bridge script has it removed; `mockup-shim` becomes the MPA pass fixture (no bridge, no router marker); `router-emitted` remains a router-marker negative fixture; add one negative fixture whose only violation is a `DOMContentLoaded`→`astro:page-load` bridge (e.g. `bridge-emitted`).
4. `node scripts/verify-mockup-prefix.js --self-test` passes.
5. `inspectHtml` still returns `routerMarkers` (renamed or kept) and the exported surface stays compatible with `verify-mockup-prefix.js` usage.

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/lib/mockup-prefix/index.js` (:315-345 inspectScript, :395-450 inspectHtml, :565-580 routerViolation, :620-650 inspectDistFile, :795-815 exports)
- `.claude/skills/dev-build-astro/scripts/verify-mockup-prefix.js` (:205-216 layout assertions, :270-300 fixture assertions)
- `.claude/skills/dev-build-astro/scripts/fixtures/mockup-prefix/` — all `*/dist/*.html` containing the bridge (grep `astro:page-load`)
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` — the new MPA shape (brief 1 lands first; read the live file)
- `~/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `index.js`: `inspectScript` returns `{ routerMarkers, bridgeMarkers }` (or keep `mockupShims` name repurposed — pick the clearer minimal diff); `inspectHtml` aggregates the new field; `routerViolation` fails on `routerMarkers > 0` or `bridgeMarkers > 0` with `MOCKUP_ROUTER_EMISSION` and a reason naming which marker fired; update the `inspectHtml` return object and any consumer in `verify-mockup-prefix.js`.
- `verify-mockup-prefix.js`: replace layout-template assertions (:211-215) with MPA-shape assertions; update fixture assertions (:282-293) — pass fixture expects `routerMarkers === 0` and `bridgeMarkers === 0`; `production-router` fixture still expects `routerMarkers > 0`; add `bridge-emitted` fixture assertion expecting `MOCKUP_ROUTER_EMISSION`.
- Fixtures: remove `<script>document.addEventListener('DOMContentLoaded', () => document.dispatchEvent(new Event('astro:page-load')), { once: true });</script>` from every `*/dist/*.html`; create `bridge-emitted/dist/index.html` = the `mockup-shim` HTML plus the bridge script.

## 5. Do-not, reasons and exceptions

- Do not touch `kit/pattern-layout-template.astro`, `typed-header-template.astro`, `motion-check.js`, or `verify-astro-architecture.js` — brief 1 owns them.
- Do not touch `subroutines/phases/build-mockup.md` — brief 3 owns it.
- Do not change the asset-base carrier logic, reference projection, or serve check — only the router/bridge detection changes.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Restated: stay inside `scripts/lib/mockup-prefix/index.js`, `scripts/verify-mockup-prefix.js`, and `scripts/fixtures/mockup-prefix/`; conflicts return as mismatch.

## 6. Ordered steps

1. Read the live `pattern-layout-template.astro` (post-brief-1) to copy exact MPA assertions.
2. Update `index.js` detection + `routerViolation`; update `verify-mockup-prefix.js` assertions; add `bridge-emitted` fixture; strip bridge scripts from existing fixtures.
3. Run `node .claude/skills/dev-build-astro/scripts/verify-mockup-prefix.js --self-test` — green.
4. Run the commands in section 7.

Advisory size: ~3 code files + ~20 fixture HTML edits (scriptable), under 25 turns.

## 7. Commands

```
AKROGON_BASE=0bde7fe637326d74c36e718787f5623dc61b7549 bun run hooks:parity && bun run contracts:verify
node .claude/skills/dev-build-astro/scripts/verify-mockup-prefix.js --self-test
```

## 8. Done-when, evidence and report

All five criteria hold; self-test output pasted; `hooks:parity` and `contracts:verify` output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
