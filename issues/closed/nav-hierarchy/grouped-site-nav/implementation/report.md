# Implementation report — grouped-site-nav

## Outcome

All 9 done-criteria implemented and proven green. `{{{nav_links}}}` groups selected `chrome.nav_routes` under their sitemap parent as renderer-owned `details.site-nav-group` disclosures (summary = parent label, panel = parent link then children, `nav_routes` order, one level, home never groups); `{{{nav}}}` shows the same tree as nested lists; the group script (Escape+refocus, focus-leave close, one-open, capture-phase `toggle`) ships inside the nav only when groups exist. Header measure counts top-level items; `nav-groups` capture opens groups at 1024/1440 and reports `groups`/`overflow_px`/`hidden_links`; verifier, records schema, and rubric judge it; rules + design/writer lanes name the hooks; renderer frozen as **1.14.0**; chain audit evidence re-captured.

## Base / head

- Base: `683932ea82b52073d70b9615e53b470630203fa5` (AKROGON_BASE at check.fix)
- Head: `77206757568c265027fca044f970fc0e40d700df`
- Refreshes: rebase `f3ad7b6d3d` → `ee062efeeb` (before wave 1), `ee062efeeb` → `d9519ff4b704` (before end proof), `d9519ff4b704` → `683932ea82b5` (check.fix opening refresh). All clean, no conflicts.
- check.fix handoff: prior reviewed base `d9519ff4b704`, prior reviewed head `5a7718a4b0`; handed-off base `683932ea82b5`, handed-off head `7720675756`.

## check.fix — 2026-11-03 (A)

B's check.repair handed one item (see review-B.md `## check.repair — Handed to A`):

