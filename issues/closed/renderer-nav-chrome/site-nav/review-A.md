# Review A: site-nav (check.review)

Base: `e159f17eb62d5208b2faabed85d9dc70744f4c13`
Reviewed head: `d016d335b5aeb4e3dec23b044394f8c4503ffedd`
Verdict: **fix**

## Verification evidence

- `bun run hooks:parity` → 17 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (only pre-existing
  test-audit-backlink-portfolio warnings).
- `bun run test:renderer-expectations` → all PASS incl. `current source
  reproduces frozen 1.4.0`; old versions 1.0.0-1.3.0 byte-identical.
- Saved e2e run `/tmp/site-nav-e2e-fX5o1I/result.json` inspected: 284/284
  checks ok; `neg.chrome_mix` halts `CHROME_MIX_IMPOSSIBLE` naming quota and
  peer; `neg.menu_evidence` halts `REVIEW_MENU_EVIDENCE_MISSING: site=site-1`;
  `stale.chrome_plan` = `["chrome_plan"]`, `stale.clean` = `[]`.
- Worker suites: `build-record` 11, `satellite-review-records` 25,
  `satellite-site-capture` + `page-measure` 6, `verify-rendered-review` 5,
  `render-page` + `run-render-sites` 33 — all pass on head.
- AREA.md check: no AREA.md in diff, vacuous.
- Doc pages describing changed behavior (arch-plan SKILL.md, dev-render
  SKILL.md/quickref, rendered-review-prep/verify,
  rendered-satellite-review) opened; claims match implementation except N3.

## Fixes

F1 — `.claude/skills/_shared/libraries/satellite-site-capture.ts:420-425`.
`serverFailed` is snapshotted *before* each job's capture runs, while
`server.requests` accumulates across the whole run. A job's own failed
subresource requests are therefore never recorded in its own entry; they
leak into the next job's entry, and the last job's failures are dropped
entirely. For `menu-open`/`scrolled`/`anchor`/`header` captures
`serverFailed` is the only `failed_requests` source (there is no
`measured.failed_requests` merge), so these entries always carry the
previous job's leftovers. Base code snapshotted after `capturePage`
(same filter, correct timing), so this is a regression introduced by the
reorder. It materially weakens the P1 `failed_requests non-empty` check on
state captures (criterion 4/6 evidence). Fix: move the snapshot after the
job's capture call, or take per-job deltas.

F2 — `.claude/skills/dev-render-satellite/templates/styles.ts` (~line 100).
`@media (max-width: 70rem)` and `@media (min-width: 70rem)` both match at
exactly 1120px, so at that width: (a) pinned-bar pages lose all navigation
— `.site-topbar .site-menu { display:none }` removes the menu button while
`.site-topbar + .site-header { display:none }` removes the desktop nav row;
(b) pinned and static pages render the fixed-position menu panel
unconditionally (`.site-menu > nav { position:fixed }` from the first query
plus `:not([open]) > nav { display:block }` forced visible by the second) —
an overlay menu covers the whole viewport with no way to dismiss it without
JS, breaking the "opening needs no JS" claim at a real width. Fix: make the
queries exclusive (`width < 70rem` / `width >= 70rem`).

## Nits

N1 — `.claude/skills/_shared/libraries/page-measure.mjs:131-142`.
`JS_PINNED_COVER` hit-tests the element's clamped viewport centre rather
than comparing rects as D8 describes; a target half-hidden under the pinned
surface with a visible centre reports `covered_by_pinned:false`. The inline
comment defends this (rect intersection flags transit under a sticky
header, which the rule does not forbid); reasonable judgment call, weaker
than the spec text. Also `const p` inside `covered` is dead.

N2 — `.claude/skills/arch-plan-satellite-network/scripts/chrome-plan.ts`.
`parseChromePlan` validates `site_id` is a non-empty string but never
compares it to the path's site id, while the renderer-side parser halts on
mismatch (site-dist.ts). A copied or corrupted peer file with a wrong
`site_id` silently reserves seats; inconsistent with D3's "site_id
mismatch" halt. Narrow window; planner-authored files normally agree.

N3 —
`.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md`
step 2 documents "an anchor arrival at 1440" unconditionally; the code
skips it when the longest page has no h2 id or no content pages exist
(`satellite-site-capture.ts:307-318`). Doc-only.

N4 — `.claude/skills/dev-render-satellite/test/render-page.test.ts` asserts
the whole page HTML lacks the substring "scroll" — over-broad (would also
trip on the word in copy), but strict not weakened.

## Verified clean (highlights)

- D1 schema, D2 allocation/quotas/peer reservation/halt/determinism, all
  unit-tested incl. N=7 fixture split.
- D3: `CHROME_PLAN_MISSING`/`CHROME_PLAN_INVALID` with site_id match;
  chrome only from chrome-plan.json.
- D4: nav on all variants via sectionRoots order, about last; pinned-bar
  topbar under body + static header nav; h2/h3 ids dedupe correctly through
  the shared `env.headingIds` map; Escape script is the single sanctioned
  inline script; details opens with JS off; no menu role.
- D5: nowrap nav, sticky surfaces, per-variant `--pinned-offset`,
  scroll-margin, menu panels fixed/max-100dvh/overflow auto,
  reduced-motion, skip-link focus — all present.
