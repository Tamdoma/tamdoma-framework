# One fast essentials pass per blueprint, and a guard against heavy tests coming back

## Question

The operator, via watch t1xw, 2026-12-07: "The idea is to have a minimal check per blueprint that will check the most important parts really really fast ... Just so we have some kind of a full blueprint pass of the essentials." After heavy-out and the cuts, merge verify runs no end-to-end check. The kept spines are on `verify-on-demand.txt`, and full builds are ruled out. The operator allows a better design if it is more elegant, faster and cheaper.

Blueprints on main: website (local-business, national-brand, ecommerce, technical-seo-fix), seo (satellite-network-v2, backlink-portfolio-audit, data-led-pr-campaign, live-site-audit, technical-seo-audit), landing-pages (advertising-landing-page), pitch (client-pitch-presentation), strategy (journey-strategy-audit). One precedent exists: `.claude/workflow/scripts/test-satellite-network-blueprint.ts` walks the satellite blueprint with stub builder, browser, deployer and clock, and took 2.12 s at land (heavy-out log-times.json:965). Recording replay exists: `_shared/scripts/recording-replay.ts`, at 0.14 s.

1. Shape.
   - (a) One stubbed walk per blueprint in the precedent's form. Each walk runs the blueprint's phase list on a minimal recorded sample through the real gates, validators and scripts. Builds, browsers, deploys and models are stubs, with no build and no browser.
   - (b) Replay each blueprint's recorded walk through `recording-replay.ts`.
   - (c) The watch's sketch: a tiny pass on a minimal sample input, run only when that blueprint changes.
2. When it runs: (a) every merge, if all walks together stay under a fixed time; (b) only when the blueprint's files change, through verify-scope-gate.
3. The guard against heavy tests coming back:
   - (a) No new leaf. verify-scoped-collapse already holds it: K1 stubs and launcher refusals, the K2 10 s limit, K3 counts.
   - (b) Add a cheap static guard that fails a new test spawning astro build or dev, wrangler, workerd or a browser outside a short allowlist.
4. Leaves and order against verify-scoped-collapse and verify-scope-gate: one harness leaf plus one leaf per workspace, one leaf, or other.

### Carries

scoped-verify Taken (L1 a one-time end-to-end proof when a capability is first built, L2 small deterministic tests, K1 to K3), the 2026-12-07 no-lifecycle correction in cut-order.md, seat-full-verify Taken.

## Findings

slots/essentials-B.md, essentials-C.md, essentials-D.md.
- All three reject (b). `recording-replay.ts` replays recorded Wrangler argv and output, not walks (`.claude/skills/_shared/scripts/recording-replay.ts:1-6`).
- The precedent mostly checks stub arrays (`test-satellite-network-blueprint.ts:669-675`, C, D). Copying it per blueprint adds about 10,000 test lines (B).
- The precedent and the reduced spines (schema, csp, composition, media-intake, 2.87 s together) sit on `verify-on-demand.txt` (`:18-22`, `:103`), so no merge runs them (B F2, C).
- Five tests already check blueprint structure (`blueprint-resolution.test.ts` and four siblings, B F5). Recordings to reuse are in `.claude/hooks/tests/fixtures/` (B F4).
- K1 is not live yet: verify-scoped-collapse has not landed (B F3, D).

## Taken

Taken 2026-12-07 by A. The operator gave A and B, C, D freedom to design (watch t1xw). All three converge.

1. One table-driven walk, not one script per blueprint (B, C), built beside `blueprint-resolution.test.ts`.
   - The driver reads each blueprint's own phase list. Each blueprint adds only a small data folder: a minimal sample input and tiny recorded producer outputs.
   - Per phase, the walk runs the real resolver, the handoff schema, the real validators and gates on the recorded output, and advance's refusal of a missing declared output. Checkpoints stop.
   - Only outside work is stubbed: model, build, browser, deploy, purchase and network. There is no build and no browser.
   - Each blueprint row plants one wrong input and shows the consumer refuses it before any side effect (D). A stub call count alone proves nothing.
   - Essentials per family (B, D):
     - website: route-bound gates on a tiny recorded dist, and the selected page reaching verified output.
     - landing: the offer form and analytics action, and offer-slug collision refused.
     - satellite: approve before purchase and deploy, reject, a per-site halt, partial deploy recovery.
     - seo audits and data-led PR: missing credentials refuse, the spend gate stops, the report is written from a recorded pull.
     - pitch and strategy: the recorded deliverable is accepted, and only reviewed output is promoted.
   - Existing fixtures and recordings are reused. The satellite precedent's stubs feed its row, and the old script is deleted when the row covers it.
2. (a) Every merge. All rows together stay under 10 s (B), each case under K2's 10 s. The scope gate is log-only for 50 lands, so (b) cannot run yet.
3. (a) No new guard. verify-scoped-collapse's K1 (stub launchers first on PATH, launchers refuse before side effects), K2 (10 s limit) and K3 (test counts against the base) block new heavy tests at run time. scoped-verify rejected a static scan as the lock (`scoped-verify.md:60`). Until the collapse lands, nothing blocks them, so it stays first in line.
4. Leaves:
   - The four reduced spines (schema, csp, composition, media-intake) come off `verify-on-demand.txt` back into merge verify. This is a door note on verify-scoped-collapse, which owns the lanes. It is not a new leaf (C).
   - `blueprint-walk`: the driver, the website rows and the satellite row. Blocked by verify-scoped-collapse.
   - `blueprint-walk-rows`: the other rows as data (landing, pitch, strategy, the four seo audits and data-led PR). Blocked by `blueprint-walk`.
   - Neither waits on verify-scope-gate, and both run beside it. Both follow the 2026-12-07 no-lifecycle route.
