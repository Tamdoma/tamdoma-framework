# Plan: built-fragment-targets

Synthesis from `brief.md` + `design.md`. Slot A, plan.synthesis. Base `AKROGON_BASE` 45c0e04784.

## Read-first

- `brief.md` — done-criteria 1-3 (source of locked results).
- `design.md` — leaf architecture, "Open for the plan" question (id index parse-once).
- `.claude/skills/dev-build-astro/scripts/verify-href-gate.js` — `verifyProject` loop, `SELF_TEST_CASES`, `captureRun`/`expectCase` self-test harness.
- `.claude/skills/dev-build-astro/scripts/lib/link-resolution.js` — `resolveHref`, `pageAnchors`, `hrefTarget`, exports.
- `.claude/skills/dev-build-astro/scripts/fixtures/href-gate/` — fixture shape (`missing-target` is the template: `.build-published.json`, `dist/.build-origin.json`, `astro.config.mjs`, flat `.html` under `format:"file"`).
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` — href-gate description (lines ~118, ~295) and remediation row (line ~347).
- `.claude/skills/dev-build-astro/scripts/verify-nav-closure.js` — consumer of `pageAnchors`/`hrefTarget`/`walkChain`/`builtPageSet`/`builtFileSet`/`readRedirectRules`/`basePathname`; its `--self-test` is criterion 3.
- `.claude/skills/_shared/libraries/file-route/index.js` — `fileUrl` shapes; `about/index.html` would map to `/about/index` under `format:"file"`, so fixture pages are flat (`about.html` → `/about`).

## Decisions

- D1 — `resolveHref` `ok` outcome carries the resolved pathname additively. `redirectOutcome` 200-accepted branch and the three `{ status: 'ok' }` returns in `resolveHref` become `{ status: 'ok', resolved: <terminal pathname> }`: the walkChain terminal pathname for the 200 rewrite, `pathname` for the exact built-page and built-file hits. No other outcome changes; `walkChain`, `redirectOutcome` non-200, `variant-of`, `no-built-file` untouched. Consumer analysis holds: `resolveHref` is called only by `verify-href-gate.js` (`verify-nav-closure.js` imports `walkChain`, not `resolveHref`; its context call `walkChain(target.pathname)` is unchanged).
- D2 — New sibling export `pageIds(htmlFile)` in `link-resolution.js`, mirroring `pageAnchors`: `parse(read)` then `querySelectorAll('[id]')` → `Set` of `getAttribute('id')` strings. `pageAnchors` keeps returning hrefs (P9 satisfied — `pageAnchors` itself is not changed).
- D3 — Id index parsed once per page, lazily. The design's open question resolves to: `verifyProject` builds `pathname → htmlFile` once from `htmlFiles`+`fileUrl` (a Map, not a parse), and a second `pathname → Set<id>` Map populated on first fragment check per page. A built page's HTML is parsed for ids at most once, and only pages actually targeted by a fragment are parsed. A pathname key is the raw `fileUrl` pathname (percent-encoded form) — the same form `resolveHref` `ok.resolved` returns.
- D4 — Fragment id extraction: `frag = url.hash.slice(1)`; raw special-cases `''`, `'top'` pass before decode; if `frag.startsWith(':~:')` pass (pure directive, no id); otherwise `id = frag.split(':~:')[0]`, then `decodeURIComponent(id)`, and on `URIError` fall back to the raw `id` string (it cannot equal any `id` attribute, so a malformed escape fails as `missing-fragment` — same "garbage input fails the target check" judgment as `fileServed` returning false on `URIError`). `url.hash` is extracted where the href is URL-parsed: the `target` branch re-parses `new URL(trimmed, pageUrl)`; the same-page branch uses `href.trim().slice(1)` for `trimmed.startsWith('#')` (equivalent to `url.hash.slice(1)` — verified: `new URL('#%zz', base).hash === '#%zz'`).
- D5 — Check placement and guard: the fragment check runs only when the outcome is `ok` AND `context.builtPages.has(outcome.resolved)` — so a non-HTML file `ok` (PDF) skips, and `unproven`/`missing`/`variant-of`/redirect-`missing` outcomes never reach it (D C1: slash variant keeps `variant-of` only; EmDash `unproven` patterns unchanged). Same-page fragment-only hrefs (`hrefTarget` `skip`, `trimmed.startsWith('#')`, `trimmed !== '#'`) resolve against `pageRoute` (the current page's `fileUrl` pathname, already in `builtPages`), so `#` and `#top` variants of same-page links are checked identically. The check runs for the EmDash crawl too (no extra remediation text — D C4).
- D6 — Finding shape: `HREF_TARGET_MISSING:<pageRoute>:<literal href>:missing-fragment` (no resolved suffix in the detail — the target page is recoverable from the grouped line); grouped key `href + '\n' + resolved` with `resolved = <target pathname> + '#' + <decoded id>` so `URL.canParse` in the existing grouped printer produces `<site><pathname>#<id>`; a same-page failure therefore groups per page and a cross-route dead id groups across pages (P10).
- D7 — `post-build-gate.md`: extend the two `href-gate` prose descriptions (line ~118 and the "Href closure" bullet ~295) with the fragment rule and add a `missing-fragment` remediation row beside the existing `HREF_TARGET_MISSING` row: restore the target where its owner should render it (the composition when its section shows no form) or fix the link at its origin; link-target ids are server-rendered. `verification-gates.json` is unchanged (design names only `post-build-gate.md`; the replay test reads gate commands, not doc text — verified `gate-route-binding-replay.test.ts`).
- D8 — Env/credentials: none. `akrogon status` shows `env_names: []`, design names no variables. No grants, no paid or live operations.

