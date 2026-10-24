# Update plan seed — seat C blind notes

## Q1. Update run: keep the `CONFIG_HASH_MISMATCH` halt, or drop it and seed from the ledger?

### 1. Pick

On an update run only (`ledger.update_cycles` non-empty, the same test `planSites` already computes as `updateRun`), drop the halt in `runPlan` and seed everything from `ledger.config_hash`: the `previewSiteDraws` call inside `planSites`, the peer `siteSeed(...)` in placement inputs, and through them every draw and the schema `_identity_binding_hash`. The initial plan keeps its halt (there ledger and live hash are equal by construction once `init.ts` has run, so the seed value does not change), and `init.ts` is untouched. Implementation shape that keeps one rule instead of two: once a ledger exists, the seed is the ledger's `config_hash`; before any ledger exists, the live hash (the value `init.ts` is about to record). That rule must also reach the other `previewSiteDraws` callers on the update path (`arch-discover-providers` `build-pools.ts` `parityGate` and `dilutor-fit.ts`), which today pass a live-derived hash.

Reason: after binding-seed, the ledger hash is the seed of record for the audit. An update run that reseeds from the live hash writes schema bindings the next audit rejects, and redraws contact slugs, sitemap groups and placements for deployed sites from a seed that was never theirs. An update run that halts strands the open cycle cadence committed. Seeding from the ledger is also free of migration cost: no existing network has ever completed an update run under a drifted config (the halt prevented it), and under an undrifted config live and ledger hashes are identical, so switching the seed source changes no byte any live network has ever produced.

Stuck cycle: yes, today's halt leaves one stuck. The halt sits at the top of `runPlan`, before `planSites`, so it writes nothing; the cadence-committed cycle sites stay `state: "open"`, `affectedSites` keeps selecting them, cadence refuses with `UPDATE_CYCLE_OPEN`, and only the operator gate scripts close a site (`closeCycleSite` in `lib/update-cycle.ts`, called from admin-satellite approve/discard). Recovery today is discard-the-update. Under this pick the non-identity path never halts there, so the cycle proceeds to build and gate as designed.

Cost: `runPlan`'s single `configHash` value splits into live hash (still used for the phase-log `input_hash` basis, which hashes the whole live config on purpose) and seed hash (ledger on update runs). Three preview call sites must agree on the seed source or pool parity is computed on different draws than the plan applies.

Done-criteria that prove the pick:

1. Update-run fixture (open cycle in ledger, live config edited only in threshold and `drip_cadence` fields): `runPlan` completes, and every affected site's rewritten `02-schema/schema.json` carries the same `_identity_binding_hash` as before the run.
2. Same fixture: drawn artifacts (contact slug/pair, sitemap, placements) equal a reference run seeded with the ledger hash, and differ from a live-seeded run where the seed actually moves a draw (assert at least the seed string recorded in draw outputs).
3. Undrifted update run produces byte-identical outputs to today's code.
4. Initial-plan run (no cycles) with a drifted config still halts `CONFIG_HASH_MISMATCH`; `init.ts` behavior unchanged (existing `network-plan.test.ts` bound-config refusal stays green).
5. `ledger.config_hash` byte-identical after the update run; only `phase_log` and idea decisions change.
6. Preview parity: on the drifted update fixture, `build-pools` and `dilutor-fit` previews succeed or fail on the same draws the plan then applies (no `POOL_DRAWS_FAILED` from a live-seeded preview where the ledger-seeded plan draw succeeds, or the reverse).

### 2. Rejected options

- Keep the halt on update runs. It breaks the binding-seed destination: cadence (post-Taken, sequenced after this fix) commits an open cycle, then the plan refuses before writing anything, and the network sits in `UPDATE_CYCLE_OPEN` until the operator discards the update. The edit being punished is, in the calibration case, one the audit's own preflight ordered. No consumer relies on the update-run halt itself; the refusal test in `network-plan.test.ts` covers a bound (initial) config change, which this pick preserves.
- Drop the halt but keep live seeding. Worse than halting: the run succeeds and writes bindings from the live seed, so the binding-seed audit then halts `IDENTITY_BINDING_MISMATCH` on every updated site at build, after plan artifacts (sitemaps, link plans, slot plans) have been regenerated around the new seed's draws. Deployed sites also get new contact slugs and sitemap draws for no identity reason. This option converts a clean pre-write refusal into mixed-generation artifacts.

### 3. Evidence

