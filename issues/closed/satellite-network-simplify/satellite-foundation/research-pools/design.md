# Design: research-pools

## Binding decisions, verbatim

### Chart destination (satellite-network-simplify CHART.md)
A fresh satellite network goes from config to deploy-ready through fewer phases, where scripts do all deterministic work and agents only do judgment. A checked-in fixture network with real producers (every site type, a non-hvac geography, depth-2 pages) passes in framework:verify:core. The live satellite reports are resolved by that redesign or by named point fixes inside it. Core stays: operator-supplied identity, real frozen providers, individually built MPA sites, final-byte audit, one human gate, hash-bound deploy, resumable operations.

### process-shape Q1, amended by leaf-shape Q33
Q1 (2026-09-25, operator "1a"): adopt the 8-step network shape, migrated piece by piece behind the fixture network; running networks finish on their recorded contract. Reason: recommended option, simplest shape that keeps the core.

Target named in the question: "research (agent once: providers, niche/geography pools, authority citations)".

Agreed with Q1 (process-shape.md): "research agent writes frozen niche/geography pools like providers (A conceded operator packs)". Machinery fit: "Research: one fork per network (all)."

Q33 (below) amends Q1's domain step.

### leaf-shape Q32-Q34 (operator 2026-09-26: "Answer is all recommended. Lets go")
- Q32 A: Fable's proposed shape (review-fable D, 10 leaves: fixture-network, research-pools, plan-script, design-tokens, content-batch, satellite-build, satellite-review, blueprint-route, legacy-scoped-style, live-replay) plus B1-B8 from slots/leaf-review-rebuttal-B.md. All ledger writers use one existing atomic ledger-update primitive. The gate-owned C3 envelope carries a per-site review-results section with reviewed build, dist and capture hashes. Renderer version mismatch halts with two resolutions: run the pinned release, or approve and record an upgrade.
- Q33 A: amends Q1's domain step. The plan fixes each site's domain name, the operator approves it with the plan, purchase buys exactly that name or halts for that site, and nothing is rebuilt after the human gate.
- Q34 A: the renderer emits colour only through the checked token variables, including hover, focus and responsive rules and template-supplied CSS. A static test fails on any other colour value. The token script proves every pair, including hover and focus values.

Reason: the smaller split removes the cross-leaf interfaces that caused most gaps, and each B fix closes a failure shown in code.

### Agreed change carried (simplify slots)
T3: "Niche/geography pools become a frozen, sourced network artifact written once by the research agent, like providers. HVAC/phoenix stays as test fixture (B,F; A had operator packs and concedes: no new operator burden)."

### Core kept (simplify slots K1)
"Operator-supplied identity only; real providers from a frozen file, client first, no Review/Person markup."

### Bug disposition (CHART.md), lines landing here
Resolved by the redesign: #39, #40.3.

### Chart decision (satellite-update-loop, fork update-loop)
- Q40 A (operator 2026-09-26 "40a"): re-run satellite-network-v2 on the live network. The run derives the affected sites from ideas applied this cycle and only those are planned, written, built, reviewed and deployed. Peers are read-only comparison inputs. Handed-off sites are excluded before plan. Legacy 0.3.0 networks stay on their old path.
- Q41 A (operator "41a"): `--apply` applies every valid idea automatically, keyed by suggestion-run identity plus idea ID and bound to the source page hash. A dilutor idea resolves its source pages from current content and the judgment worker picks one pool replacement, or the idea is rejected. The operator reviews the finished pages at the gate.
- Q42 A (operator "42a"): every cycle passes `/admin-satellite-approve`, bound to that build's hashes. A changed candidate voids the approval.
- Q43 A (operator "43a"): every released renderer version ships frozen in the framework with its whole output-producing closure (templates, parser, token and image generators, assets). Rebuilds select by recorded version. Per-version fixture expectations are retained, and a test proves current-code changes leave an old pin's bytes unchanged. No checkout.
- Q44 A (operator "44a"): one scripted discard command restores the site's artifacts to the last deployed revision, reconciles only that site's ledger entry and voids candidate gate evidence. A failure after possible activation is left pending reconciliation, and retry checks the real deployment first.

