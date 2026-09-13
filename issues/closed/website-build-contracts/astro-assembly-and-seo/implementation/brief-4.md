# Brief 4: derived spa_mode + single CSP header set in analytics-config.yaml

## 1. Goal

Criterion 5, analytics half. `spa_mode` stops being an operator input and is derived from the built project; `arch-create-analytics-config` decides CSP posture once and writes the full header set to `analytics-config.yaml` so deploy copies it verbatim.

Design conflict F1 (from plan.md, flagged for review): the criterion says "derived from `astro.config.mjs` in `prep/analyze-requirements`", but `analyze-requirements` runs at blueprint phase 20 (`analytics-config`) before the Astro project exists (phase 21+). The derivation therefore lands in `dev-build-astro/subroutines/analytics/apply-config.md`, which runs inside the built project and reads `astro.config.mjs` plus layouts. `analyze-requirements` drops the input and emits the framework default.

## 2. Acceptance criteria

1. `prep/analyze-requirements.md`: `analytics_requirements.spa_mode` is no longer read (Step 3 loses the `== false` branch); `tracking.spa_mode` is emitted as the framework default `true` (kit `enableViewTransitions` default) with a comment that `analytics/apply-config` reconciles it against the built project. Step 0d's derived requirements keep `spa_mode: true` with the same comment.
2. `analytics/apply-config.md`: new step derives `spa_mode` — `true` when `astro.config.mjs` or any `src/layouts/*.astro` references `astro:transitions` (`ClientRouter`/`ViewTransitions`) and no layout sets `enableViewTransitions={false}`; `false` otherwise. The derived value is written to `src/data/analytics.public.json` as `spa_mode` alongside the provider key, and the "only the selected provider key" line is updated.
3. `analytics/gtm.md` and `analytics/ga4-direct.md`: the `astro:page-load` `page_view` listener is emitted only when `analytics.spa_mode` is true; when false, standard page-view tracking on full loads applies (no listener). Update the component templates and their checklists.
4. `output/security-hints.md`: decides the inline-script posture once — kit ships `is:inline` analytics/layout scripts and `experimental.csp` is off by default, so `script-src` and `style-src` carry `'unsafe-inline'` — and renders the complete `Content-Security-Policy` header value from `csp_hints`. Output gains `security.headers` (a map of header name → value, at minimum `Content-Security-Policy`).
5. `kit/templates/analytics-config.yaml.j2` gains `security.headers:` under `security:` populated from the new output; `output/write-deliverables.md` populates it.
6. `bun run test:analytics-apply-gate && bun run test:analytics-id-gate` pass.

## 3. Read-first list

- `.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md` (Step 0d ~line 172, Step 3 ~line 249, outputs list ~line 41)
- `.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md` (csp_hints build, Step 6 inline note)
- `.claude/skills/arch-create-analytics-config/subroutines/output/write-deliverables.md` (~line 33 csp_hints, ~line 109 spa_mode)
- `.claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2` (tracking/security blocks ~lines 38-55)
- `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md` (Step 2 public-id sink, config schema ~line 180)
- `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md` lines ~80-95, `ga4-direct.md` lines ~70-80 (listener emission)
- `implement-issue/ponytail.md`

## 4. Change list

- `analyze-requirements.md`: remove the `analytics_requirements.spa_mode` read; Step 3 becomes "spa_mode = true (framework default; reconciled by analytics/apply-config)"; keep `tracking.spa_mode`/`tracking.spa_event` outputs.
- `apply-config.md`: add "Derive spa_mode" step between Steps 3 and 4; write `spa_mode` into `analytics.public.json`; fix the "only the selected provider key" wording.
- `gtm.md`, `ga4-direct.md`: gate the `astro:page-load` listener block on `analytics.spa_mode === true`; update notes/checklists.
- `security-hints.md`: new step deciding posture (`unsafe-inline` for script-src + style-src, documented reason) and emitting `security.headers."Content-Security-Policy"` rendered from the directive lists; keep `csp_hints` output unchanged.
- `analytics-config.yaml.j2`: add `headers:` map under `security:`; `write-deliverables.md` populates it.

## 5. Do-not

- Do not read `astro.config.mjs` inside `analyze-requirements` — the project does not exist at that phase (this is the flagged design conflict; do not "fix" it silently).
- Do not remove `tracking.spa_mode` from analyze-requirements outputs — `write-deliverables`, `fetch-docs`, and the j2 template consume it.
- Do not emit nonces/hashes — the kit has no nonce plumbing; `unsafe-inline` is the honest posture.
- Do not touch `deploy-core.ts` review-csp code (Lens contract, different concern).
- Return a mismatch instead of changing scope; exception is a revised brief from B.

## 6. Ordered steps

1. `analyze-requirements.md` (drop input read, default + reconciliation comment).
2. `security-hints.md` (posture decision + `security.headers` output) → `analytics-config.yaml.j2` + `write-deliverables.md`.
3. `apply-config.md` (derive + write `spa_mode`).
4. `gtm.md` + `ga4-direct.md` (listener gated on `analytics.spa_mode`).
5. Run the commands in §7.

Advisory size: 6 files, under 25 turns.

## 7. Commands

`AKROGON_BASE=cfd5029ca21fc0681076b438ac56f8f443f2d183 bun run hooks:parity && bun run contracts:verify`
`bun run test:analytics-apply-gate && bun run test:analytics-id-gate`

## 8. Done-when, evidence and report

spa_mode is derived in apply-config and written to `analytics.public.json`, listeners gate on it, `analytics-config.yaml` carries `security.headers` with the rendered CSP, analyze-requirements no longer reads the input, gate tests pass.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