- D6: `chrome_plan` hash + empty-hash default; old records still parse.
- D7/D8: job set, filename encoding, manifest byte-binding, stub parity,
  capture ops reuse openPage/setViewport/evalOnPage.
- D9: state default `"default"`, widths 390/1024, schema admits; gate halts
  `REVIEW_MENU_EVIDENCE_MISSING` naming the site on affected reviews, peers
  exempt, fail entries still require evidence; run-fixtures maps
  `capture.state` into p1.
- D10: frozen 1.4.0 reproduces; RENDERER_VERSION/modules.json consistent.
- D11: e2e uses real planner + frozen bundle + real capture + real gate;
  quota split, labels, variants x behaviours, JS-off open, Escape refocus,
  byte-identical rerun, stale-on-plan-edit, both named negatives.

## Re-check r1 (head c73dcc2fc, slot A)

Repair diff `d016d335b..c73dcc2fc`: 2 files, 3 insertions/3 deletions —
`rendered-satellite-review.md` scrolled rule made behaviour-aware (repairs
review-B F1; verified correct against `site-nav-e2e-run.ts` assertion
`pinned_visible === (behaviour !== "static")`) plus a stale comment refresh
in the e2e runner. No behavior change, no new defect introduced.

**Placement correction:** my initial `review-A.md` was written under
`implementation/` instead of the leaf root, so the r1 repair pass never saw
it. F1 and F2 below are still unfixed at `c73dcc2fc`:

- F1 open: `satellite-site-capture.ts:420-425` still snapshots
  `serverFailed` before the job's capture; state captures carry the previous
  job's `failed_requests` (verified at head).
- F2 open: `styles.ts:94,101` still emit `@media (max-width: 70rem)` +
  `@media (min-width: 70rem)`; both match at exactly 1120px — pinned-bar
  loses all nav, pinned/static show the fixed panel unconditionally
  (verified at head).

Nits N1-N4 unchanged. Verdict: **fix** (F1, F2 outstanding).

## Re-check r2 (head ad59b9c19, slot A)

Repair diff `c73dcc2fc..ad59b9c19`: F1, F2 and all review-A nits addressed.
Inspected only the repair diff.

- F1 resolved: `satellite-site-capture.ts` now snapshots
  `requestsBefore` and `serverFailed()` returns only this job's delta after
  its capture. New Chromium-backed regression test proves only the longest
  page's entries carry its missing subresource.
- F2 resolved: `styles.ts` emits exclusive range queries
  `@media (width < 70rem)` / `@media (width >= 70rem)`; pinned-bar keeps one
  nav surface at every width. New variant-geometry test pins the exclusive
  form. `width <`/`>=` media syntax is supported by the capture browser
  (Chromium 104+).
- N2 resolved: `parseChromePlan` halts `CHROME_PLAN_INVALID` on `site_id`
  mismatch planner-side, mirroring site-dist.ts, + test.
- N1 partially: dead `const p` removed; the centre-point hit-test retained
  as a deliberate relaxation of D8's rect wording (still a nit, accepted).
- N3 resolved: rendered-review-prep.md qualifies the anchor arrival.
- Frozen 1.4.0 re-rendered with the styles change; `closure.json` hash and
  `renderer-expectations/1.4.0.json` regenerated; diff to `render.js` is
  exactly the two media lines.
- N4 open: render-page.test.ts "no 'scroll' substring" assert still
  over-broad (nit, unchanged).

No defect introduced by the repair. Verification on head:
`hooks:parity` 17 pass; `contracts:verify` ok; `chrome-plan` +
`variant-geometry` suites 27 pass; `test:renderer-expectations` all PASS
incl. `current source reproduces frozen 1.4.0`.

Verdict: **nits** (N1 residue + N4, both cosmetic).

## Merge (slot A, head 8fbb73e5c)

- Rebase: `e159f17` base → `origin/main` `329f4b69357512046c0a150587ac7d36a8cbe9f7` (contact-page + ranked-list-heading merged meanwhile).
- Prior reviewed head `ad59b9c19`; resolved head `8fbb73e5c`. Range-diff `e159f17..ad59b9c19` vs `329f4b69..86d495086` was reviewed before the m1-m3 merge commits were added on top.
- Conflicts resolved keeping both true sides (PageContext/contactUrlPath+chromePlan, site-dist contact+chrome-plan loads, test ctx factories, CURRENT_RENDERER pins).
- Version collision: upstream contact-page froze renderer 1.4.0; this leaf re-bumped to 1.5.0 and refroze `renderers/1.5.0` + `renderer-expectations/1.5.0.json`. Upstream `renderers/1.4.0` restored byte-identical.
- Broken upstream fixed forward (m2+m3): duplicated `noindex` in PageSource + allowlist literal (verbatim in origin/main), missing contactForm/noindex defaults in test factories, regenerated `no-photos-page.html`, and re-recorded every `renderer-expectations/*.json` — all rows were recorded by contact-page m2 under leftover 1.4.0-seeded variant assignments and failed identically on clean main.
- Checks on resolved head: `hooks:parity` 17 pass; `contracts:verify` ok (pre-existing warnings only); `hooks:selftest` 1850 pass; `skills:typecheck` clean; `test:renderer-expectations` all PASS (1.0.0-1.5.0 + source + old-pin + removed-module); 6 touched suites 99 pass.
- Pushed `8fbb73e5c` to `origin/main` fast-forward (`329f4b693..8fbb73e5c`).
