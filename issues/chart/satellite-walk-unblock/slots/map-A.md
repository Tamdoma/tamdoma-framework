# Map A (written before reading B or C)

Evidence: five read-only fact passes over HEAD 9699844869 (Explore, path:line below), plus LESSONS.md. Tier: better-than-training (repo code).

## 1. Verification at HEAD

- #506 confirmed. `purchase-approval.ts:243-245` reads `result` only as array. Worse than reported: `:255-256` coerces string prices to 0, so a fixed shape alone would feed $0 into the spend cap.
- #507 confirmed. `:301` reads `result.status`; `:308` exhaustion returns `{ok:true, terminal_status:'timeout'}` (success-shaped). Live field name `state` is the reporter's claim; `data/empirical-verification-decisions.json:5` still says `pending-live-verification`.
- #508 confirmed. `scripts/` holds only `register-legacy-domain.ts`; `per-network.md:33-44` lists library calls.
- #509 confirmed. SKILL.md:19 enum has satellite-network; routes (104-112) only `default:[phases/per-site]`, `per-pitch`; 4 subroutines declare `[satellite,pitch]`; `subroutine-registry.ts:294-308` replaces the SKILL manifest with the first route entry's `inputs:` (lesson 2026-09-12 routed-subroutine-manifest-replacement). No `phases/per-network.md`.
- #511 confirmed. `run-network.ts:254,259` write plain FAILED/DONE. `deploy-core.ts:390,500,522,581` write plain `DONE\nLog:` too (per-site/per-pitch; runtime effect unverified). `skill-completion.ts:309-332` rejects LOG_FACTS_UNRESOLVED.
- #513 confirmed in code. `hook-state-core.ts:704` 5 s lock, O_EXCL poll; `:894-913` full-file rewrite + .bak per mutation; prune is TTL-only (`hook-state-tracking.ts:71`, 481-594), no size bound. `subagentstop-skill.ts:93` recordAgentStop uncaught, stop lost. `effort-evidence.ts:494` inspectWorkerTranscript takes the LAST attributed entry; trailing `attachment` entries (hook_cancelled / hook_non_blocking_error) carry agentId+sessionId, so terminal=null after a good handback.
- #514 confirmed in code. `hook-state-tracking.ts:1553-1558` shell-running from the judged stop's frozen `background_tasks`; no shell-exit record exists (only `recordShellLaunch` 1459-1468); `suspended_stop` written at :1640, never cleared; replay `recheck-completion.ts:348-352` re-judges the frozen snapshot. Live path (subagentstop-skill.ts:93-97) uses the live stop's own tasks.
- #515 bypass confirmed (`userprompt-controls.ts:91`, `hook-state-checkpoint.ts:532-534`). Impact differs: purchase halts PURCHASE_APPROVAL_MISSING / PURCHASE_CAPS_MISSING before any registrar call (`purchase-approval.ts:137-139,199-200,220-223`). So it is a dead end, not unsafe spend.
- #510 partly confirmed (site-draws update mode loads peer QA identities only, `:650-656`, `:842-844`); full mechanism unproven.
- #512 confirmed (`generate-persona.ts:625-634,721-722` no domain input; `network-plan.ts:1020` domain only as base URL). #518 confirmed with one correction: planned domain comes from `domain.preferred_name` (`init.ts:284-291`), not `working_title`. Config-hash guard `init.ts:141-146`, `network-plan.ts:536-541`; post-cycle domain edit refused `network-plan.ts:817-819`.
- #516 confirmed (init-manifest rewrite step 3 keeps units[]; extract-unit-specs REWRITE_UNIT_UNKNOWN :105; `unit-outcomes.ts:134-150` requestIdFor hashes the whole unit list).
- #517 confirmed (preflight/index.ts:131-134; republish writes built; site-state.ts:17-29; nothing writes `audited`; deploy-core.ts:358-363,591 renames 09-deploy on any halt).
- #519 confirmed. Schema accepts any non-empty string; only `generation.body_sha256` is read downstream (verify-network.ts, finalize-network.ts:309); ids are pass-through only. Worker brief `write-satellite-batch/SKILL.md:74` asks for ids with no source.
- #520 confirmed. `audit-core.ts:1283-1303,1605-1630` one run per page. Website gate already has best-of-three + environment verdict (`dev-build-astro/scripts/verify-lighthouse-floor.js:26-27,115-136`, commit 3cfd19d93b) in a local JS function, not shared. Lesson 2026-10-29: repeat a failing page, judge best run.

## 2. Systems model

