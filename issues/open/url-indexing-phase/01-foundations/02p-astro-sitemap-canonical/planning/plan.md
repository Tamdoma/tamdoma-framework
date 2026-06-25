# Planning Brief

Parent seed: `issues/open/implement-seo-indexing.md`
Series: `issues/open/url-indexing-phase/`
Phase: `01-foundations`
Issue root: `issues/open/url-indexing-phase/01-foundations/02p-astro-sitemap-canonical/`

## User Intent Snapshot

**Requested change.** Ensure a website's live `sitemap.xml` emits **canonical absolute URLs** (host == the canonical custom domain) so the indexing phase submits real, canonical URLs — not `workers.dev` or `[your-domain]` placeholder hosts.

**Outcome sought.** At go-live, the production Astro build resolves `site` to the canonical custom domain, so the deployed `sitemap.xml` lists canonical-host absolute URLs.

**Why this matters now.** The indexer's host-match guard (leaf 01) HALTs on a wrong-host sitemap. Without this leaf, every blueprint would HALT at the indexing checkpoint on the first real go-live, or worse, burn credits on non-canonical URLs.

**Constraints and exclusions.** No new sitemap library (the template already wires `@astrojs/sitemap`). No edit to the three blueprints (phase 02) or the indexer skill (leaf 01). Do not weaken the existing local-dev/staging `site` resolution.

**Decision trigger.** Operator approval; "done" when a go-live build provably yields a canonical-host sitemap.

## Operator-Locked Decisions (from the planning grill, 2026-06-25)

