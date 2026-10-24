# Brief: update-cycle-seed

## What

On a satellite network with update cycles, the update path accepts config edits that change no identity, served domain or deployed page, and refuses identity and served-domain edits before the update plan's first mutation. Deployed-page edits stay refused by the existing `PLAN_DRIFT`. (A,B)

1. One seed rule. Wherever a ledger exists, draws and schema bindings seed from the ledger `config_hash`. This seed applies in `init.ts`, `network-plan.ts` `runPlan`/`planSites` (preview, peer placement seeds, schema binding) and the research previews in `arch-discover-providers` (`build-pools.ts` `parityGate`, `dilutor-fit.ts`). The live-vs-ledger `CONFIG_HASH_MISMATCH` stays only in `init.ts` and `network-plan.ts`, and only while the ledger records no update cycle. The previews gain no halt. (A,C)
2. Cadence. `run-drip-cadence.ts` `main` drops its cycle-ledger `ledger.config_hash` vs live assert. Its other checks stay.
3. Identity refusal. Before the update plan's first mutation, across every affected site, it re-derives the identity binding and compares it to the recorded one. It also compares the used `persona_id` to the recorded persona and the effective config domain to the ledger's recorded domain, both as canonical hostnames. A mismatch halts naming the site and the class: binding, persona or domain. (A,C)

## Why

#384: after a calibration edit, cadence and the update plan halt `CONFIG_HASH_MISMATCH`, and an open cycle cannot proceed. The whole-config halt also guarded identity and served-domain edits by accident. Removing it must keep a refusal for every real break it protected.

## Done-criteria

1. On a network with an open update cycle whose config changed since planning only in calibration thresholds and `drip_cadence`, the update path runs to a planned cycle. Init passes with zero writes, the pool-parity preview (`parityGate`) and the plan draw the same values (A,C) a ledger-seeded reference draws, every affected site's `_identity_binding_hash` is unchanged, a kept persona is byte-identical, and `ledger.config_hash` is byte-identical.
2. Cadence runs a cycle after such an edit using the edited `drip_cadence` values. A stale proposal still halts `PROPOSAL_BINDING_MISMATCH`.
3. The same update run with an unedited config produces the same outputs as before this leaf.
4. A drifted config on a ledger with no update cycle still halts `CONFIG_HASH_MISMATCH` in init and in plan. A drifted ledger whose cycle history is non-empty, whose last cycle is closed and whose sites are all live or handed off halts `NO_UPDATE_TARGET` in init. (A,B)
5. A missing or non-string ledger `config_hash` on an update run halts naming the field, with no live fallback.
6. A change to an affected site's target city (pools for the new city present), region override, entity intake or used persona, or to its domain where the ledger records one, halts the update plan naming the site and its class (binding, persona or domain), before the plan's first mutation. A ledger domain recorded with a scheme or trailing slash for an unchanged domain passes. (A,C) Every site's final artifacts and every cycle idea are then unchanged, including when the changed site is not the first affected site. Only the failed phase-log entry is written.
7. After the halt in criterion 6, reverting the edit and rerunning plans the same open cycle (same cycle id, suggestions and baseline) without another cadence run.
