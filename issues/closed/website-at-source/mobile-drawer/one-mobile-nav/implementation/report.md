# Implementation report — one-mobile-nav

Base: `3761ce3f62` (origin/main at refresh). Committed head: `f2dc793b0a3730c71a4b6ee0ab9c696042fe7e8b` (28ee00b46 amended — trailer block regrouped, tree unchanged).

## Refreshes

1. Post-planning refresh: rebased `e31e288ea1` (was on `373b2c3d55`) — no-op movement, main unchanged between plan and implement.
2. Pre-wave refresh after worker worktrees: rebased onto `3761ce3f62`; cherry-picked commits replayed cleanly. Prior head `c5d856bc1`, new head `025c3a929a` (+2).

## Units and delegation

Delegated run, `implement: subagents`. Wave 1 held U1+U3 (disjoint paths; U2 landed at plan.synthesis). Two workers, one wave, both at `e31e288ea1`.

- **U1** (`one-mobile-nav-u1`, brief-1.md): commit `0ae7f83c2` → cherry-picked `60f8c6ada5`. Removed `mobile.strategy` from all 7 listed surfaces (contracts, SKILL.md, content-separation-patterns, shared-data-prepass, run-extract-worker-reads-proof.ts, input-verification-prompts, fail-empty-source fixture.json). Typechecks, driver test and narrowed sweep green. Worker returned an "unverified criterion" against the original bare `"strategy"` sweep — those 19 hits are unrelated fields (deploy `strategy: percentage`, satellite `network-config` strategy); plan C2 command corrected, recorded in plan.md.
- **U3** (`one-mobile-nav-u3`, brief-3.md): commit `3d7664044` → cherry-picked `025c3a929a`. Rewrote `typed-mobile-nav-template.astro` as the drawer (backdrop, right-slide, Escape/backdrop/close/link closes, Tab wrap, aria-expanded, scroll lock, reduced motion, nested `<details>` bodies with `data-nav-panel-*` markers); byte-copy synced; 4 docs synced. Three spec-forced deviations from literal Buffalo port recorded in plan.md `## Implementation notes` (fixed-body scroll lock, clip-path open wipe, `.menu-btn` inside `#mobile-nav` in the Tab list).

## A-side commits after picks

- `9cf7b072c9` — removed the `mobile.strategy` key-name mention in typed-nav-rendering.md so the criterion-2 sweep is clean.
- `1d0f1e26c` → amended `71cb3a45b` — `run.js` gains `SPECS` passed to the playwright argv; `verify-aliases.test.ts` gains a per-runner spec parser (`runnerProjectSpecs` + `specRunners` map) so e2e spec files run via `node run.js` attribute to `test:mpa-navigation`. Both files carry `Test-Change:` trailers. Trigger: verify run 1 failed `unwired` on the new spec.
- `28ee00b46` — `/mobile-nav` page reshaped as a composition page (PageHero/ContentBlock over `src/data/pages/mobile-nav.json`) after `run.js`'s astro-architecture gate flagged literal HTML; `.page-bindings.json` updated. `Test-Change:` trailers on both.

## Commands and results

| Command | Head | Result | Evidence |
|---|---|---|---|
| `bun install --frozen-lockfile` (flock setup) | `9cf7b072c9` | ok | — |
| typechecks + driver test + cmp bundle | `9cf7b072c9` | exit 0 | `check-typechecks-1795504411068-1052695.log` |
| narrowed `rg` sweep (C2) | `9cf7b072c9` | exit 1 = zero hits, expected | `check-strategy-sweep-1795504413782-1469408.log` |
| `run-e2e.mjs` (C1+C3) | `9cf7b072c9` | 17/17 pass | `check-mobile-nav-drawer-1795504433700-1512355.log` |
| `akrogon verify` | `9cf7b072c9` | red — unwired new spec | `check-cheap-1795504621173-3089222.log` |
| `akrogon verify` | `1d0f1e26c` | red — TS2345 in edited test | then fixed, amended to `71cb3a45b` |
| `akrogon verify` | `71cb3a45b` | green | receipt on head |
| `run.js` full gate (SPECS + page shape proof) | `71cb3a45b` | FAIL astro-architecture | `check-mpa-run-gate-1795505115622-4002563.log` |
| `run.js` full gate | `28ee00b46` | ok | `check-mpa-run-gate2-1795505193863-705081.log` |
| `akrogon verify` | `28ee00b46` | green | `check-cheap-1795505259897-1271400.log` |
| `run-e2e.mjs` rerun (post-page-change) | `28ee00b46` | 17/17 pass | `check-mobile-nav-drawer2-1795505287303-2176927.log` |