1. **Sitemap correctness is IN scope** (not the seed's "out of scope; subroutine HALTs"): "Canonical site + host-match guard." The build-time `site` canonicalization is THIS leaf; the host-match guard is leaf 01.
2. The fix targets the **go-live production build**, where the canonical custom domain is known.

## Observed Symptom

`@astrojs/sitemap` is already wired in `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`, and `site` resolves as:
`site: process.env.SITE || process.env.CF_PAGES_URL || SITE || 'https://[your-domain].com'`.
At deployment bring-up the build runs against `workers.dev` (via `CF_PAGES_URL`), and nothing guarantees `process.env.SITE` is set to the canonical custom domain at the go-live build. So the emitted `sitemap.xml` can carry the `workers.dev` host or the unreplaced `[your-domain]` placeholder — absolute, but wrong.

## Expected Behavior

At go-live, the production build sets `site` to the canonical custom domain (the deploy go-live config already carries `canonical_host`, e.g. `www.example.test`), so the deployed `sitemap.xml` lists canonical-host absolute URLs. Local dev and staging behavior are unchanged (the `process.env.SITE` override sits first in the existing resolution order, so this is additive).

## Scope Of The Leaf

- `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs` — confirm/clarify the `site` resolution so a canonical `SITE` env wins at production build (already first in the chain); document the go-live expectation.
- `.claude/skills/dev-cf-workers-deploy` go-live path — inject `SITE = canonical_host` into the production build environment so the deployed sitemap is canonical, and rebuild if the bring-up `dist/` was produced with a non-canonical host. **(Open item: confirm the exact build/rebuild point in the go-live subroutine — see Decision Framing.)**
- A verification that the deployed/built `sitemap.xml` host equals the canonical domain.

Out of scope: the indexer skill (leaf 01), blueprint markdown (phase 02), any new sitemap dependency.

## Non-Goals

- No change to local-dev or staging `site` resolution behavior.
- No new sitemap integration or plugin.
- No blueprint edits; no indexer-skill edits.

## Deliverables

1. A go-live build that resolves `site` to the canonical custom domain (canonical-host sitemap).
2. A verification (script or gate) asserting the emitted `sitemap.xml` host == canonical domain.
3. Documentation of the go-live `SITE` expectation in the dev-build-astro kit and/or deploy go-live notes.

## Inputs Reviewed

- `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs` (the `site` resolution order; `@astrojs/sitemap` already wired).
- `.claude/skills/dev-build-astro/kit/pattern-env.example` and `kit/README.md` (URL resolution order: `process.env.SITE` -> `CF_PAGES_URL` -> `.env SITE` -> hardcoded fallback).
- `.claude/skills/dev-cf-workers-deploy` (go-live carries `canonical_host`; custom-domain attach/cutover evidence).
- `.claude/docs/secret-env-operator-setup.md` (env transport conventions).

## Findings

- **F1.** The sitemap plugin is present; the gap is purely the `site` *value* at the production build. The fix is to feed the canonical host, not to add machinery.
- **F2.** The deploy go-live config already knows `canonical_host` (seen in `dev-cf-workers-deploy/test/deploy-core.test.ts`: `canonical_host: "www.example.test"`), so the canonical value is available to inject as `SITE` at go-live.
- **F3.** Because `process.env.SITE` is first in the resolution order, setting it at the go-live build is additive and does not disturb local/staging.
- **F4.** The bring-up `dist/` may predate the canonical host; if go-live reuses that `dist/` without rebuilding, the sitemap stays non-canonical. Whether go-live rebuilds is the key open item.

## Decision Framing

1. **Where to inject `SITE` and whether to rebuild at go-live.** Option space: (a) deploy go-live sets `SITE=canonical_host` and triggers a production rebuild before custom-domain attach; (b) the build is already canonical-aware via deploy config and only a verification is added. Resolving this requires reading the go-live subroutine prose; named here as an open item rather than guessed.
2. **Verification surface.** A standalone fixture-driven script vs a `dev-build-astro` verification gate vs a `dev-cf-workers-deploy` go-live evidence check. Prefer reusing an existing verification surface over a new one.
3. **Placeholder hardening.** Whether to also fail the build when `site` resolves to the literal `[your-domain]` placeholder (defense in depth), or rely solely on the canonical-host check.

## Detailed Checklist

### Workstream A — Canonical `site` at go-live
- [ ] Confirm `pattern-astro-config-template.mjs` `site` order keeps `process.env.SITE` authoritative at production build.
- [ ] Inject `SITE = canonical_host` into the go-live production build env in `dev-cf-workers-deploy` (resolve open item #1: build/rebuild point).
- [ ] Ensure the deployed `dist/sitemap*.xml` is produced from the canonical-host build (rebuild if bring-up `dist/` is non-canonical).

### Workstream B — Verification
- [ ] Add a check asserting the emitted/deployed `sitemap.xml` host == canonical domain; HALT on mismatch or placeholder host.
- [ ] Fixtures: canonical pass, `workers.dev` fail, `[your-domain]` placeholder fail, relative-entry fail.

### Workstream C — Docs
- [ ] Document the go-live `SITE` expectation in `dev-build-astro/kit/README.md` and/or deploy go-live notes (no secret values).

### Preservation constraints
- [ ] Do not change local-dev/staging `site` resolution.
- [ ] Do not edit the three blueprints or the indexer skill.
- [ ] Do not add a new sitemap dependency.

## Acceptance Criteria

- A go-live production build resolves `site` to the canonical custom domain; the deployed `sitemap.xml` lists canonical-host absolute URLs.
- A verification asserts sitemap host == canonical domain and fails on `workers.dev`, `[your-domain]` placeholder, and relative entries.
- Local-dev and staging behavior unchanged.
- `bun run hooks:typecheck` and any new fixture verifier are green.

## Constraints And Exclusions

- IN scope per grill ("Canonical site + host-match guard"); the host-match guard itself belongs to leaf 01.
- No new sitemap library; reuse `@astrojs/sitemap`.
- No blueprint or indexer-skill edits.

## Done Means

A freshly gone-live site serves a `sitemap.xml` whose URLs all carry the canonical custom domain, so leaf 01's host-match guard passes on a correctly configured site.

## Grounding Anchors

- `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`
- `.claude/skills/dev-build-astro/kit/pattern-env.example`
- `.claude/skills/dev-build-astro/kit/README.md`
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
- `.claude/docs/secret-env-operator-setup.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- **Seed "out of scope; subroutine HALTs" vs grill "in scope."** The operator chose to fix the root cause (canonical `site` at go-live) in addition to the leaf-01 guard. Resolved: this leaf owns the build-time canonicalization; leaf 01 owns the runtime host-match guard.
- **"Absolute URL" framing (seed) vs real failure mode.** The real risk is a wrong-but-absolute host, which an absolute-only guard misses. Resolved by host-equality checks on both build (here) and submit (leaf 01).
- **Go-live rebuild behavior unconfirmed.** Named as open item #1 rather than invented; requires reading the go-live subroutine during implementation planning.

## Addendum Log

- 2026-06-25: Materialized from parent seed after planning grill. Scope expanded per operator decision "Canonical site + host-match guard." Go-live `SITE`-injection/rebuild point recorded as an open item.