- Better-than-training, inspected 2026-10-24 on main 9586d0127: `network-plan.ts` `runPlan` halts `CONFIG_HASH_MISMATCH` before `affectedSites` and before the try block, so the halt writes nothing, not even a failed phase-log entry. `planSites` passes the live `configHash` to `previewSiteDraws` and to peer `siteSeed(configHash, siteId)` placement inputs; affected sites take `state.seed` from the preview draw (`site-draws.ts` `previewSiteDraws` computes `siteSeed(args.config_hash, siteId)`), and `renderSiteSchema` receives that as `seedHex`. `appendPlanEntry` and `applyIdeaDecisions` are the only ledger writes; `config_hash` is never rewritten by the plan.
- Better-than-training, same pass: `lib/update-cycle.ts` `affectedSites` returns open-cycle sites intersected with config sites; `closeCycleSite` is called from `admin-satellite-approve` and `admin-satellite-discard` gate scripts. `build-pools.ts` `parityGate` passes `configHash(args.configRaw)` (live) to `previewSiteDraws` and, on an update run, returns after the preview keeping first-plan eligibility evidence; `dilutor-fit.ts` likewise passes `configHash(configRaw)`.
- Taken fork binding-seed (carried): audit seeds from the ledger with live identity inputs; cadence halt removal is sequenced never ahead of this fix.

### 4. Pitfalls

- Seed-source disagreement between pool parity and plan draws. `parityGate` exists to certify pools against the same draws the plan applies; if it previews live-seeded while the plan draws ledger-seeded, pool exhaustion verdicts can flip either way. Remover: done-criterion 6 and one shared seed-source rule at all three call sites.
- One seed, two meanings creep: someone later "simplifies" by also feeding the ledger hash into `inputHash`, erasing the record of which live config an update run actually planned with. Remover: keep `input_hash` over the live config; done-criterion 5's byte check on `config_hash` plus a completed phase entry whose input hash matches the live config.
- Missing or non-string ledger `config_hash` on an update run must halt naming the field (as in binding-seed), never fall back to the live hash, or the run silently reseeds. Remover: fail-first fixture mirroring binding-seed's.
- Hand-rebound ledgers in consumers (ledger `config_hash` edited to live under the old halts) will now seed update draws from the rebound value while recorded bindings came from the original. Already broken under binding-seed's audit; support case, not code.

### 5. Question the fork does not ask

`runPlan`'s phase-log `input_hash` hashes the whole live config (plus pools, citations, providers, ideas). After this pick, two update runs over configs differing only in a threshold produce different input hashes but identical draws and bindings. Does anything consume `input_hash` stability across cycles (resume, idempotence, gate evidence), and if so should it hash the seed-relevant inputs only?

## Q2. What refuses an identity edit on an update run?

### 1. Pick

A plan-side binding comparison, inside `planSites`, after persona resolution and before pass-2 staged writes. For each affected site, derive `identityBindingHash` (the `schema-mapper.ts` function both the planner and the audit already use) from the exact inputs `renderSiteSchema` is about to consume — live `site.entity_intake`, the resolved persona's `persona_id` (`state.personaDoc`, kept or drawn), live effective geography (`state.geography`), and the ledger seed from Q1 — and compare it to the `_identity_binding_hash` recorded in the site's existing `02-schema/schema.json` under `siteRoot(artifactRoot, siteId)`, the file pass 2 is about to overwrite. Mismatch halts before any rename, naming the site (`PLAN_KEPT_OVERRIDE_MISMATCH` naming precedent), with `planSiteId` attached like other pass-1 halts. A missing recorded schema or binding on an affected (open-cycle) site halts the same way: a cycle site without recorded schema is already a broken state.