## Acceptance criteria → tests (all proven by the leaf's own self-test)

Criterion 1 — same-page `#missing` and cross-route `/about#gone` fail with grouped lines. Covered by case `fragment-targets` (committed): `HREF_TARGET_MISSING:/products/widget-a:#missing:missing-fragment` + `HREF_TARGET_GROUPED:#missing:.../products/widget-a#missing:1`; `HREF_TARGET_MISSING:{/,/about,/products/widget-a}:/about#gone` and `/about:#gone` + `HREF_TARGET_GROUPED:/about#gone:.../about#gone:3` (cross-page grouping) and `#gone:.../about#gone:1` (per-page).

Criterion 2 — pass/fail matrix, same case: `#`, empty fragment, `#top` pass (no lines); `#main` fails on `/` and `/about` but passes on `/products/widget-a` (has `id="main"`); `/docs/spec.pdf#anything` passes (non-HTML ok); `/rewritten#contact-form` passes (200 rewrite, terminal `/about` has the id) and `/rewritten-gone#gone` fails on terminal `/products/widget-a`; `/About#gone` fails `variant-of` only; `#:~:text=term` passes; `#section:~:text=term` and `#section:~:text=other` pass (index has `id="section"`; fail-without is covered by `#missing` + `#inspection-form` on the same page — same mechanism, id absent); `#caf%C3%A9`... covered by `/about#caf%C3%A9` passing (`id="café"`); malformed `#%zz` fails (D4).

Criterion 3 — nav-closure unchanged: `bun .claude/skills/dev-build-astro/scripts/verify-nav-closure.js --self-test` stays green (additive `resolved` field, new export, no shape change to imported functions).

## Interface changes

- `link-resolution.js`: `resolveHref`/`redirectOutcome` `ok` gains `resolved: string`; new export `pageIds(htmlFile): Set<string>`; `module.exports` gains `pageIds`.
- `verify-href-gate.js`: imports `pageIds`; `verifyProject` gains `pageFiles`/`pageIdSets` maps and the fragment check in both anchor branches; `SELF_TEST_CASES` gains `fragment-targets` (done, committed 614427e32d).

## Condition trace (done-criteria conditions vs decisions)

