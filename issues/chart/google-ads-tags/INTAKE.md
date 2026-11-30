# Intake: google-ads-tags

## Scope

Native Google Ads conversion tag support in arch-create-analytics-config (awct with AW conversion ID and labels, Conversion Linker), under the seed decision in forks/seed-decision-948.md. One destination: the framework repo.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#948
- Operator: door message 2026-11-30 (t1xr)

## Source: operator door message 2026-11-30

Let's chart #948. The conusmer repo just published this issue. Use Claude Fable 5 Medium Effort and AGY Neon High Effort as consultants. Full autopilot mode. When you're done with each chart, use Akrogon next and notify the watcher agent, w-framework.

## Source: Tamdoma/tamdoma-framework#948

# arch-create-analytics-config has no native Google Ads conversion tag support (awct, Conversion Linker)

Source: Tamdoma/tamdoma-framework#948
URL: https://github.com/Tamdoma/tamdoma-framework/issues/948

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-30)

- Native Google Ads conversion tags (awct with AW conversion ID + labels, Conversion Linker) are not built now: no client has supplied an AW ID and labels to prove them.
- The canonical method for landing pages is GA4 key events `generate_lead` and `phone_call` imported into Google Ads through a GA4-Ads link, recorded as `google_ads: {method: ga4_import | none, customer_id, source}` in `google-analytics.yaml` and verified by a `googleAdsLinks` readback (`ADS_LINK_MISSING`).
- Build native Ads tags when a client supplies an AW ID and conversion labels.

Done when: a client-supplied AW ID and labels can be configured, published and proven by readback through arch-create-analytics-config.

## Observation

`arch-create-analytics-config` cannot create Google Ads conversion tags. The desired state and the GTM apply create only GA4 tag types; there is no awct or Conversion Linker support, and the landing blueprint's old `ad-pixel-config.md` requirement was never read by the skill. Landing pages exist for paid ads, so ad conversions currently reach Google Ads only through the GA4 key-event import.

## Location

- `.claude/skills/arch-create-analytics-config/` (planning desired state, `scripts/apply-gtm-api.ts`, CSP contributions)
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` (Analytics Apply Group, `google_ads` record)
- `.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md` ~256-280 (consent mode)

## Reproduction

Run the landing-pages blueprint analytics phases for a client that has a Google Ads AW conversion ID and labels. There is no input or tag type to configure them. Frequency: every run.

## Expected behavior

Not provided beyond the operator decision: a new `google_ads.method` value for native tags, desired-state tag types for awct and Conversion Linker, CSP contributions (`googleadservices.com`, `googleads.g.doubleclick.net`), apply readback, and gclid handling.

## Urgency

Low while no client supplies AW IDs. Workaround: `google_ads.method: ga4_import` (GA4 key events imported into Google Ads via a GA4-Ads link).

## Suspected cause

No supported hypothesis for a defect; this is a missing capability. Contributing condition: `analyze-requirements.md` ~256-280 makes `consent_required` true when `ad_tags` is truthy or any provider outside {ga4, gtm, clarity} is set, which forces `simple_banner` with a denied default even for US-only sites. Native Ads tags would need that consent interaction settled.
Whose view: agent (joint review by two agents, approved by the operator).
Files read: `.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md` (installed consumer copy in Tamdoma/buffalo-exterminators, synced from this framework).
Not inspected: Google Ads API conversion action readback options.
Related reports: none found (Tamdoma/tamdoma-framework, searches "Google Ads conversion", "awct conversion linker", "ad-pixel-config", all states, limit 10; own reports since 2026-11-28, limit 30).

## Agent findings

- Pull 2026-11-30T14:56:52Z: `framework: 27 open issues pulled`. #948 is in no leaf `sources` and no chart intake.
- The seed holds `## Operator decision (Ivan Juras, 2026-11-30)`; author `ivanjuras` reads `admin`, no body edits, so it counts (forks/seed-decision-948.md).
- `ga4_import`, `googleAdsLinks` and `ADS_LINK_MISSING` are absent on main (HEAD be77b7cccd) and present only in uncommitted changes in the main checkout (410 changed paths, analytics-config and dev-build-astro among them, files modified 2026-11-30 ~14:34Z). The door does not touch them.
- No awct, Conversion Linker or googleadservices text exists in `.claude/skills` or `.claude/workspaces` on main or in the working tree.
