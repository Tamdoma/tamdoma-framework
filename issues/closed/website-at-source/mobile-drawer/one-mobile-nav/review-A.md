# Review A — one-mobile-nav (check.review, initial)

Base reviewed: `3761ce3f62` (origin/main). Reviewed head: `f2dc793b0a3730c71a4b6ee0ab9c696042fe7e8b`.
Diff: 23 files, +1050/−107. Sources: plan.md (incl. implementation notes), brief.md, design.md, report.md, live tree reads.

## Verdict: nits

All three done-criteria carry green evidence on the reviewed head; no Fixes found.

### Criteria vs evidence

1. **Drawer verified (#846)**: `run-e2e.mjs` 17/17 on head (`check-mobile-nav-drawer2-1795505287303-2176927.log`) — all 7 drawer cases: open/aria/backdrop/scroll-lock, Escape+focus return, backdrop+close buttons, Tab/Shift+Tab wrap both directions, scrollY frozen, reduced-motion 0s, markers + nested labels. Red-before recorded at planning (6/7 failing on accordion).
2. **No `mobile.strategy` reader**: narrowed sweep (`mobile[?]?\.strategy|"strategy":\s*"(accordion|drawer)"`) zero hits; `hooks:typecheck`/`skills:typecheck` green (`check-typechecks-…`). Plan's C2 command correction (narrowed pattern) is legitimate: the old bare `"strategy"` matched unrelated deploy/network-config fields on base, not the deleted key.
3. **Coverage still finds panels**: markers `data-nav-panel-type`/`data-nav-panel-label` kept verbatim on nested `<details>` bodies in both template and byte-copy; spec case g proves emission in built HTML.

### Contract and mechanism checks (traced, no findings)

- `MobileNav.astro` binds `navigation.json` into the kit copy — matches component-build Step 3's generated shape; `slot="nav"` exists in `BaseLayout.astro`.
- `run.js` `SPECS` argv proven at real boundary: `check-mpa-run-gate2` ran the full gate suite green including the e2e stage with positional spec filters; `KIT_MOBILE_NAV_DRIFT` fires in `drift-meta` (MPA_SCRIPTS_DIR resolves kitDir in scratch).
- `verify-aliases` `runnerProjectSpecs` generalizes the lead-trigger PROJECTS convention; the formspark attribution test still green; missing declaration on base tree returns [] (base coverage semantics preserved).
- Strategy removal: all plan-mapped hit sites edited; renumbered Step-2 check keeps numbering coherent; remaining `accordion` hits are the unrelated `n` overflow strategy and historical recordings/fixtures.
- `mobile.items` union and `invalidNavigationSpec` behavior unchanged; `nav.logo` extension doesn't collide with the validator (it ignores `logo`/`mobile`).

## Nits

- **N1 — `document.querySelector('.menu-btn')` inside the per-drawer init loop** (template `<script>`): binds the toggle by document, not by `drawer`. Correct today (single mount, header template idiom), would mis-wire a second mounted drawer. Deferred: no multi-mount path exists; promoted to Fix if the template ever mounts twice on one page.
- **N2 — backdrop-click spec uses `force: true`**: bypasses actionability, so the case proves the close trigger but not that the backdrop truly receives the pointer at that point; mitigated by the same test asserting visibility + the panel's x<60 geometry (backdrop occupies x<54 at 360px). Deferred: criterion outcome (backdrop closes) is proven; a real-pointer check would strengthen it.
- **N3 — `runnerProjectSpecs` returns [] on missing declaration in worktree too**: deleting `SPECS` from `run.js` on a future leaf silently drops attribution for already-based specs (unwired guard only flags files new since base). Same exposure class exists for any indirect runner; a strict-throw on the worktree tree would catch a rename immediately. Deferred: cosmetic robustness, no wrong behavior today.

## Docs/index

`typed-nav-rendering.md` Mobile Contract rewritten accurately; `component-build.md`, `layouts.md`, `islands-patterns.md`, `contracts.md`, `SKILL.md`, `content-separation-patterns.md`, `shared-data-prepass.md`, `input-verification-prompts.md` consistent with the drawer; no AREA.md files in the diff; no doc claims a path that doesn't exist.

## Report check

Report records all runs with heads and artifact paths; criteria mapped; known limitations match the implementation notes (scroll-lock, clip-path open, `.menu-btn` in Tab list — all spec-forced, recorded). No paid sessions used. No test skipped, filtered or disabled; the only test-authoring (spec at planning, SPECS/parser wiring, page reshape) carries `Test-Change:` trailers with cited sources.