Wall time: verify ~90–120 s per run; `run.js` ~4 min; `run-e2e.mjs` ~3 min; typecheck bundle ~2 s. Worker turns: U1 ~20 min, U3 ~35 min including two mid-run spec iterations.

## Done-criteria mapping

1. Drawer verified on Buffalo Exterminators (#846) → C1: all 7 spec cases green on `28ee00b46` via `check-mobile-nav-drawer2`.
2. No framework type/prose/fixture/script reads `mobile.strategy` → C2: narrowed sweep zero hits + both typechecks green (`check-typechecks`, `check-strategy-sweep`); U1 list covers every mapped hit site.
3. `verify/nav-render-coverage` still finds dropdown and mega-menu panels → C3: marker test (case g) green; `data-nav-panel-type`/`data-nav-panel-label` kept verbatim on nested `<details>` bodies; `component-coverage`'s source grep finds them in the synced fixture copy.

## Changed files (leaf diff vs base)

- `.claude/skills/dev-build-astro/kit/typed-mobile-nav-template.astro` — drawer rewrite (U3)
- `.claude/skills/dev-build-astro/test/mpa-navigation/` — spec `e2e/mobile-nav.spec.ts` (U2), `TypedMobileNav.astro` byte copy (U3), `MobileNav.astro`/`navigation.json`/`mobile-nav.astro`/`mobile-nav.json`/`.page-bindings.json`/`.navigation-closure-intent.json` (U2+A), `run.js` SPECS (A), `run-e2e.mjs`/`drift-meta.test.mjs` (U2)
- `.claude/skills/design-create-compositions/{kit/contracts.md,SKILL.md}`, `dev-build-astro/libraries/{content-separation-patterns.md,typed-nav-rendering.md,islands-patterns.md}`, `subroutines/{prep/shared-data-prepass.md,phases/component-build.md,phases/layouts.md}` — strategy removal + doc syncs
- `.claude/workflow/scripts/run-extract-worker-reads-proof.ts`, `orchestrator/kit/input-verification-prompts.md`, `test/canonical-data-source-fixtures/fail-empty-source/fixture.json` — strategy removal
- `.claude/hooks/tests/verify-aliases.test.ts` — per-runner spec parser (A, Test-Change trailer)

## Known limitations

- Drawer open animates as a clip-path wipe, not a literal translate-in (spec-forced; close still slides out). Recorded in plan.md.
- `.menu-btn` remains focusable inside the open drawer (spec's global comma locator counts it in `first()`); it sits under the backdrop so it cannot be clicked.
- `run-e2e.mjs` (spec) and `run.js` (gate suite) share `e2e/`; both green on head.

## Unverified criteria

None. All three brief criteria have green evidence on the committed head.

## check.fix round (2026-11-24) — B's three Fixes

Rebased onto `3761ce3f62` (replay clean, 9 commits). Reviewed head was `f2dc793b0`; repair head `e59bd0005`.

**F1 (Tab escapes dialog)**: trap enumerated `drawer.querySelectorAll` including `.menu-btn` outside the panel. Repair (`00ddda393e`, worker U4): `.menu-btn` moved inside `#mobile-nav-panel` as last child, `position:absolute; right:100%; visibility:visible` keeps it parked at the viewport edge and clickable while the hidden panel suppresses the rest; trap enumerates `drawerPanel.querySelectorAll` panel-local. Spec case corrected by A (`40c4ae4e13`): focusables panel-scoped + every real Tab/Shift+Tab asserts `panel.contains(activeElement)`; red evidence `check-fix-spec-red`.

**F2 (open snaps via clip-path, no slide)**: `transform 0s` + `clip-path` wipe violated the required right-side slide. Repair (`00ddda393e`): clip-path dropped; open is `transform 300ms ease-out` `translateX(100%)→none`; close reverses; visibility gated. Spec case: A's first correction's `boundingBox` sampling raced committed frames (worker evidence: constraints contradict across runs, unfixable product-side); second correction (`5375bf03f8`, amended `e59bd0005` for `end:transform`) observes `transitionstart`/`end:transform` events — deterministic, red on the old build (`check-fix-spec-red2`), green after.

**F3 (reduced motion overrides beaten)**: open-state `#mobile-nav[data-state='open']` shorthands out-specified class-level media-query selectors. Repair (`00ddda393e`): media selectors prefixed `#mobile-nav[data-state]`; spec case now opens the drawer and checks panel + backdrop durations (`40c4ae4e13`).

Spec corrections committed before the product fix (`40c4ae4e13` red `check-fix-spec-red`, `5375bf03f8` red `check-fix-spec-red2`), each with `Test-Change:` trailers; product repair commit carries its copy-trailer.

Rerun proof on `e59bd0005`: `run-e2e.mjs` 17/17 (`check-mobile-nav-fix2-1795508508855-2103567.log`); `akrogon verify` green (`check-cheap-1795508537685-2174956.log`). `cmp` byte-equality maintained by the worker (`check kit-mobile-nav-drift: 0`).

One deviation recorded by the worker and accepted: `.menu-btn` lives inside `#mobile-nav-panel` (not the Buffalo sibling shape) — required by the locked spec's locator semantics and `panel.contains` assertions; it is positioned outside the panel's visible box.

## check.fix round 2 (2026-11-24) — B's re-check F1 residual + new F4

B's re-check (`check-recheck-b-drawer-1795508650385-2300212.log`): F2/F3 resolved; F1 still open (parked toggle renders in the backdrop strip at x=14–54, still reachable); new F4 (the parked toggle intercepts top-strip backdrop clicks above the backdrop layer, and re-entering `setMenu(true)` zeroes `lockedScrollY`).

**Repair** (`b5b95a9c86`, worker U5): `.menu-btn` restored to a sibling *outside* `#mobile-nav` (Buffalo shape), parked-positioning rules removed; `setMenu` gained `if (open === isOpen()) return;` idempotence; while open, `window.scrollTo/scroll/scrollBy` are stubbed to record their target into `lockedScrollY` (the fixed body pins scrollY at 0) and reinstalled on close; focus return uses `focus({preventScroll:true})` so scroll-into-view can't undo the restore. Trap stays `drawerPanel`-local; slide and reduced-motion repairs unchanged.

**Spec corrections** (`ef383c0f7a`, committed before the product fix, red at `check-fix2-spec-red`): focusables locator scoped to `panel.locator(FOCUSABLE)` (comma selector had document scope); named endpoints assert Shift+Tab on Close menu lands on Home and Tab on Home lands on Close menu; backdrop case clicks (30,16) with a real pointer, no force, and asserts close + focus return + `scrollY===420` restore.

Rerun proof on `b5b95a9c86`: `run-e2e.mjs` 17/17 (`check-mobile-nav-fix3-1795509451905-2774866.log`); `akrogon verify` green. `cmp` byte-equal maintained (`check-cmp-template-fixture: 0`).

Known limitation from U5: scroll stubs cover `window.scroll*` calls only; `scrollIntoView`/`scrollTop` writes on other elements while open aren't captured (outside the locked spec's scope).

## check.fix round 3 (2026-11-24) — B's re-check F5

B's re-check (`check-recheck2-b-drawer-1795509592024-2806014.log`): F1/F4 resolved; new F5 — the scroll API overrides replayed a scroll request made during the lock on close (y=0 → jumps to 500), contradicting the plan's no-op scroll-lock contract.

**Repair** (`f92ad6b21e`, worker U6): all `window.scroll*` captures, stub assignments and reinstalls removed; close restores via plain `window.scrollTo(0, lockedScrollY)`; idempotent guard and `preventScroll` focus kept. One forced addition: `.menu-btn` pinned `position:fixed; top/right; z-index:40` — the in-flow opener scrolled off-viewport, Playwright's click scrolled it back into view, and `setMenu(true)` then captured `lockedScrollY=0`; the pin keeps the opener reachable (and under the open backdrop at z-50) so the pre-open position is captured faithfully. Removal alone proven insufficient (16/17 pre-pin run).

**Spec corrections** (`42f8d1fa7a`, committed before the product fix, red at `check-fix3-spec-red`): backdrop case scrolls to 420 *before* opening (the post-open scrollTo read the stub's target, not the user's position); scroll-lock case extended through dismissal asserting a lock-time request never becomes the restored position.

Rerun proof on `f92ad6b21e`: `run-e2e.mjs` 17/17 (`check-mobile-nav-fix4-1795510534254-2932219.log`); `akrogon verify` green; `cmp` byte-equal maintained.
