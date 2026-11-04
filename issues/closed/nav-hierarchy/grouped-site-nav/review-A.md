# Review — grouped-site-nav (slot A, initial)

Base: `d9519ff4b7046774bfde500876a60b8e3f531afc` · Head reviewed: `5a7718a4b0` (`grouped-site-nav` branch, `/home/ivan/.akrogon/worktrees/framework/grouped-site-nav`)

Verdict: **fix**

## Verification evidence

- `akrogon verify` green on `ea0b4416dd` (receipt reused for same tree at `fb1ababe2`); `5a7718a4b0` adds only the empty trailer commit.
- `check final-proofs: 0` — 127 tests across the 11 criterion files.
- `check repro-navgroups-script: 1` — reproduction below (kept log).
- AREA.md check: all 16 paths named in the edited `.claude/skills/AREA.md` exist (live listing run at review time).

## Fixes

### F1 — `captureNavGroupsOpen` mismeasures every real multi-group site (criterion 7)

`captureNavGroupsOpen` (`.claude/skills/_shared/libraries/page-measure.mjs`) opens each `details.site-nav-group` in a separate `evalOnPage` round-trip. On a real packaged page the renderer emits the group script inside the nav, and its capture-phase `toggle` listener closes every other open group when one opens. `toggle` events are queued tasks: each event fires between the capture's page evaluations, so by the time `EXPR_NAV_GROUP_STATE` runs, every group except the last is closed again — their panel links then measure hidden (`checkVisibility` false / zero rect).

Realistic source: the real render path — `packageNavLinksHtml` emits the script iff ≥1 group exists, so any real site with ≥2 groups runs this code. Reproduction at review time (kept log, `check repro-navgroups-script: 1`): a fitting two-group page using the emitted markup measures `{"groups":2,"overflow_px":0,"hidden_links":2}` — hidden_links 2 instead of 0.

Consequence today: every site selecting ≥2 parent-child pairs (site-1 in homepage-chain selects exactly 2) reports `hidden_links ≥1` on both nav-groups captures; the verifier judges the P1 entry failed at the `(url_path, width, nav-groups)` tuples, and an accurate site review always fails — the "a panel that fits passes" half of criterion 7 never holds on a real grouped site. The committed `nav-group capture` test stays green because its served pages omit the script; the stub path emits `STUB_STATE_MEASURE` without touching a page; `test:satellite-fixture-network` exercises no real ≥2-group live capture.

Repair direction for B: single `evalOnPage` expression that sets `open` on all groups then measures (the queued toggles cannot interleave inside one task), or equivalent script-bypass.

### F2 — rubric `links` claim contradicts the D4 measure (doc correctness, criterion 6/7 lane)

`test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md:75` still says "`links` counts the rendered nav links". The measure now counts top-level items (each `li`'s `details.site-nav-group > summary` or `a`, `:scope > li` only). On site-1 it reports `links: 7` for 9 routes (9 → 7 top-level items; the leaf's own `package-desktop-nav` expectation change 9→7 proves the number).

Source: the plan itself — `## Open Questions Resolved` records "links field semantics: top-level items … updated to 'top-level items'" — the rubric text was never updated, an incomplete D6 lane. Consequence today: a reviewer reading the rubric sees `links` defined as all rendered nav links, yet the measured JSON carries 7 for a 9-link nav — a wrong claim about the field the very next line says is measured.

Repair: s/rendered nav links/top-level items/ (or equivalent sentence) in that `header` bullet.

## Nits

- N1 — `packageNavLinksItemsHtml` re-implements `navLinkHtml`'s `<li><a class="text-role-link">` string inline instead of calling it (`site-package-render.ts`). Works today; if `navLinkHtml` later changes, the group panel's link markup silently drifts. Deferred: no behavior consequence now; a future failure would show as `text-role-link`/markup mismatch caught by the flattened-anchor-set assertions — any byte-level divergence beyond what those tests pin would be the promotion evidence.
- N2 — `packageNav`'s `pendingChildren` second pass and its `topByPath.get(...)?.push` optional chain are unreachable for resolved anchors: a child anchors only at the farthest selected ancestor, and that ancestor's ancestors are a superset of the route's, so the anchor always resolves `anchor === null` and lands in `topByPath`. The `?.` would silently drop a child if the invariant ever broke rather than failing loudly. Deferred: no reachable wrong output today (verified by tracing `anchorOf`'s farthest-candidate pick); promotion evidence = a constructed input where `topByPath` lacks a resolved anchor, which would then drop the route from the rendered nav silently.
- N3 — `EXPR_NAV_GROUP_STATE` measures all open panels' overlap-rect against the viewport, while the runtime allows only one open group; the open-all measure includes overlap cases the user can never reach. Consistent with "the capture opens each group" wording; promotion evidence would be a real site failing overflow_px on overlap alone (none seen; F1 dominates this surface).
- N4 — `site-review.schema.json`'s `nav-groups` was added without a trailing test pin beyond the fixture-network run; the enum mirror between `satellite-review-records.ts` and the schema is by-hand. Deferred: two places, both updated; promotion = a new state added to one and not the other on a later leaf.

## Operator actions

None.

## Doc check

For the diffed `AREA.md`: all named paths exist (listing above). Behavior-documenting pages opened: `rendered-satellite-review.md` (F2 wrong claim), `rendered-review-verify.md`, `rendered-satellite-variety.md`, `site-design.md`, `network-plan.md`, `site-design-repair.md`, `chrome-copy-instruction.md`, `SKILL.md`, `quickref.md` — all otherwise consistent with the shipped behavior (states list, hooks, treatments, selection rule, version 1.14.0).
