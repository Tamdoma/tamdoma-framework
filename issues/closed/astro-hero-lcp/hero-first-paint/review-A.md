# Review A: hero-first-paint

Base: `042d4644d` (`origin/main` at review time). Reviewed head: `e19488d1c`.

## Evidence

- `check sb-motion-astro: 0` …`check-sb-motion-astro-1792612473875-1052985.log`
- `check sb-hero-first-paint: 0` …`check-sb-hero-first-paint-1792613478068-1091962.log`
- `check browser-policy: 0` …`check-browser-policy-1792613491475-1102716.log`
- `check motion-reference: 0` …`check-motion-reference-1792613493403-1103958.log`
- `akrogon verify` green on `e19488d1c` (`check cheap: 0` …`check-cheap-1792613529110-1104709.log`)
- Docs walked: `browser-default.md` (sanctioned exception + verifier clause — consistent), `post-build-gate.md` (gate bullet accurate), `performance-checklist.md` Rules 2/5 (unchanged, still true under the new observer: revealed elements carry no `--motion-delay`), `motion-reference.md` (two sections compliant). No `AREA.md` changes needed — the leaf adds scripts, not skills.
- F1 reproduction (live, this head): temp project with `dist/index.html` carrying a `.reveal` + IntersectionObserver hero → `node .claude/skills/dev-build-astro/scripts/verify-first-paint.js <proj> --dist-root <proj>/dist` → `first-paint: ok (1 routes x 2 viewports)`, exit 0, no finding.

## Fixes

- F1 — gate serves 404 for route `/`, so `index.html` is never checked.
  - Location: `serveDist` in `verify-first-paint.js` returns 404 when
    `relative === ''`; `routeFor` maps `index.html` to route `/`.
  - Realistic source: every real consumer build — `index.html` is the
    homepage, the primary page this leaf exists to protect (#336 hero LCP).
  - Consequence today: a hidden first-viewport hero on the homepage is never
    probed; the gate prints `ok` (verified above). The criterion-2 cases all
    use non-root routes, so the suite stays green while `/` is skipped.
  - Criterion hit: brief criterion 2 ("loads every built HTML route … fails
    each candidate hidden in pass A") and criterion 3 ("a built page"
    includes `index.html`).
  - Repair shape: let `resolveFile` handle the empty relative (its
    `index.html` candidate already resolves `dist/index.html`), and add a
    subset case that proves a finding fires on `/` — e.g., `run.js` copies
    `hidden-reveal.html` over `index.html` in a `hidden-index` dist subset
    and asserts `FIRST_PAINT_HIDDEN:/:` at both viewports (missing-case
    work, Handed-to-A material under the case exception).

## Nits

- N1 — the gate's lazy `await import('@playwright/test')` matches neither
  `import\s+.*playwright` nor any other scanner pattern, so the script's
  browser-control content is invisible to `default-browser-policy`
  independent of the allowlist. No consequence today (the file is listed
  under a documented exception); promotes to a Fix only if a scanner pattern
  for `import(` or `require` playwright lands, at which point the allowlist
  entry and doc entry still govern.
- N2 — `blocked` counter increments before `abort()` resolves; cosmetic
  only.
- N3 — `run.js` `pass` case cannot notice an unprobed `/` route today
  (index is plain-visible); subsumed by F1's repair, recorded so the gap is
  not forgotten if F1's fix lands differently.

## Verdict

`fix` — F1 blocks.