Stocks
- S1 hook-state size (~9.8 MB on one consumer). In: every dispatch/lifecycle/shell event. Out: 1 h TTL prune only.
- S2 open dispatch records that should be closed. In: lost SubagentStop (#513), frozen shell snapshot (#514, #511b), unparsable script log (#511a). Out: live completion hook, recheck-completion replay.
- S3 networks parked in a state with no legal exit. In: #509, #510, #513, #514, #515, #516, #517, #518. Out: unsanctioned hand edits (permissions refuse self-modification), re-entry where allowed.
- S4 live/planned sites whose name and domain disagree (#512, #518). In: every network without an override. Out: rename -> redeploy (blocked by #517).
- S5 consumer-local patches and scratch drivers (#506, #507, #508, #517 hand steps, #518 one-off script). In: each workaround. Out: framework release that makes them unnecessary.
- S6 evidence records with fabricated ids (#519). In: every batch. Out: none.

Loops
- R1 bloat: S1 up -> each full-file rewrite slower -> lock held longer -> concurrent stops time out -> terminal records lost -> S2 up -> re-dispatches and repair dispatches -> S1 up.
- R2 workaround: S3 up -> hand scripts and local patches (S5) -> consumer snapshot diverges -> later updates conflict and the same defect re-reports -> more charting load.
- R3 identity cascade: random name (S4) -> rename after launch -> redeploy dead end (#517) and domain-change dead end (#518) -> S3 up.
- R4 load: Lighthouse floor miss under load -> 15-20 min rerun -> own Chrome adds load -> next miss (#520).
- B1 TTL prune drains S1, but by age not size, so it loses under heavy activity.
- B2 recheck-completion is the designed drain of S2; broken by the frozen snapshot (#514) and the last-entry terminal rule (#513). This is the highest-leverage repair: it drains S2 regardless of which inflow filled it.
- B3 tests as correctness check; broken where stubs/fixtures share the code's assumption (#506, #507 stubs; #509 manifest drift; #511 log contract). Lesson 2026-10-22 derived expectations; 2026-10-28 record one real run and replay.
- B4 review gates; missing for name-vs-domain (#512); bypassed by bare approve (#515).

Shared mechanisms
- M1 a recovery tool judging stale evidence (#513, #514, #511b) -> fix B2.
- M2 a contract written in two places that drifted (#509 enum, #511 log format, #506/#507 assumed reply shapes, #519 schema demands what the worker cannot know).
- M3 a state with no exit (lesson 2026-10-29 veto-recovery-illegal-after-advance): #510, #515, #516, #517, #518.

## 3. Consolidation and leverage (highest first)

1. dispatch-close (#513, #514, #511b). Repair B2: transcript terminal rule skips trailing attachment entries after a terminal entry; suspended replay is superseded by a later terminal stop + handback in the lifecycle (event order, lesson 2026-10-17), judging that stop's own tasks. Fully covers #514 and #511b; covers #513 recovery (the live record is still lost, but recheck closes it). Lock/bloat (R1) is the fork.
2. network-deploy (#509, #511a, #517). Route + inputs for satellite-network; run-network writes log facts through the existing log-facts writer; one legal path from a changed live site to deploy. Covers the last phase fully.
3. renderer-purchase (#506, #507, #508). Checked-in renderer script; parsers proven against one recorded real reply each; no success-shaped timeout; no price coercion to 0. Needs a Cloudflare Registrar Read proof call.
4. lighthouse-repeat (#520). Move the website gate's best-of-three policy to one shared function both call. Small, removes R4.
5. human-gate owner (#515). Bare approve on a phase whose approval is owned by a skill refuses and names the skill command. Small.
6. site-identity (#512, #518). Derive the persona name from the planned domain when no override is set (one source), so new networks cannot mismatch. Existing networks are drift-locked (lesson 2026-10-29); #518's replace command is the only route for planned-unpurchased ones.
7. evidence-provenance (#519). Remove the fields the worker cannot know from the draft; stamp nothing it cannot prove. Rationale repeats: deterministic duplicate check or leave to review.
8. content-unit-lifecycle (#516). Design-heavy (outcome identity per unit vs whole list). Seen once, workaround exists.
9. pre-462 redraw (#510). Finite legacy stock, not refilled; drains as old networks finish.

## 4. Forks

- F-scope: which groups enter this handoff. Pick 1-7; 8 and 9 off route or own forks. Risk of including 8: outcome-store identity change can stale every recorded unit on every consumer (lessons 2026-10-18).
- F-lock: fix R1 now (append-only stop events, size-based prune, or longer timeout) vs only repair B2. Pick: repair B2 plus make a lost SubagentStop loud and retried once; leave file format alone. Raising the timeout only delays the failure; append-only is a format migration with wide blast radius.
- F-redeploy (#517): (a) preflight accepts live when a newer passing audit exists; (b) republish targets domain_ready after re-audit; (c) network-build writes audited on pass and purchase no-op writes domain_ready. Pick (c)-like minimal: make the existing states reachable by the code that already proves them, no new state. Risk of (a): deploys a site no human gate saw.
- F-log (#511): run-network only, or also deploy-core per-site/per-pitch writers. Pick: every script-written log in the skill through the same writer, if per-site is shown to fail; else run-network only.
- F-purchase-proof: one real read-only domain-check and one registration-status GET on a domain already registered. Needs a token.
- F-identity: derive name from domain (new networks) vs check-only gate vs domain from name. Pick derive-from-domain; check-only adds a gate that fails late after purchase.
- F-519: drop ids from the worker draft vs inject real ids via hook. Pick drop (no consumer reads them).
- F-515: blueprint phase field naming the approving skill vs hard-coding network-human-gate. Pick phase field read by the hook.

## 5. Pitfalls

- Fixing the shape but keeping fixtures from the docs: tests pass, live fails again. Removed by a recorded real reply as the fixture.
- Terminal-rule change that accepts a transcript ending in a tool_use: must still require a terminal entry before the trailing attachments.
- Supersession by timestamp: equal-millisecond events (lesson 2026-10-17); use ledger order.
- #517 path that deploys without the human gate: keep gate and review on the path.
- Name derived from domain changes the persona draw for existing networks -> PLAN_DRIFT (lesson 2026-10-29). Apply only where no persona is recorded.
- Shared Lighthouse helper across a .js gate and a .ts audit: module format and import path; keep one function.

## 6. External operations needing a real call

- Cloudflare `POST /accounts/{id}/registrar/domain-check` and `GET /accounts/{id}/registrar/registrations/{domain}/registration-status` (read-only, needs Registrar Read token and a registered domain).
- None for the hook, deploy-route, gate, identity, evidence or lighthouse work (local code; Lighthouse is a local CLI the gate already runs).