- "fragment check only when outcome is `ok`" (D5): cases `/About#gone` → `variant-of` only, `/docs/spec.pdf#anything` → non-HTML `ok` passes, `/rewritten-gone#gone` → `ok`-resolved non-built-terminal handled inside `redirectOutcome` (never `ok`). Red proof at planning: case output on main shows `/About#gone` variant-of with zero fragment lines — every other expected line absent. Violation test = the case itself on the implemented code: drop the `ok`/builtPages guard and `/About#gone` would emit `missing-fragment` too (asserted absent by exact `missing` array).
- "`#`, empty, `#top` pass" (D4): literals in `index.html`/`about.html` produce no lines; exact `missing`/`grouped` arrays pin absence.
- "percent-decoded before comparison" (D4): `/about#caf%C3%A9` passes vs `id="café"`; `#%zz` fails rather than crashes.
- "text directive is not an id" (D4): `#:~:text=term` passes, `#section:~:text=term` needs `id="section"`.
- "grouped lines keyed by href, resolved = target+#id" (D6): exact `grouped` array incl. count 3 on `/about#gone`.
- "nav-closure verdicts unchanged": its self-test re-run after the lib change (below).

## Waves

- Wave 1, unit U1 `gate-fragment-check` — owns `scripts/lib/link-resolution.js`, `scripts/verify-href-gate.js`. Implements D1-D6. Proof commands below.
- Wave 2, unit U2 `post-build-gate-doc` — owns `subroutines/phases/post-build-gate.md`. Implements D7. Depends on U1 (documents `missing-fragment` after its behavior exists).

Every wave holds one unit → serial-solo run: A implements directly, no workers.

Doc checklist: `post-build-gate.md` (this leaf, U2). No other agent or human doc affected — `verification-gates.json` description unchanged per design; dev-build-emdash `verification-gates.json` unchanged; SKILL.md unaffected.

## Verification

- C1+C2 proof: `bun .claude/skills/dev-build-astro/scripts/verify-href-gate.js --self-test` (exit 0; includes `fragment-targets`). Boundary: the real `verifyProject` over a built-dist fixture; state before = main emits only the `variant-of` line, after = the 12 missing + 10 grouped lines. Product failure caught: a fragment link whose id never renders passes the gate (Buffalo `#inspection-form`). Size: seconds. Rerun trigger: any change to `verify-href-gate.js`, `link-resolution.js`, or the fixture.
- C3 proof: `bun .claude/skills/dev-build-astro/scripts/verify-nav-closure.js --self-test` (exit 0). Boundary: full nav-closure fixture set over the changed lib. Catches: a shape change in `pageAnchors`/`walkChain`/`hrefTarget`/`resolveHref` consumers. Size: seconds. Rerun trigger: `link-resolution.js` change.
- Recorded red at planning (case `fragment-targets` on main, run `e79477ef`): gate emitted only `HREF_TARGET_MISSING:/:/About#gone:variant-of:/about`; case failed `expected missing [12 lines], got [1 line]`; check `fragment-targets-red: 1` log `check-fragment-targets-red-1795258174492-879335.log`. Full-suite baseline `href-gate-selftest-baseline: 1` same single failure (`check-href-gate-selftest-baseline-1795258179324-880790.log`) — all other cases green.
- Temporary-edit red for the guard condition (D5 `ok`+builtPages): the fixture's exact-array assertion is itself the violation test — removing the guard post-implementation makes `/About#gone` emit a second line and fails the case; shown green-only-after-implementation by the criterion run.
- End-state: `bun run framework:verify:cheap` not required by the brief; leaf criteria are the two self-tests. No whole-suite requirement added.

## Implementation notes

- 2026-11-21 (check.fix F1): criterion 2's literal rows — `#section:~:text=term` fails without `id="section"`, a slash variant still fails `variant-of` only — each need a dedicated fixture input; sibling cases (`#missing`, `/About#gone`) exercise the mechanism but not these two conditions. Added `#section:~:text=term` on `about.html` (no `id="section"`) and `/about/#gone` on `widget-a.html` to `fragment-targets`; `verify-href-gate.js` D4/D5 unchanged (B F1).

## Notes for review

- D4 malformed-fragment fallback (`#%zz` → missing-fragment, no crash) is a plan decision not spelled in the brief; `fileServed`'s `URIError→false` precedent applied.
- D6 `missing-fragment` line omits a `:resolved` suffix so the printed form matches `missing-fragment` exactly; the grouped line carries `pathname#id`.
- Limit kept: an id rendered only by a `client:only` island counts as missing (server-rendered rule); EmDash has no remediation row (D C4).