### Operator constraints
- 2026-09-23: "Simplicity, clarity, elegance, not just bashing through every bug. Systemic fixes that make the framework work more elegant, cheaper, faster and overall with less bugs."
- 2026-09-25: "S2 - what do you mean call claude api directly? We're using a subscription and not moving to API pricing."
- 2026-09-25: "The machinery has to stay the way it is for the entire framework, so optimize around that. We're not moving over to api pricing."
- 2026-09-25 Q6: "6a - but if the bugs are a result of bad design, fix the core bad design. Discuss with consultants"
- 2026-09-25: subscription only, no API pricing. No phase may call the paid Anthropic API.

## Excluded here
- (both) The pool-path module, `assignPersonaCell`, `requiredPoolCounts`, the fixture harness and the vocabulary: fixture-network.
- Link allocation over the frozen citations, the plan input hash, and #46 question-page wiring: plan-script.
- #47, the smell test over every pool file: content-batch. The frozen files are plain JSON, one file per pool, so that scan reads them directly.
- The research phase row in the v2 manifest and removing the per-site authority-link phase from the new route: blueprint-route.
- Deleting the hvac and phoenix-az skill data. That happens with the legacy route's retirement.
- (both) Topic pools. They have no producer consumer.

## Standing design
The standing design lives at /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.
- There is no auth and no user-visible flow.
- The research session needs only the logged-in subscription. No secret exists, so nothing goes in `.env`.
- The live session is agent-owned leaf work, not an operator step.
- Tests run the real build script on real observations. The negative cases are criterion 7.
- The end-to-end artifact is the criterion 5 live run: session id, transcript and observations hash, plus the fixture run built on them.

## Leaf architecture
Cites checked at origin/main 30eb2e894.

**Owned:**
- In `arch-discover-providers`: a pools-and-citations research subroutine on its existing route, `scripts/build-pools.ts`, the pool and citation schemas under `schemas/`, and tests.
- The fixture-network research step: the recording from the live run, with `build-pools.ts` run real.

**Interface:**
- Observations go to `00-network/pool-observations.json`.
- (both) The frozen output is exactly the layout `networkPoolPaths` returns (fixture-network design.md, "Pool-path module"), plus `00-network/citations.json`. This is a new network layout, not today's skill layout, which keys slug and question pools by niche (generate-sitemap.ts:238-241, :357-366).
- (both) `build-pools.ts` imports `assignPersonaCell`, `requiredPoolCounts` and `networkPoolPaths` from their fixture-network owners. It has no second count or path rule. (B) It calls `requiredPoolCounts(input, assignPersonaCell(inputs))` per site. `assignPersonaCell` returns `persona_id` from the pure `personaId` (fixture-network design.md, "Pool-path module"), so no persona producer runs and no name pool is read before research. No hash formula is copied here.

**One session:** providers, pools and citations are gathered in the same fork. There is no second research phase and no per-site WebSearch on the new route.

**Rerun on a built network (G3, satellite-update-loop):**
- The research route's preflight reads `00-network/` through `networkPoolPaths`. When every pool file and `00-network/citations.json` exist and pass `build-pools.ts`'s checks, research completes with no session and no write.
- When some exist and some are missing, or one fails a check, it halts `FROZEN_POOLS_INVALID` naming the file and rule. It never regenerates a frozen file, because a new draw would move every planned slug (plan's `PLAN_DRIFT`, plan-script design.md "Plan").
- When none exist it runs the session as today.

**Exclusions:**
- No operator-supplied pool packs.
- No paid API.
- No freeze mechanism beyond the plan input hash.

**Dependencies:** blocked by fixture-network (pool-path module, persona cell and count functions, fixture step).
