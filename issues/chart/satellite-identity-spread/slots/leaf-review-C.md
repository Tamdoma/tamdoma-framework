# Leaf review: satellite-identity-spread, slot C

Disagreements only. Evidence tier is better-than-training (repo source read 2026-10-21) unless stated otherwise.

## deployed-persona-keep

### D1. Done-criterion 4 names a path the repo does not have

"The operator replan path that changes a persona still changes it" cannot be tested as written, because no such distinct path exists. The network-plan CLI takes only `--config`, `--control-root`, `--artifact-root`, `--now` (`network-plan.ts` `USAGE`, `runFromCli`). The snapshot is attached only in update mode (`site-draws.ts` `previewSiteDraws`, the `if (updateMode && simLedger !== null)` block that calls `currentSnapshot`). The design's own pointer is wrong: the "replanned-site case" in `network-plan.test.ts` («a trailing 1.1.0 peer reserves its identity…») is an update run with no snapshot, and it expects the persona byte-identical. It is not evidence of a path that changes a persona.

So the fork must name the distinction now, not leave it to the plan. Either the replan path is "a fresh plan, which never consults the snapshot" (then write that into criterion 4 and the fork), or the leaf must build a new deliberate-change lever, which is a scope decision this design does not own. Leaving it open means the implementer invents product behaviour.

### D2. A configured `business_name_override` on a snapshot-covered site is undecided

The fork and both design files never mention the existing operator lever for changing a name: `business_name_override`, plumbed from the site config into `generatePersona` (`network-plan.ts` `effectiveSite`, the `drawPersona` closure in `planSites`). Under 1a as written, an operator who sets or changes that override on a deployed site gets the old recorded persona staged and no error, while the config keeps naming a name nothing uses. The sibling leaf has the mirror gap: it reserves recorded names as fixed and every override as reserved, so for the same site with override ≠ recorded name, allocation has two masters and criterion 5's "override clashing with a recorded name halts naming both sites" reads as two different sites.

Decision needed before handoff, in both leaves: same-site precedence among recorded persona, configured override, and a halt naming the conflict. My pick: a differing override on a snapshot-covered site halts and names the site, since silent ignore hides operator intent and silent honouring breaks the replan lock.

### D3. A recorded persona that fails the current schema has no rule

Criterion 2 covers only cell disagreement. A snapshot can hold a schema 1.0.0 persona with no `editorial_identity`: the peer machinery and a dedicated test exist for exactly that shape (`network-plan.ts` `peerState`, `persona.editorial_identity?.identity_id ?? null`; the same test as D1 ages a persona to 1.0.0 in place). Staging such a persona as `personaDoc` breaks code this leaf keeps: `personaDoc.editorial_identity.identity_id` in the identity blacklist push and reserved-identity retry (`planSites`), and `parsePersona(state.personaDoc, …)` before staging, which validates against the 1.1.0 schema (`persona-contract.ts` `parsePersona`). Today the redraw upgrades it (and then drift-halts if snapshot-covered). Under 1a it would crash or be staged unvalidated; neither is decided.

Decision needed: recorded persona not parseable under the current schema either halts with a named error naming the site (my pick), or the leaf takes on making every `personaDoc` consumer in the loop tolerate a 1.0.0 record.

## sibling-name-distinct

### S1. Wrong dependency: it runs parallel to deployed-persona-keep over the same persona step

Both `state.yaml` files carry `blocked-by: []`. Both leaves own and rewrite the same persona step in `network-plan.ts` `planSites`: this leaf passes the allocated name into `generatePersona` and extends `PLAN_DRAW_MISMATCH`; deployed-persona-keep replaces that generation with staging the recorded persona. For a snapshot-covered affected site both rules fire, and neither design states the combined shape (recorded `personaDoc` compared against the allocated name instead of a generated one). Whoever merges second redoes the other's persona-step change against a moved base, and each leaf's criteria were written against a loop the other leaf changes.

Fix: `sibling-name-distinct` should carry `blocked-by: [deployed-persona-keep]`, matching `identity-topic-rewrite`, which already accepts that block for a weaker interaction. The issue keeps its parallelism where it is real: after the keep leaf, identities (data file) and names (draw code) share no file.

### S2. Criterion 6 cannot be proved at the real entries inside the owned surfaces, and its need/have is undefined

Two facts collide. `name-allocation.md` `## Question` 1a requires exhaustion as "a preview failure with need/have", while its `### Carries` states the name space cannot be counted from pool sizes under a final-string rule. With bounded hash attempts there is no honest `have`: attempt exhaustion shows no candidate was found within the bound, not that the space is empty. The fork also sets no attempt bound and no failure semantics, so "a network whose names cannot all be allocated" is not yet a decidable claim.

And the refusal case is unreachable through the real entries as owned. `name_pool_dir` is hard-wired to the skill data directory in all three path builders (`network-plan.ts` `planPoolPaths`; `site-draws.ts` `previewPoolPaths`; `pool-paths.ts` `networkPoolPaths` and `skillPoolPaths` in `.claude/workspaces/seo/satellite-network/lib/`). Only `name-topics.json` is a network pool a test can shrink. A certifiable network is capped at 20 sites by the identity pre-check (`site-draws.ts` `previewSiteDraws`, `assertIdentityPoolFits`), and with the real 12- and 60-entry archetype pools the stem-and-suffix templates alone give far more non-clashing names than 20. The design's own proof plan ("with a too-small pool must refuse", design `## Standing design`) needs a pool-dir seam in `pool-paths.ts`, a file this leaf does not own.

Decision needed before handoff: define need/have for a name failure and set the attempt bound, and either add `pool-paths.ts` to the owned surfaces so a test can inject a small pool, or restate criterion 6's proof as allocation-level exhaustion plus preview-failure plumbing, dropping the real-pools group-size refusal.

No disagreement on the name rule itself: I checked all eight binding examples against the 1a formula (common prefix/suffix stripped, shared ≥ 2, each remainder ≤ 2) and each lands as listed.

## identity-topic-rewrite

No disagreement.

## Issue level

Other than S1, no disagreement: three leaves, identity behind the keep leaf, everything else as charted.
