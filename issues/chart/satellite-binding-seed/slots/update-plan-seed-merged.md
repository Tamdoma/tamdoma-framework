# update-plan-seed merged notes (A, B, C)

Sources: update-plan-seed-B.md, update-plan-seed-C.md, A's own research (inspected 2026-10-24 on 3eb24abf6). Tags name agreeing seats.

## Q1 update-run seed and halt

- Pick: on an update run (cycle history non-empty, the existing `updateRun` test, closed last cycle included) drop the live-vs-ledger `CONFIG_HASH_MISMATCH` and seed every draw from ledger `config_hash`: `previewSiteDraws`, peer `siteSeed` placement inputs, and through them the schema `_identity_binding_hash`. Initial plan keeps its halt. (A,B,C)
- One rule, not per-call branches: once a ledger with update cycles exists, the seed is the ledger `config_hash`. It must reach every update-path caller: `network-plan.ts` `runPlan`/`planSites`, `arch-discover-providers` `build-pools.ts` `parityGate` and `dilutor-fit.ts`, which pass a live hash today. Otherwise pool parity certifies different draws than the plan applies. (A,B Q5,C)
- `init.ts` is on the update path: the blueprint `satellite-network-v2.md` runs route init before research and plan on every run, and `init.ts` halts `CONFIG_HASH_MISMATCH` on an existing ledger before its `NO_UPDATE_TARGET` check (`run-satellite-cadence-capture.ts` expects that check). So `init.ts` follows the same rule: an existing ledger with update cycles skips the halt; its existing-ledger branch writes nothing. A fresh or no-cycle ledger keeps the halt (Off route stands for that case). (A, raised by B Q4)
- Phase-log `input_hash` keeps hashing the live config. Seed and input fingerprint stay separate values. (B,C)
- Missing or non-string ledger `config_hash` on an update run halts naming the field, with no live fallback. (C, binding-seed carry)
- Stuck cycle: the halt sits before any write, so today it strands the open cycle (`affectedSites` keeps selecting it, cadence refuses `UPDATE_CYCLE_OPEN`, and `discard-update.ts` `updateRunInProgress` refuses below the gate and needs a deployed baseline). Proof is repair-and-resume: a refused update plan, fixed at its cause, reruns the same cycle through the real entry point with cycle id, suggestions and baseline intact. (B,C)
- Done-criteria: calibration and `drip_cadence` edit, cycle opened by cadence, init, research previews and plan all complete. Bindings are unchanged, the kept persona is byte-identical, and the draws equal a ledger-seeded reference (A,B,C). An undrifted update is byte-identical to today (C). Initial-plan and fresh-init drift still halt (B,C). `ledger.config_hash` is byte-identical (B,C). Preview and plan agree on the drifted fixture (B,C). The repair-and-resume case (B).
- Rejected: keep the halt (strands the cycle) (A,B,C). Drop it but seed live, which redraws deployed sites and fails the binding-seed audit after mixed-generation writes (B,C). Rewrite the ledger hash (no-rebind, 4a) (B).

## Q2 identity refusal on an update run

- Pick: a plan-side binding comparison in `planSites` pass 1, before any staged write, across every affected site. It derives `identityBindingHash` from the values pass 2 is about to render: live `entity_intake`, the resolved persona's `persona_id` (kept or drawn), `state.geography`, and the ledger seed. It compares that to the `_identity_binding_hash` recorded in the site's existing `02-schema/schema.json`. A mismatch halts naming the site, before writes. One hash covers city, region override, country, intake and persona, so there is no field list. (A,B,C)
- Baseline: C uses the `siteRoot` schema that pass 2 overwrites. B prefers the validated deployed snapshot where one exists. A: the `siteRoot` schema, because it is the one artifact both deployed and never-deployed planned sites have, and it is what the audit compares. `checkDrift` already ties deployed pages to the snapshot. A missing recorded binding on an affected site halts. (A,C; B partial)
- Recovery is revert-and-rerun the same open cycle. Nothing was written. (B,C)
- Persona redraw case: a redrawn persona on an affected site without a snapshot halts as a binding mismatch. The halt text names the persona case. (C)
- Rejected: the kept-persona path alone, which checks only `business_name_override` (A,B,C). Accepting identity edits on open sites, where the audit then certifies the swap (A,B,C). A field-by-field comparison (C). Relying on `checkDrift`, which skips the schema root binding and missing snapshot files (B).
- Done-criteria: separate city (with pools present), region override, intake and persona edits each halt before any final artifact changes, including a later affected site (B,C). Non-identity edits pass (B,C). Revert-and-rerun completes the same cycle (B,C). An identity edit on a site outside the open cycle is not refused by the plan and is refused by the binding-seed audit, stated in the brief (C, B Q6).
- Open, from C Q5: fields outside the binding stop being refused on update runs once the whole-config halt goes. These are `domain_name`, `site_type`, `client_target_url`, `anchor_distribution` and `picker_seed`. A's tentative line: `client_target_url`, `anchor_distribution` and drip policy are legitimate update inputs. That reverses site-client-target's "changing it on an already bound network is a `config_hash` mismatch by design" for update runs only. `site_type` and `picker_seed` move draws on deployed pages and are refused by the existing `PLAN_DRIFT`. `domain_name` feeds schema `siteBaseUrl` from live config, and A has not found an existing refusal. Rebuttal asked: evidence whether anything refuses a domain edit on an update run today.

## Q3 calibration markers

- Off route. Only `cross_site_content_overlap_threshold` has a numeric schema default (0.3). The other two defaults are the marker itself, so resolving them means choosing calibration values without evidence. After binding-seed and Q1, the one-time calibration edit no longer breaks anything. (A,B,C)
- Done-criteria: pending markers still halt `THRESHOLDS_NOT_CALIBRATED`, and the schema gains no new defaults. (B,C)

## Points where seats differ

- Q2 baseline: `siteRoot` schema (A,C) vs deployed snapshot preferred (B).