- B/F3 — `.claude/workspaces/seo/satellite-network/test/site-nav-routes.test.ts` `expectedSequence` mapped `nav_routes` flat while `navSequence` reads the phone menu's nested DOM order; the leaf's grouped emit makes site-1's expected order `/` → `/water-heater-services` + `/water-heater-services/iron-horse` → `/plumbing-installation-services` + `…/poets-square` → … — the flat expectation contradicted criterion 1's grouped emit. Corrected (A's permitted expectation fix): `expectedSequence` now reads the seed `03-ia/sitemap.json` and flattens the selection the way `packageNav` emits it — farthest selected non-home ancestor anchor, `nav_routes` order at both levels, `childrenOf` queued in `nav_routes` order so child-before-parent selections keep the writer's order (B/F2's fixed behavior). Commit `7720675756`.
- Red→green evidence: `check repair-satellite-network: 1` (B's run, head `f500ed4224`) → `check fix-nav-routes-test: 0` (targeted file) → `check satellite-network: 0` — full `bun run test:satellite-network`, 187/187 on `7720675756`.
- `akrogon verify` green on `7720675756`.

## Commits (leaf branch)

- `c12f93277e` test(nav-groups): criterion proofs (synthesis)
- `17a97d1a7f` u1: grouped nav tree and emitters (`context.ts` `NavEntry.children`, `packageNav`/`packageNavLinksHtml` exports, conditional script)
- `2a7acfccda` u2: top-level `EXPR_HEADER_FIT` + `captureNavGroupsOpen` + `nav-groups` capture state
- `2816e9c581` u3: `SITE_PACKAGE_HEADER` hooks sentence, verbatim rule re-pastes, `network-plan.md`, `chrome-copy-instruction.md`
- `36abae9253` u4: `measuredStateFailures` nav-groups branch, `requireMeasuredJudged` judged set, records enum, three docs
- `b09a71e5cd` u5: `RENDERER_VERSION` → 1.14.0, SKILL.md/quickref, freeze + expectations
- `0b5173bbdf` fix: one-open exclusivity in `toggle` capture phase (bubble phase never fires — proven in Chromium 153 by u5)
- `396eb75536` test: correct stale expectations (authored assertion `nav.site-nav` → `class="site-nav"`; `links` 9→7, 18→14 — criterion-6 semantics, real measured output)
- `6ea0fbbfdd` re-freeze 1.14.0 with the capture-phase fix
- `ae7cca6376` wait-for-queued-toggle-event in criterion-5 test
- `151210c185` u6: record 1.14.0 expectations under pinned bun 1.4.3 (unblocked `bun run` paths; `RENDERER_RUNTIME_UNTESTED`)
- `0733f7b3df` u6: chain audit evidence re-capture (live lighthouse+blepsis, ~25 min)
- `fb1ababe2b` fix: `site-review.schema.json` p1 state enum gains `nav-groups` (found by verify: fixture-network schema validation failed on new states)
- `ea0b4416d` docs: AREA.md names 1.14.x grouped nav emit
- `5a7718a4b0` chore: Test-Change trailers for generated expectations + audit-evidence files

## Proofs

- `check final-proofs: 0` — 127 tests across 11 files, head `0733f7b3df` (all criterion proofs: criteria 1–9 + fixture network)
- `check fix-rerun: 0` — `package-nav-groups` + `package-desktop-nav` 15/15 on head `e43116cf7` (post emitter-fix + re-freeze; criterion 5 browser case green: Escape, focus-leave, one-open)
- `check fixture-network: 0` — `test:satellite-fixture-network` green after the schema enum fix
- `akrogon verify` — **green** on head `ea0b4416dd` (receipt reused for `fb1ababe2`, same tree)
- Worker-kept checks: `check navgroups-c23: 0`, `check navgroup-measure: 0`, `check site-capture: 0`, `check skills-typecheck: 0/2: 0`, `check u3-*: 0` (×4), `check pkg-freeze: 0`, `check verify-rendered-review-test-2: 0`, `check record-143-runtime: 0` (48/48 under Bun 1.4.3), `check chain-evidence-capture: 0`, `check chain-evidence-test: 0`

## In-flight findings repaired inside the pass

- F1 — `toggle` doesn't bubble: one-open dead on shipped script. Fixed via capture phase (`f138d0ebf`), re-frozen (`6ea0fbbfdd`).
- F2 — `runtimes.json` shipped `["1.4.4"]` only; `bun run` executes under pinned canary 1.4.3 → `RENDERER_RUNTIME_UNTESTED` on every `bun run` render path. u6 recorded expectations under 1.4.3 (`151210c185`, precedent 24e728ea90).
- F3 — `site-review.schema.json` state enum lacked `nav-groups` → `test:satellite-fixture-network` STEP_FAIL on synthesized p1 entries (`fb1ababe2b`).
- F4 — test expectation fixes per M1/M3 (`e43116cf7`) and async `toggle` wait (`ae7cca6376`).

## Known limitations

- `overflow_px` applies a 1px edge allowance before rounding (u2; same convention as `EXPR_PHONE_HEADER`) — subpixel border-box spill no longer flips an exact assertion.
- `depth > 0 || parent_url_path === null` anchor-eligibility clause only bites on synthetic depth-0 pages parented to `/` (u1); real sitemaps unaffected.
- `site.css` is outside the safety scanner (`safetyFiles`) — pre-existing gap, unchanged; the criterion-8 test asserts acceptance + a companion-rule failure instead.
- u6's first capture attempt failed `RENDERER_RUNTIME_UNTESTED` (see F2), fixed in-lane.

## Unverified criteria

None — criteria 1–9 each have a green proof on the final head (or on `0733f7b3df`, whose tree differs from `fb1ababe2` only by the schema enum + u6 commits, all exercised by `check fixture-network: 0` and `verify`).

## Workers

u1 (sa-1), u2 (sa-3), u3 (sa-2), u4 (sa-4), u5 (sa-5), u6 (sa-6) — all returns folded above; all worker worktrees removed.

## check.repair — 2026-11-03, slot B

Current head: `f500ed422417673efd17725b712b2aea3bd39328`, based on reviewed head `5a7718a4b0c7c5cddc6fe27320f816171ab024b2`; base unchanged at `d9519ff4b7046774bfde500876a60b8e3f531afc`.

Capture and child-order bugs are repaired and have red-before/green-after regressions. The new 1.14.0 bundle was regenerated and verified on the pinned Bun runtime. The header rubric now calls links top-level items. Repair commits and individual red/green logs are recorded in review-B.md's dated check.repair entry.

These current results supersede the earlier claim that narrower selections provided the whole planned sweep. Each command ran after the latest relevant repair and regression changes, with frozen-lockfile setup under the configured install lock first:

| Exact planned command | Current result | Kept evidence |
|---|---|---|
| `bun run test:render-satellite` | 254 pass, 0 fail, 32 files | `check repair-render-satellite: 0 implementation/check-repair-render-satellite-1793668092188-2135969.log` |
| `bun run test:audit-satellite-network` | fixture checks and 88 tests pass | `check repair-audit-satellite: 0 implementation/check-repair-audit-satellite-1793668181717-2200883.log` |
| `bun run test:homepage-design` | 118 pass, 0 fail, 12 files | `check repair-homepage-design: 0 implementation/check-repair-homepage-design-1793668211970-2295477.log` |
| `bun test --isolate --timeout=240000 ./.claude/skills/_shared/libraries/page-measure.test.ts ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts` | 52 pass, 0 fail, no filtering; the duplicated path is exactly as planned | `check repair-page-measure: 0 implementation/check-repair-page-measure-1793668378694-2310368.log` |
| `bun run test:satellite-network` | 186 pass, 1 fail, 36 files | `check repair-satellite-network: 1 implementation/check-repair-satellite-network-1793668527091-2348436.log` |

The one network failure is the existing site-nav-routes.test.ts expectation that every phone-menu anchor follows one global flat nav_routes sequence. The observed grouped order matches brief criterion 1. Changing an existing expectation belongs to A, so B leaves the test untouched and hands B/F3 to A for the correction and the same full network rerun. No proof command was changed. The remaining red is a known consequence of this leaf's intended output, not a claimed base defect.

Current status: behavior fixes are verified by the planned existing proofs, but the full planned sweep is not green until A corrects that expectation. The configured cheap check is deferred to the later merge move, as required for a check.fix handoff. No unrun model/outside proof or operator action remains.
