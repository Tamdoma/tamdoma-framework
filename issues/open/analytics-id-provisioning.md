# Seeded Issue

## User Intent Snapshot

The operator wants providing public analytics identifiers (the GTM container ID, and in the GA4-direct alternative the GA4 measurement ID) to be as frictionless as possible: one obvious committed home that the operator edits, with the orchestrator telling them — at the correct point in the workflow — exactly where the value goes. These IDs are non-secret, stable per site, and rendered into client HTML; they explicitly do **not** belong in `.env`. The capability must hold across every blueprint that has an analytics phase, not just the one that exposed the gap.

## Observed Symptom

A site completed its analytics phase and shipped to production with the literal placeholder `GTM-XXXXXXX` inlined into every page. No step in the analytics path ever collected the real ID, and nothing failed loudly — the build, the consent-lifecycle gate, and deploy all passed while the analytics container was non-functional. The real value existed only in an untracked root `.env`, which Astro (rooted in the site subdirectory) never read and CI never received.

## Expected Behavior

During the analytics implementation phase, the framework should prompt the operator for the real public ID(s) and tell them precisely where the value lives, then bake that value into a committed, build-readable home so the production build inlines the real ID deterministically — with no `.env`, no dashboard env var, and no out-of-band CI configuration required. A missing or still-placeholder ID should fail loudly at build time, never ship silently.

## Violated Intent

Two framework promises were broken at once:

1. **Collection ownership.** The analytics path promises a working analytics implementation, but owns neither the step that collects the real ID values nor the step that tells the operator where to put them. It records env-var *names* and assumes the *values* will materialize at build time by some unowned mechanism.
2. **No-silent-misconfig.** The generated component guards on `gtmId && gtmId !== 'undefined'`, converting a missing ID into a silent no-op instead of a loud failure, so a misconfiguration ships undetected.

## Why This Is Systemic

This is not a one-off operator mistake. The contract is encoded in shared, blueprint-agnostic surfaces:

- `arch-create-analytics-config` records public IDs as environment-variable **names only** (`container.public_env.container_id`, `analytics.ga4.public_env.measurement_id`) and never captures or routes the values.
- `dev-build-astro/subroutines/analytics/*` generates a component reading `import.meta.env.PUBLIC_*` and appends a placeholder to `.env.example`, but no subroutine writes a committed sink the build will read.

Every blueprint with an analytics phase (`local-business-website`, `ecommerce-website`, `national-brand-website`, `advertising-landing-page`, and the `_template`) inherits these same subroutines, so every one of them carries the same latent failure.

The deeper defect is a **category error**: stable, non-secret, per-site public IDs are modeled with the machinery built for secrets and per-environment values (deferred env vars). That machinery requires a value-injection step the framework never owns. The fix is to reclassify these IDs as committed site configuration.

## Broken Systemic Contract

> The analytics implementation path must own the full lifecycle of every public ID it depends on: collect the value from the operator at the analytics phase, tell the operator where it lives, persist it to a committed build-readable home, and fail loudly if it is absent at build.

Today the path owns only the *declaration* of the ID's env-var name. The value's collection, placement, and presence-verification are all unowned, so the build silently inlines a placeholder.

## Scope Of The Problem

Systemic. The defect lives in the shared analytics subroutines and the config schema that every analytics-bearing blueprint consumes. Fixing the shared subroutines propagates to all blueprints by construction. The one site that shipped a placeholder this session is incidental evidence, not the scope — its local remediation (committing a value for that one site) is explicitly out of scope for this issue.

## Recommended Direction

Adopt a single committed public-config file as the canonical home for public analytics IDs (operator-selected mechanism), and make the framework own the surrounding lifecycle.

1. **Committed public-config sink.** Define one obvious committed file under the site (e.g. `src/data/analytics.public.json` or an equivalent typed config module) with self-describing named keys. The generated `Analytics.astro` reads its value(s) **directly from this committed config**, not from `import.meta.env`. This removes the env-var indirection entirely for these IDs and makes the value greppable, diffable, and reviewable. The `arch-create-analytics-config` schema should describe this committed sink as the home for the values rather than only naming env vars.

2. **Operator value-prompt at the analytics phase.** Add a step so the orchestrator prompts the operator for the real public ID(s) during the analytics implementation phase and names the exact file/key where the value is written. The number of values requested is container-type-driven (see constraint below): one ID for `gtm`, one ID for `ga4-direct`.

