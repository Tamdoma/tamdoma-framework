# Opening map, slot A (2026-10-19, HEAD c71f316ec)

Evidence tier for all code citations: better-than-training (inspected code at HEAD). Gathered by A with three read-only research passes; citations spot-checked on the lines the forks depend on.

## Cross-chart rule

The network config is bound by a whole-config hash (`hash-canonical.ts:86-88`, consumers `site-draws.ts:615`, `network-plan.ts:525-533`, `audit-core.ts:1682-1686`). Any fix that asks an operator to edit an in-flight config changes the seeds and fails `IDENTITY_BINDING_MISMATCH`. So fixes that must reach in-flight networks belong in code (audit, readers), not in config defaults. This shapes satellite-audit-blockers and satellite-config-evolution together. Prior lock: `satellite-network-operations/forks/config-migration.md:12-13` forecloses a migration walk (operator 4a, 2026-09-13).

## 1. satellite-audit-blockers (#306-309)

All four confirmed. #306: `audit-core.ts:349-350` halts on placeholder for every mode though only the network pairwise step uses it (`:1858-1866`); schema default is the placeholder (`schema.json:721-788`); fixtures use 1, which never fails (`>` at `:1866`). #307: preflight `|| 0` at `:364-365` while the sampler already falls back to per-kind coverage at `:901`. #308: `checkLighthouse :1292-1302` has no exemption; noindex is a sitemap flag the audit already reads (`:868-883`). #309: `:1683` raw `site.region` and raw `target_city`, while planner uses `siteGeography` with override `target_city` (`network-plan.ts:190`).