Reason: the audit cannot refuse this after the fact, because the plan regenerates the binding from live inputs and the audit then agrees with what the plan wrote (B's point). The recorded binding is the one artifact that still remembers the original identity, and comparing hashes covers city, region override, country, entity intake and persona in one derivation with no field list to maintain. Pass 1 already has the shape for this: the kept-persona scan runs before the preview precisely so recorded-state problems halt before draws and writes, and pass 2 stages all files before renaming any, so a pass-1 halt leaves final artifacts untouched.

Stuck cycle: yes, this halt also leaves the cycle open — but recoverably, and that is the correct shape for an identity edit. Nothing was written; the operator reverts the identity field in the config and reruns the same plan against the same open cycle, or discards the update through the existing admin path. The pick prevents the bad version of stuck (cycle open over half-regenerated identity artifacts) by refusing before pass 2. Done-criterion 3 below proves the revert-and-rerun recovery.

Cost: the halt can name the site but not which input moved, because one hash covers all inputs; the operator diffs the config against the recorded artifacts. Acceptable: identity edits are rare, deliberate, and the message can list the input classes it covers.

Done-criteria that prove the pick:

1. Update fixture with `target_city` changed for an open-cycle site (pools for the new city present, so the pool-path check cannot do the refusing): plan halts naming the site, and every affected site's final artifacts (`02-schema`, `03-ia`, `04-content`, `06-images`) are byte-identical to before the run.
2. Same refusal, separately, for a region override change, an `entity_intake` change, and a recorded-persona change (kept persona whose `persona_id` differs from the recorded binding's derivation).
3. After the halt in 1, reverting the city and rerunning completes the same open cycle's plan with bindings unchanged; the cycle was never closed, discarded or duplicated.
4. Non-identity edits from Q1's criterion 1 still pass, proving the comparison reads identity inputs only through the binding, not the whole config.
5. An identity edit to a site not in the open cycle is not refused by the plan (it plans only affected sites) and is still refused later by the audit under binding-seed — fixture or explicit brief statement, so the boundary is deliberate, not discovered.

### 2. Rejected options

- Accept identity edits on open sites. The plan would regenerate sitemap, schema and link plans for the new city or intake while written content, placed photos and the deployed dist still speak for the old one, and the rebuilt binding makes the audit certify the swap. Two sites could also be edited onto the same city and persona space with no check ever firing. That is a real break by construction, and silent.
- Rely on the existing kept-persona path only. `PLAN_KEPT_OVERRIDE_MISMATCH` compares exactly one field, `business_name_override`, against the kept persona, and only for snapshot-covered affected sites. It says nothing about city, region, country or entity intake, which flow into `renderSiteSchema` and pool selection from the live config unchecked. Extending it field by field is the field-list maintenance the binding hash already exists to avoid.
- Field-by-field comparison of live identity fields against recorded artifacts (persona doc, schema content, ledger). Equivalent coverage to the hash for today's fields, but every future identity-relevant field must be added to the comparison or it slips, and geography would have to be reverse-read from schema content that was rendered for display, not recorded as inputs. The binding hash is the recorded form of exactly these inputs.

### 3. Evidence

- Better-than-training, inspected 2026-10-24: `planSites` kept-persona scan (update runs only) stages snapshot personas for affected sites and halts `PLAN_KEPT_OVERRIDE_MISMATCH` on `business_name_override` drift, with the comment that the scan runs before the preview so a bad recorded persona halts even when the run would die in the draw. Pass 2 phase A stages temps and phase B renames only after every affected site is staged clean. `renderSiteSchema` is called with `persona: state.personaDoc`, `intake: site.entity_intake`, `geography` from state, `seedHex: seed`. Pool paths are asserted from live `site.target_city`, so a city edit is refused today only accidentally, when pools for the new city are absent.
- Better-than-training, same pass: `schema-mapper.ts` `identityBindingHash(intake, personaId, geography, seedHex)` is the single derivation shared by planner (`siteSchema`) and audit (`identityBindingFor`); binding-seed Taken keeps its identity inputs live in the audit. `affectedSites` limits update planning to open-cycle sites, so unaffected sites' artifacts are never rewritten by an update run.

### 4. Pitfalls

- Persona redraw false refusal: an affected site without a kept (snapshot) persona is redrawn in pass 1; if pool or blacklist state changed since the initial plan, the redraw can land on a different persona and the binding comparison halts. For a deployed cycle site that is the kept-persona design intent ("pool or naming-rule edits cannot move a deployed persona"), but the halt message will read as an identity edit when the operator edited only pools. Remover: name the persona case in the halt text where the derived persona differs from the kept/recorded one, and cover it in done-criterion 2 so the behavior is chosen, not stumbled into.
- Baseline choice: comparing against `siteRoot`'s schema assumes it still holds the initial plan's binding. A consumer who hand-edited schema.json gets a halt on the next update run. That is the binding doing its job; note it in the halt text.
- Coverage boundary: the binding does not contain `domain_name` or `site_type`. `renderSiteSchema` builds the base URL from live `site.domain_name` while the ledger site domain was recorded at init, so a domain edit on an update run passes this refusal and reaches schema unchecked (it could not reach the plan at all under the old whole-config halt). Remover is a decision, in section 5.
- Doing the comparison twice (kept-persona scan and audit) with subtly different geography resolution would reintroduce the two-derivations bug class. Remover: derive from `state.geography` and `state.personaDoc` — the exact values pass 2 renders — not by re-resolving geography in the check.

### 5. Question the fork does not ask

Which config fields outside the binding inputs become freely editable on update runs once the whole-config halt is gone — `domain_name`, `site_type`, `client_target_url`, `anchor_distribution`, `picker_seed`? The old halt refused all of them by accident. Domain and site type look identity-adjacent (domain is recorded per site in the ledger at init) and may want a ledger comparison alongside the binding check; the rest look like legitimate update inputs. The fork should name which side of the line each falls on, or accept that the binding boundary is the whole boundary.

## Q3. Resolve the other calibration markers in memory, or off route?

### 1. Pick

Off route for this destination. `resolvePreflight` keeps halting `THRESHOLDS_NOT_CALIBRATED` on `url_slug_jaccard_threshold` and `dom_structural_similarity_threshold` while they hold the marker or are missing.

Reason: the asymmetry is in the data, not the code. The config schema carries a numeric `default: 0.3` for `cross_site_content_overlap_threshold` only; the other two fields' schema default is the marker itself, so `satelliteConfigSchemaDefault` has no number to resolve to. "Resolving the other markers" therefore means first inventing recommended calibration values for slug and DOM similarity — a calibration decision that needs measurement evidence and an owner, dressed up as a symmetry fix. And the harm that made the forced edit a problem is already removed by binding-seed plus Q1: the operator edits the config once, the binding no longer cares, the update plan no longer cares. What remains is one deliberate edit per network that records, in the config file, the thresholds its audits actually run with. In-memory resolution would make audit outcomes depend on the installed schema's defaults, so the same config could pass under one framework release and fail under another with no file change to show for it.

Cost of off-route: the operator still performs the one-time calibration edit per network, and the quickref instruction to edit stays necessary. That is a feature of the calibration idea, not friction to optimize away.

Done-criteria that prove the pick:

1. The destination's end-to-end proof (calibrated network builds, audits, opens a cadence cycle, update-plans) passes with `resolvePreflight` unchanged — the edit is accepted everywhere, so marker resolution is demonstrably not needed on route.
2. A config still holding either marker (or missing either field) halts `THRESHOLDS_NOT_CALIBRATED` naming the field, exactly as today.
3. No new default values appear in `satellite-network-config.schema.json` as part of this chart.

### 2. Rejected options

- Resolve the other two markers in memory, generalizing `resolveOverlapThreshold`. Blocked on values that do not exist: the schema would need numeric defaults first, and picking Jaccard and DOM-similarity cutoffs without calibration data sets network-wide pass/fail lines by guess. A too-loose default silently stops catching duplicate sites (the harm these thresholds exist for); a too-tight one manufactures halts on healthy networks. Either way the number would arrive with no evidence trail, inside a chart about seed plumbing.
- Record the overlap-style source (`schema_default` plus schema version) for the other fields but still halt. Machinery for a state the halt already communicates by naming the field.

### 3. Evidence

- Better-than-training, inspected 2026-10-24: `satellite-network-config.schema.json` gives `cross_site_content_overlap_threshold` a numeric `default: 0.3` alongside the marker const; `url_slug_jaccard_threshold` and `dom_structural_similarity_threshold` have `default: "RECOMMENDED_DEFAULT_PENDING_CALIBRATION"`. `satellite-ledger.ts` `satelliteConfigSchemaDefault` reads the schema default and version; `audit-core.ts` `resolveOverlapThreshold` resolves only when that default is a finite number and otherwise halts — the same code path would halt for the other two fields today even if called on them. `resolvePreflight`'s `requiredThresholdFields` are exactly these three.
- Better-than-training: under binding-seed Taken and Q1's pick, no downstream stage (audit binding, cadence, update plan) compares the live config hash to the ledger, so the one-time edit these halts force has no remaining victim.

### 4. Pitfalls

- The asymmetry will keep looking like a bug to every new reader, exactly as it did in this pass. Remover: one comment at `resolvePreflight` or in the schema stating overlap is the only field with a recommended default — documentation at the point of confusion, no behavior change. (Worth doing inside whichever leaf touches `resolvePreflight` next; not a reason to widen this chart.)
- If someone later adds numeric defaults for the other two fields to the schema for unrelated reasons, `resolvePreflight` still halts on them because it filters them before any resolution call — the fields would look resolvable but not resolve. Remover when that day comes: generalize the call then, with the calibration evidence in hand.

### 5. Question the fork does not ask

Where did the overlap default 0.3 come from — measured on real networks, or picked? If a measurement method exists, the same method could produce defensible defaults for the other two fields in a calibration pass of its own, at which point in-memory resolution becomes a small, honest change. If 0.3 was picked, the one resolved field is itself an uncalibrated number wearing a "recommended" label, and that deserves an operator look more than symmetry does.
