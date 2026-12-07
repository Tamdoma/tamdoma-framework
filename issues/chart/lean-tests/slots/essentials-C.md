# Blueprint essentials & heavy guard — Slot C

## Picks

- **Q1: Better design (hybrid, not (a)/(b)/(c)).** `(b)` fails because `.claude/skills/_shared/scripts/recording-replay.ts:1-6,74-104` only replays Wrangler CLI argv/stdout, not blueprint walks. `(a)` risks stub theater: `.claude/workflow/scripts/test-satellite-network-blueprint.ts:669-675` mostly checks toy arrays (`built.length === 5`) instead of real skill gates, and writing 12 custom walkers before `lean-walk-control` causes churn. Instead: (1) re-wire the already-reduced fast spines off `verify-on-demand.txt:18-20,22` (`schema`, `csp`, `composition`, `media-intake` run 2.87 s total, `cut-heavy-hooks-shared/review-B.md:368`); (2) add one shared table-driven blueprint walker extending `.claude/hooks/tests/blueprint-resolution.test.ts:93-102` (real phase order, handoffs, checkpoints, gate bindings) plus one real fast validator/script call per family on tiny recorded inputs.
- **Q2: (a) Every merge** (keep total <5–10 s). `verify-scope-gate/brief.md:5` is log-only for 50 lands and 75% of lands hit shared roots (`scoped-verify.md:50`), so always-on fast essentials beats deferred scoping.
- **Q3: (a) No new leaf.** `verify-scoped-collapse/brief.md:12,51-58` already blocks new heavy tests at runtime via K1 (`spec-sandbox-preload.ts` PATH stubs + launcher refusals), K2 (10 s cap), and K3 (unwired/new test files fail `cheap` without a reason file). Static scans `(b)` were rejected (`scoped-verify.md:51,60`) and easily bypassed by spawns (`review-B.md:27`).
- **Q4: One leaf after `verify-scoped-collapse`** (parallel with `verify-scope-gate`), avoiding 6+ workspace leaves before `lean-walk-control`.

## Essentials per blueprint family (plus existing assets)

- **website (4):** phase/checkpoint/handoff walk + existing reduced spines (`ia-spine.test.ts`, `client-voice-spine.test.ts`, `composition/csp/schema/media-intake` spines, `verify-on-demand.txt:18-20,22`) + P11 leak/boundary gates; add tiny fixture check for `technical-seo-fix`.
- **seo (5):** satellite approval/halt (`test-satellite-network-blueprint.ts:554-567`, `satellite-review-spine.test.ts`); existing `backlink-audit-spine.test.ts`, `technical-seo-spine.test.ts`, `test-audit-live-site/test/live-site-audit-e2e.test.ts`; add tiny recorded pass for `data-led-pr-campaign` (no existing fixture).
- **landing-pages (1):** existing `dev-build-astro/test/offer-{reservation,scoping,forms,privacy}/` + P11 noindex/leak checks.
- **pitch (1):** phase walk + `dev-create-pitch/scripts/verify-markdown-leak.js` and `verify-pitch-motion-mount.js` on tiny HTML (no recordings exist).
- **strategy (1):** phase walk + `test-audit-journey-strategy/scripts/test/diffusion-scorer.test.ts` on minimal input (no recordings exist).