3. **Remove the silent fallback.** Replace the `gtmId && gtmId !== 'undefined'` silent no-op so that a missing or still-placeholder ID is a loud build-time failure. Extend the analytics verification gate to assert a real, non-placeholder ID is present in shipped output, so a placeholder can never pass gates and deploy.

4. **Cross-blueprint propagation.** Land all of the above in the shared subroutines (`dev-build-astro/subroutines/analytics/apply-config`, `analytics/gtm`, `analytics/ga4-direct`) and the shared config schema so every blueprint with an analytics phase inherits the capability without per-blueprint edits.

## Acceptance Criteria

- A committed, build-readable file is the single canonical home for public analytics IDs; the generated analytics component reads its value from that committed config, and a production build inlines the real ID with no `.env`, dashboard, or CI env configuration.
- The analytics phase prompts the operator for the real public ID(s) and states the exact file and key where each value is written.
- A missing or placeholder ID fails the build loudly; the analytics verification gate rejects shipped output that still contains a placeholder.
- The capability is present for every blueprint that has an analytics phase, delivered via the shared subroutines rather than per-blueprint duplication.
- Under `gtm`, exactly one operator value (the container ID) is requested and injected; the GA4 measurement ID and Clarity project ID remain GTM-side configuration and are not emitted as a second client script.

## Constraints And Exclusions

- **Single analytics script stack.** GA4 always runs *inside* GTM; the framework never emits both a GTM container and a standalone `gtag.js` GA4 stack on the same site. `container.type` stays mutually exclusive (`gtm` xor `ga4-direct`). Under `gtm`, the only operator-supplied, build-injected value is the GTM container ID; GA4 measurement ID and Clarity project ID stay GTM-side configuration.
- These IDs are non-secret and committed; secret-handling rules are unchanged and unrelated. Do not route public IDs through the secret env path.
- Out of scope: remediating the one site that shipped a placeholder (local fix); the Cloudflare dashboard/CI env-var injection automation (the committed-config direction dissolves that need rather than automating it); consent-mode default-policy compliance (tracked separately).
- Do not introduce a per-environment override layer now (YAGNI); the committed file is the source of truth. An optional env override can be added later only when a blueprint actually needs per-environment analytics.

## Sanitized Evidence Summary

During the analytics phase, the implementation path declared the public ID as an environment-variable name and generated a component that read it from the build environment, but no step collected the value, placed it in a committed build-readable location, or told the operator where it belonged. The build inlined a placeholder, and a silent presence guard plus a gate that checks consent wiring (but not ID presence) let the placeholder pass to production. The root cause is modeling stable non-secret public configuration as deferred environment variables whose value-injection step the framework never owns.

## Grounding Anchors

- `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`
- `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`
- `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`
- `.claude/skills/arch-create-analytics-config/subroutines/output/write-deliverables.md`
- `.claude/docs/reference-index.md`
- `website/astro.config.mjs`
- `website/src/data/` (committed site-data directory)
- `.claude/workspaces/website/blueprints/local-business-website.md`, `ecommerce-website.md`, `national-brand-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; `.claude/workspaces/global/blueprints/_template.md` (analytics-phase-bearing blueprints)

## Doc/Code Tensions

- **Placeholder vs "no placeholder" promise.** `arch-create-analytics-config/.../write-deliverables.md` validation asserts "No placeholder text in deliverables," yet the build path's `.env.example` ships `GTM-XXXXXXX` and that exact placeholder is what reaches `dist` when no value is supplied. The no-placeholder promise covers the config deliverables but not the value that actually renders.
- **`public_env` names a variable that nothing fills.** `config-schema.yaml` defines `container.public_env.container_id` / `analytics.ga4.public_env.measurement_id` strictly as "Environment variable NAME for…", but no subroutine in either skill writes those env values to any build-readable surface. The contract declares an input channel it never feeds.
- **Author already knew GA4 isn't injected.** The schema and `gtm.md` annotate the GA4 measurement ID as "for reference - configure inside GTM" and Clarity as "a Constant variable, not via environment variable," yet the container ID — the one value that *is* injected — has no committed home either. The single-injected-value reality is latent in the docs but not enforced anywhere.
- **Gate scope gap.** `verify-consent-lifecycle.js` gates consent wiring and is the only analytics gate, so a build with a placeholder container ID but correct consent wiring passes all gates and deploys. No gate asserts a real ID is present.