Forks:
- F1 threshold (#306): (a) audit uses a code default (0.3, operator's value) when the placeholder is present and records that it used it; (b) placeholder makes the overlap check advisory, like the DOM metric (Q11 in `satellite-network-simplify/forks/quality-proof.md:29`); (c) ship 0.3 in schema/examples only (misses in-flight). Recommend (a) or (b); (c) alone fails the in-flight case.
- F2 sample (#307): sample size = max(config, page kinds present). Settled by the sampler's own fallback.
- F3 noindex (#308): skip only the seo floor for sitemap-noindex pages. Settled by evidence.
- F4 region (#309): use `siteGeography` with override target_city, same as planner. Settled; include target_city to avoid a second false mismatch.
Pitfalls: fixtures that use threshold 1 never exercise the gate (removed by a done-criterion with a realistic value); #307/#308 touch the same sampler region (separate leaves still fine, merge order only).
Split: one issue, up to four parallel leaves, or one leaf; all in one file. No outside calls.

## 2. completion-evidence-gate (#303, #305)

Confirmed. #303: `recheck-completion.ts:245-247` refuses any launch in legacy replay; `effort-evidence.ts:355-367` counts every background launch and never reads completion notices. Live path is looser: shells block only while `background_tasks` lists them running (`hook-state-tracking.ts:1192-1197`). #305: `hook-state-tracking.ts:1189-1191` requires a recorded handback in auto mode.
Prior locks: dispatch-records `forks/terminal-evidence.md:23,33,52` (handback required in auto; accepted limit assumed only the env flag removes the offer; legacy replay excludes any background launch, evidence was an Agent child, Bash grouped in). `terminal-evidence.md:10`: the operator decides every change to what blocks.
Probe finding: in recorded forks the handback tool arrives as a later `deferred_tools_delta` plus reminder (dispatch-records probes p6/p10/p12), so a one-turn fork may never be offered it (low confidence, unprobed).
Forks:
- F1 (#303): accept a Bash launch as closed when a host-origin completion notice (`isMeta`, `origin.kind: task-notification`, matching tool-use id, status completed) precedes the handback; or keep ledger-only and make the hint honest.
- F2 (#305): accept "offer never shown" plus terminal evidence; require handback only when the transcript shows the offer; or keep and fix the hint.
- F3: the refusal hint (`advance-phase.ts:286-288`) prints a recheck command that cannot succeed.
Pitfalls: forged completion text from worker Bash output (removed by requiring host-origin metadata, never tool_result text); notices may repeat; changing what blocks is an operator lock, so under autopilot this is A's pick against a lock and must be recorded as such. Live proof: paid auto-mode launches (one-turn fork, offer observation) need a grant.
Split: two leaves (legacy path vs live auto path) sharing the hint fix; or one leaf.

## 3. satellite-config-evolution (#302, #304)

Confirmed. #302: dda95eaaa made breaking required-key changes under unchanged `_schema_version` 0.6.0 (`schema.json:36-38,332`), breaking README rule `README.md:50`. Intake correction: approved_*_pool_path precedent is ba0d5b76c (deprecated optional, ignored). #304: no per-site URL (`schema.json:93,113,1105+`; `network-plan.ts:605,916`).
Forks:
- F1 (#302): (a) accept old drip keys as deprecated-optional and make `banned_outbound_domains` optional with missing = [] for 0.6.0 configs (contradicts the A-autopilot pick in `satellite-current/forks/drip-inputs.md:18`, "missing list still fails"); (b) readers validate only fields they read (frozen-loader pattern); (c) rewrite migration (foreclosed by P1, and changes hash).
- F2 (#304): optional per-site URL, where (site vs site_override), same-origin rule, JSON-LD stays network-wide.
- F3: guard against the next breaking change: a check that a required-field change bumps `_schema_version` (the README rule has no enforcement).
Pitfalls: any config edit breaks hash binding; an optional field is additive and needs no bump. #304 is independent of #302 when optional.

## 4. media-range-seek (#311)

Confirmed by reading: `media-range.mjs:71` pull returns without enqueuing when a chunk ends before start, so the stream stalls. Slipped because fixtures were smaller than one chunk and the live leaf's suffix case was accepted as partial (`issues/closed/video-range/media-range-live/implementation/report.md:3,47,74`); deploy probe checks only `bytes=1-` (`deploy-core.ts:1392-1409`).
Forks: F1 fix inside pull (loop until enqueue) — settled. F2 deploy verification probes mid-file and suffix ranges too (changes stored evidence shape) vs stays at bytes=1-.
Pitfall: fixtures under one chunk; removed by a multi-chunk fixture with windows past chunk 1. Live proof: deployed Worker under a grant; `wrangler dev` reproduces locally.

## 5. fleet-watch-cron (#300)

Diagnosis contradicted: closed leaf `issues/closed/emdash-cms/emdash-operations/emdash-health-run` proved the cron firing live on 2026-10-02 with the same named exports (`implementation/evidence/v2/commands.txt:23,29`). Cloudflare named-entrypoint behavior applies to WorkerEntrypoint classes (model-knowledge, docs not yet read). Something else may differ (wrangler pin since f3b44f420, compatibility date).
Forks: F1 move helpers to `watch.ts` anyway (cheap, matches consumer patch, test import changes) vs reproduce first. Required: a live proof deploying as shipped on the current pin and observing the first invocation (installer already waits up to 60 min). Pitfall: fixing a non-cause; removed by the as-shipped live reproduction before the change.

## 6. blepsis-legacy-guard (#299)

Confirmed in blepsis bab86d5: `cdp-core.mjs:105-123` refuses when the target dir is missing and legacy entries exist, even with an override. Documented as intended for default runtime (`README.md:43`, `SKILL.md:123`, test `legacy-guard.test.mjs:48`). Only framework `spine.test.ts:12` uses a not-yet-existing dir; route-fidelity pre-creates.
Forks: (a) blepsis skips the legacy check when `BLEPSIS_RUNTIME_DIR` is set; (b) spine test pre-creates its dir; (c) both. Pitfall: `migrate.mjs:266-267` would move the operator's profile into a temp override dir if the error's advice is followed in a test env, an argument for (a). Destination blepsis (needs pull at destination check) plus possibly framework.

## 7. custom-page-unit (#301)

Confirmed and wider: CUSTOM hubs in local templates and in B2B (`architecture-template-b2b.md:38-50`); no Step 4 row (`extract-unit-specs.md:694-713`), no enum value (`contracts.md:370`), no unit file. Composition depends on written content (`page-composition.md:40`).
Forks: (a) generic `custom-page` unit driven by wireframe sections (consumer's working version exists in Skinsation commit be7d0b0); (b) map to an existing unit; (c) stop emitting CUSTOM. Recommend (a). Pitfall: "when uncertain → CUSTOM" (`arch-create-ia/SKILL.md:310`) routes any page there, so the unit must be generic.

## 8. formspark-key-refresh (#312)

Confirmed: key written only on create (`provision-run.ts:293`), never compared again. Secret paste is manual (Formspark API has no key field, `formspark-api/forks/spam-protection.md:4,12,20`), so provision can never verify the pair.
Forks: (a) refresh receipt key from env; (b) report mismatch and demote to pending with a re-paste action; (c) b plus confirm refresh. Recommend (b): only the paste proves the pair. Live proof: one throwaway form; a real submission check needs a pasted secret (human-only step).

## 9. citation-bot-check (#310)

Confirmed: `build-pools.ts:149` list, doc copy at `search-pools-citations.md:33`, one test. Fork: add token (settled) and single-source the list so doc and code cannot drift. No outside calls.

## 10. declined-guide-publish (#296)

Confirmed: `implementation-guide.md.j2:69-79` ends at review; publish only in offer bullet `:86`. Test `analytics-config-contracts.test.ts:257-284` constrains wording. Possible extra: offer bullets render unconditionally (low confidence). Fork: add a general publish + public-ID check step (settled). No outside calls.
