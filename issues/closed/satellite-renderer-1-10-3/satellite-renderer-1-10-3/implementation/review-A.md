# Review A — satellite-renderer-1-10-3

**Base:** `246f42f36a484ba7aa3cc4a7103b67c90abb1100` (origin/main, post-refresh)
**Reviewed head:** `a5f63d213` (leaf tip: 13 commits, `Test-Change` citation on top)
**Scope:** `git diff origin/main..HEAD` — dev-render-satellite sources, tests, `renderers/1.10.3/` freeze, recorded expectations.

## Verification evidence

- Read: brief, design, plan, report; full product diff (`styles.ts`, `render-page.ts`, `site-dist.ts`, `context.ts`, `check-colour-allowlist.ts`, `render-sites.ts`, `modules.json`, `quickref.md`) and all test additions (`hero-photo`, `scheme-foreground`, `viewport-fit`, `phone-chrome`, `design-profiles` preload loop, `photo-emission`/`operator-photos-e2e` contract updates).
- Frozen bundle `renderers/1.10.3/render.js` embeds the final source (decode guard at `:18767`, `fontPreload` at `:18594`, `srcset` assembly at `:18773`).
- Report's `akrogon verify` receipt green on `eb93fd269`; criterion log names checked present under `implementation/check-r-*.log`.
- No `AREA.md` in the diff. `kit/quickref.md` gained one derivative line; paths named (`scripts/photo-gate.ts`, `dist/assets/`) exist. SKILL.md unchanged and still accurate (one-preload line holds).
- Spec checks: `isHeroScrimRgba` accepts only `0,0,0,0.65`; scrim branch requires `parts.length===0` so composite literals still flag; alias override scoped to `hero-scrim` selectors only. `.hero-scrim` emitted after `.hero-band-card` in the stylesheet so scrim padding/bg win by source order. `.bg-surface-*` emitted per scheme inside the correct light/dark blocks. `fontPreload` matches family+weight 400, returns `undefined` on miss. `hero-split` aside keeps `bg-surface-card` aliases. `overflow-wrap` excluded from `.text-role-muted` and from `.table-scroll` cells via later override.

## Findings

### F1 (Fix) — report.md misses statements criterion 6 names

Criterion 6 requires the report to name the input, the command, the Lighthouse version, the scores, the output path, and "states that it is not the #371 photo". `implementation/report.md` names version (12.8.2) and scores (100/100/96/100, LCP ~1.65s), but:
- never states the photo is not the #371 photo (required sentence);
- names no input path (`hero.jpg` provenance is only implied by the driver's copy source);
- names no output path (the rendered site / Lighthouse output location);
- does not record the command — the criterion and the proof-command rule want the invoked form, not just the `run-check` label.

Source: whoever consumes criterion 6's live proof post-merge (the only live-run criterion — its record is the report). Consequence today: the criterion's named record is incomplete; the artifact paths (`/tmp/lh-proof-1103/run.ts`, `scores.json`, `result.json`) exist but the report doesn't route to them. Consequence hits criterion 6's named requirement. Repair is a report edit only (check.fix territory — report, not product).

### F2 (Nit) — `hero-split` lede's white-on-scrim not asserted

Criterion 3: "the h1 and any lede the variant already emits render in white". `hero-split` emits `text(title + lede)` so its lede exists; `hero-photo.test.ts` asserts `ledeInScrim`/`ledeColor` only for `hero-lede` and `hero-band`. Deferred because `hero-split`'s lede is the same `.text-role-muted` under the same `--fg-muted: #fff` that the two asserted variants prove; the only missed failure mode is a split-only markup regression. A one-line `ledeInScrim`/`ledeColor` assertion on the `hero-split` branch would promote this to covered.

### F3 (Nit) — `.hero-band-card` class retained when a photo exists

Plan D4 says "the `.hero-band-card` wrapper is omitted only when a background photo exists"; implementation emits `hero-band-card hero-scrim`. The remaining band-card rule (`padding`, `border-radius`) is overridden by the later `.hero-scrim` rule except `border-radius: 0.5rem`, which rounds the scrim box slightly; design's binding ask (no `bg-surface-card` card, text on scrim) holds and criterion 3's test passes. Cosmetic; promotion needs a requirement that the scrim corners stay square.

### F4 (Nit) — open menu lost its slide-in transition

D3 replaced the transitioning `nav` with a fixed flex column; the `transition: transform 0.2s` and its `prefers-reduced-motion` counterpart disappeared, so the menu now appears instantly. Criterion 8 (visibility/overlap/taps) is unaffected. Promotion would need a documented motion requirement.

### F5 (Nit) — `selector.includes("hero-scrim")`/`hero-has-photo` substring match

The allowlist hero scope is a substring test, so a selector like `.my-hero-scrim-extra` would inherit the allowance. The tool guards generated output, not adversarial input; the generated selectors are exact. Promotion needs a hand-authored stylesheet case the gate actually admits.

## Verdict

`fix` — F1 only; criterion-6's named record is material to verification. F2–F5 are Nits.
