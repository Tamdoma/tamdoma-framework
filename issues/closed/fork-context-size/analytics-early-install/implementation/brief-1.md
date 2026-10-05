# Brief 1 — dev-build-astro flat analytics entries (unit A)

## 1. Goal

Install analytics in the website build: `page-assembly-prep` runs the four analytics subroutines flat right after `layouts`, each entry self-guards, `apply-config` reads the operator IDs from the integrations file and verifies installation last, and `component-build` carries the event markup rule. Plan decisions D1, D2, D3, D8; brief criteria 1, 2, 6.

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-build-astro/SKILL.md` `routes.page-assembly-prep` is exactly: `phases/plugin-dependency-setup`, `phases/layouts`, `analytics/consent-lifecycle`, `analytics/gtm`, `analytics/ga4-direct`, `analytics/apply-config`, `phases/pre-page-gate`, `prep/compute-batch-assignments`. `routes.analytics` becomes `[analytics/consent-lifecycle, analytics/gtm, analytics/ga4-direct, analytics/apply-config]` so the standalone route stays coherent.
2. Each of `subroutines/analytics/{consent-lifecycle,gtm,ga4-direct,apply-config}.md` opens its Process with a written guard: `offer_slug` bound → end this entry and log it as not applicable. Model on `subroutines/phases/layouts.md:44` and `prep/offer-reservation.md:63`.
3. `gtm.md` and `ga4-direct.md` then read `analytics_config_path` and guard on `container.type`: `gtm.md` ends/logs when type is not `gtm`; `ga4-direct.md` ends/logs when type is not `ga4-direct`. No subroutine invokes another; `apply-config.md`'s Step 5 "Dispatch to Provider and Consent Subroutines" is deleted and replaced by one sentence: providers run as their own route entries and each ends itself through its written `container.type` guard.
4. `apply-config.md` Step 2 ladder is replaced by: read `/.spec/shared/business/integrations/google-analytics.yaml`; `container.type: gtm` requires `gtm.container_public_id`, `ga4-direct` requires `ga4.measurement_id`; a missing or empty key for the configured type HALTs `MISSING_ANALYTICS_ID` naming the file and the key (nested names only). Keep the validity/denylist check (`scripts/analytics-id-rules.js`), the `spa_mode` sink write, and the `src/data/analytics.public.json` sink keys (`gtm_container_id` / `ga4_measurement_id`). Remove the `outputs.json`-first ladder and the AskUserQuestion fallback — greenfield is unreachable from website blueprints. Verification checklist (old Step 6) stays and now runs after the provider/consent entries because `apply-config` is the last analytics route entry.
5. Frontmatter: `analytics_config_path` becomes `required` on all four analytics docs (remove the duplicate from any `variants.when` block); `offer_slug` added as optional on all four with the same wording as `layouts.md`/`component-build.md` ("Bound offer slug (join mode)").
6. `subroutines/phases/component-build.md` gains optional input `analytics_config_path` (type path, "Path to analytics-config.yaml from arch-create-analytics-config") and one rule in its process: when `analytics_config_path` is supplied and the config's `tracking.custom_events` includes the `cta_click` event (selector `[data-track-cta]`), mark CTA elements with `data-track-cta` and `data-cta-location="<location>"`. Absent input or absent event → no markup, no halt.
7. `SKILL.md` subroutine catalog rows (analytics/apply-config, consent-lifecycle, ga4-direct, gtm) updated to flat-dispatch wording. Dev-build-astro kit docs (`kit/contracts.md`, `kit/quickref.md`, `kit/README.md`) updated only where their text describes the old apply-config dispatch or input sets (input-removal lesson: keep kit docs consistent with manifest changes).

## 3. Read-first

- `.claude/skills/dev-build-astro/SKILL.md` (routes ~line 280-300, context targets ~188-192, catalog ~335)
- `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md` (Steps 1-7, ladder at ~127-157)
- `.claude/skills/dev-build-astro/subroutines/analytics/{consent-lifecycle,gtm,ga4-direct}.md`
- `.claude/skills/dev-build-astro/subroutines/phases/layouts.md:44` — offer-guard pattern to copy
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` — inputs frontmatter + offer-scoped section :61-63
- `.claude/skills/dev-build-astro/subroutines/prep/offer-reservation.md:63` — guard wording
- `.claude/skills/_shared/common-boilerplate.md:88` — the guard sentence the route contract relies on
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (only these): `.claude/skills/dev-build-astro/SKILL.md`, `.claude/skills/dev-build-astro/subroutines/analytics/*.md`, `.claude/skills/dev-build-astro/subroutines/phases/component-build.md`, `.claude/skills/dev-build-astro/kit/*` (drift edits only).

Interfaces you consume (already exist, do not create):
- Integrations file `/.spec/shared/business/integrations/google-analytics.yaml` with nested keys `gtm.container_public_id`, `ga4.measurement_id`.
- `analytics-config.yaml` schema: `container.type` in `gtm|ga4-direct`, `privacy.consent.*`, `tracking.custom_events[]` with `name`/`selector`.
- Sink file `src/data/analytics.public.json` with keys `gtm_container_id` xor `ga4_measurement_id`, plus `spa_mode`.

No preceding worker output; this unit lands in wave 1 with no prerequisites. Shared test resource: none.

## 5. Do-not

- Do not touch `.claude/skills/arch-create-analytics-config/**` — that is the sibling unit's owned surface. Exception: a revised brief.
- Do not touch blueprints, hook tests, or `context-loading-coverage.md` — later unit.
- Do not add a new subroutine file, script, or helper; this leaf is prose/route composition only.
- Do not remove the `consent-lifecycle`/`gtm`/`ga4-direct` context-loading target entries in SKILL.md; they are already correct.
- Do not invent a `clarity` or `parent_account_id` read in apply-config: the site needs only the configured type's key; the GA4 measurement ID is the serializer's concern at execute time.
- Return a mismatch with evidence rather than widening scope; the exception is a revised brief from me authorizing it.

## 6. Ordered steps

1. `SKILL.md`: update `routes.page-assembly-prep` and `routes.analytics`; update the four catalog rows (criteria 1, wording part of 2).
2. `apply-config.md`: add offer guard; rewrite Step 2 to the integrations-file read; delete Step 5 dispatch (replace with the one sentence from criterion 3); renumber following steps; update Inputs/Validation/HALT tables to match (HALT names file + key for configured type). Criteria 2, 4.
3. `consent-lifecycle.md`: offer guard; `analytics_config_path` required; state it parses `privacy.consent.*` from the config. Criteria 2, 5.
4. `gtm.md`, `ga4-direct.md`: offer guard then `container.type` guard at Process head; `analytics_config_path` required; remove "Invoke from apply-config" framing where it describes nested dispatch. Criteria 2, 3, 5.
5. `component-build.md`: optional input + markup rule (criterion 6).
6. Kit docs drift check (criterion 7): grep kit files for "apply-config"/dispatch/analytics input lists; edit only stale claims.
7. Run the changed-tests command below; commit one commit.

Advisory size: ~7 files, under 35 turns.

## 7. Commands

```
AKROGON_BASE=e3b3d39b425db79e46ac39ae9f2be6ec26b20e12 bun run hooks:parity && bun run contracts:verify
```

(run inside your worktree; deps already installed)

## 8. Done-when

All criteria observable in the diff; the command above exits 0; one commit on detached HEAD. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
