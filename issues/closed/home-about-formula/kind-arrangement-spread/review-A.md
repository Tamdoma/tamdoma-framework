# Review A: kind-arrangement-spread

Base: `fe9b363b37` (origin/main at review). Reviewed head: `1af01afbd6` (2 commits: `dd24abc` tests, `1af01af` product).

## Verification evidence

- `check homepage-directions: 0` — 23/23 pass, including all 7 new `declared kind arrangements` cases.
- `check design-prep: 0` — 35/35 pass after A's cited expectation corrections.
- `check design-instructions: 0` — 17/17 pass, including verbatim rule, repair clause, spec key, container binding.
- `check chain-spine: 0` — 9/9 pass; committed fixture and seed specs pass the real gate and `--spec`.
- `check fixture-network: 0` — full replay suite PASS (~30 s runner).
- `check repair-regressions / site-design-network / unit-path-authority / record-design-step-timing / photo-gate / chrome-gate: 0` — all migrated suites green.
- `akrogon verify` → `verify leaf 1af01af…: green` (checks receipt present).
- No grants, no paid launches, no live operations (design 4a) — count line: none needed.

## Judgment

D1–D8 hold in the diff:

- `arrangements` is a sibling map keyed to sitemap kinds; refusals name site and kind; `kinds`/idea checks untouched (criterion 1).
- Spread counts participants per sitemap kind (correct denominator — `blog_post` 3-of-4 case proves it), ≥2 values and `floor(2n/3)` cap for kinds used by ≥3 sites, naming kind and participating sites; 1–2-site kinds skip the loop (criterion 2).
- `ARRANGEMENT_SPREAD_RULE` exported once, `checkSubroutines` refuses a `network-plan.md` missing it, staged-drop test proves the refusal fires; repair paragraph scopes arrangements-only violations to value add/replace (criterion 3 — instruction-level per the plan's recorded limitation).
- Spec carries `arrangements` verbatim beside lockup/pinning; `SITE_KEYS` accepts it both ways; site-design and repair docs bind the container arrangement; no `layout:` token (criterion 4).
- Committed fixture JSON and seed YAML carry arrangements keyed to sitemap kinds, gated by the real check inside the spine test; fixture-network replay PASS (criterion 5).

Diff is minimal and inside the design's owned surfaces; exclusions respected (no package check, no renderer/writer/template/client/recording changes). `check-site-design.ts`/`site-design.ts` confirmed unkeyed on spec — `arrangements` is inert there (D8). AREA.md unchanged and still accurate (its spec line covers only the pinning check). No `AREA.md` in the diff. No lesson claims. Report is complete: commands, head/base, corrections, limitations.

Test-correction trailer on `1af01af` cites the real validator output (missing kind now yields idea + arrangement refusals; repair clause matches on the `arrangements` field name) — legitimate expectation corrections, not weakened criteria.

## Docs check

Changed behavior is the directions schema, spec emission and instruction text; all documented claims updated in `network-plan.md`, `site-design.md`, `site-design-repair.md`, `SKILL.md`, `HAND-WRITTEN.md`, and the `check-homepage-directions.ts` docblock. No wrong claim found.

## Nits

None held worth recording (message-wording and inert-field notes are recorded in the plan's limitations already).

## Verdict

ready
