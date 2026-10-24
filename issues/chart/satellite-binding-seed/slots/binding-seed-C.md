# Binding seed — seat C blind notes

## Q1. Which config hash seeds `siteSeed` in `identityBindingFor`?

### 1. Pick

The plan-time ledger `config_hash`, read from `handoff.inputs.ledger_path` inside `identityBindingFor` (`audit-core.ts`). Identity inputs stay live exactly as today: `site.entity_intake` from the live config, `persona_id` from the site's `01-persona/persona.json`, geography from `effectiveSiteGeography` on the live config.

Reason: the audit verifies artifacts the planner already wrote (`02-schema/schema.json` `_identity_binding_hash`, and the same hash inside emitted JSON-LD via `assertIdentityBinding`). Those were seeded from the plan-time hash, so plan-time is the only seed the audit can honestly re-derive against. The live option is also self-contradictory: `resolvePreflight` halts `THRESHOLDS_NOT_CALIBRATED` while threshold fields hold `RECOMMENDED_DEFAULT_PENDING_CALIBRATION`, the skill quickref tells the operator to edit `satellite-network-config.json`, and that edit then trips the live-seeded binding on every site. The audit orders the edit that breaks itself.

Cost: `identityBindingFor` gains a hard ledger read (the reporter's proven local patch was 4 lines plus the matching `run-fixtures.ts` expectation, 194/194). `ledger_path` is optional in `AuditHandoff` today, so its absence must become a loud `MISSING_INPUTS` halt on this path, never a fall back to the live hash and never the silent return `validateLedgerDeliverables` uses for its own optional check.

Done-criteria that prove the pick:

1. Fixture network where the live config differs from the ledger `config_hash` only in calibration fields (a threshold value, `lighthouse_sample_size_per_site`, `drip_cadence` shape) passes `checkSchemaValidity` for every site, schema binding and JSON-LD binding both.
2. The same fixture with `target_city`, a per-site region override, `entity_intake`, or `01-persona/persona.json` `persona_id` changed still halts `IDENTITY_BINDING_MISMATCH`.
3. Missing `ledger_path`, or a ledger whose `config_hash` is absent or not a string, halts `MISSING_INPUTS` naming the field — proven by a fixture where the live hash would have matched, so a silent live fallback cannot pass the test.
4. An unedited network (live hash equals ledger hash) behaves byte-identically to today; existing fixtures stay green apart from the expectation's hash source.
5. The audit never writes the ledger; `config_hash` is unchanged after a run (assert on fixture bytes).

### 2. Rejected options

- Live config hash (today). It is the defect. It makes the seed track fields the binding was never meant to police, and it punishes the exact post-plan edits the audit's own preflight requires. Nothing downstream relies on live seeding as a feature; the only "consumer" is `run-fixtures.ts`, which derives its expected binding from a live `configHash` — a test mirroring the bug, not a contract.
- Hash of identity fields only. It can never match any existing network: the planner seeded every written `schema.json` from the whole-config plan-time hash (`network-plan.ts` `runPlan`/`planSites` via `siteSeed(configHash, siteId)`), so an identity-only audit seed mismatches every live network until re-planned, and re-planning regenerates personas, sitemaps and schema over finished content and photos (#384 urgency). It is also the re-hash family `legacy-config-compat` already rejected ("re-hashes every live network"), and making the planner switch for new networks only splits the seed definition by network age. Later cost: every config schema change must re-decide the identity field partition, forever, to protect against a drift the live identity inputs already catch.

### 3. Evidence

- Better-than-training, inspected 2026-10-24 on main 9586d0127: `audit-core.ts` `identityBindingFor` computes `sha256(stableJsonForHash(readJson(handoff.inputs.network_config_path)))` and derives `identityBindingHash(site.entity_intake ?? null, persona.persona_id, geography, siteSeed(configHash, siteId))`; `checkSchemaValidity` feeds its return to `assertIdentityBinding` over dist JSON-LD. `resolvePreflight` in the same file halts `THRESHOLDS_NOT_CALIBRATED` on marker-valued threshold fields. `grep config_hash audit-core.ts` finds no other ledger-hash comparison in the audit, so this is the audit's only wall of this class.
- Better-than-training, same pass: `network-plan.ts` `runPlan` hashes the live config at plan time and halts `CONFIG_HASH_MISMATCH` against the ledger; `planSites` seeds with `siteSeed(configHash, siteId)`; `init.ts` writes ledger `config_hash` and halts on drift. The planner side is untouched by this pick.
- Unverified report content (#384, consumer at release 3cc13e17): the ledger-reading patch passes run-fixtures 194/194 in the consumer and unblocks all 10 sites. Direction confirmed on main; the fixture count is the reporter's.

### 4. Pitfalls

- Silent degradation: `ledger_path` is optional and `validateLedgerDeliverables` returns quietly when it is undefined. If `identityBindingFor` copies that pattern, the identity check evaporates instead of halting. Remover: done-criterion 3.
- "Fix it by editing the ledger": after this pick, `ledger.config_hash` is the audit's seed of record. Any present or future code path (or operator habit formed under the old cadence halt, Q2) that rewrites it to the live hash reintroduces #384 in the audit. Remover: done-criterion 5 for the audit, and Q2's rule that cadence never rebinding-patches it.
- Per-site re-reads: `identityBindingFor` runs per site; reading and parsing the ledger each time is harmless at 10 sites but the ledger could also be resolved once by callers. Not worth new plumbing now; note only.
- Fixture masking: `run-fixtures.ts` ledger stubs carry `config_hash: 'hash'` in several places. If the binding fixtures keep deriving expectations from a live hash, the suite stays green while testing the old source. Remover: done-criteria 1 and 3 must fail against the pre-fix code (fail-first check).

### 5. Question the fork does not ask

`resolvePreflight` now resolves the overlap-threshold marker in memory (`resolveOverlapThreshold`, marker to schema default) while the other threshold fields still halt and force a config edit. Why does one calibration field get a default and the others a halt-and-edit? If all three resolved in memory, the audit would stop ordering post-plan config edits at all, shrinking this whole defect class from the other side. Worth one answer even if out of this leaf's scope.

## Q2. Cadence `CONFIG_HASH_MISMATCH` after Q1: keep, drop, or narrow?

### 1. Pick

Drop the ledger assert in `run-drip-cadence.ts` `main` (the `isCycleLedger` block comparing `ledger.config_hash` to `configHashOf(config)`). Keep `PROPOSAL_BINDING_MISMATCH` on both legs (`proposal.input_binding.config_hash` vs live hash, `input_binding.ledger_updated_at` vs ledger) and keep `NETWORK_ID_MISMATCH`.

Reason: nothing in the cadence engine consumes `ledger.config_hash` — a grep of the file finds it only in that assert. The engine's real inputs are `ledger.sites` (the site loop iterates the ledger; `config.sites` is never read by `run-drip-cadence.ts` or `proposal-context.ts`), live `config.drip_cadence` and `config.dilutor_count_range`, and the proposal. So the ledger assert protects no computation; it only enforces "no config edit since planning" at the exact stage whose primary input, `drip_cadence`, is the field #302 was about editing after planning. After Q1, keeping it creates a dead end with no supported exit: a calibrated network builds, then halts at its first cadence cycle forever. Re-planning destroys finished work; hand-editing `ledger.config_hash` to the live value would break the audit under Q1, because the audit now seeds from that field. The proposal binding is the real, time-bounded tie: `proposal-context.ts` stamps the live hash and `ledger_updated_at` at proposal generation, so any edit between proposal and apply already halts and forces a fresh proposal — which is where staleness can actually hurt.

Cost: this reverses A's autopilot pick of 2026-10-18 ("config changes respect the `config_hash` refusal") for the cadence stage specifically, and that reversal must be recorded as such, not smuggled. The refusal stays intact where it guards artifact rewriting (`init.ts`, `network-plan.ts`).

Done-criteria that prove the pick:

1. Cycle-ledger (0.4.0) fixture whose live config differs from `ledger.config_hash` only outside cadence inputs (threshold calibration) runs a cadence cycle to completion with a proposal bound to the live hash.
2. Same fixture with `drip_cadence` edited after planning also completes, and the cycle uses the edited cadence values (assert on a derived output, e.g. `quarter_length_days`-driven trigger or entry validation), not the plan-time ones.
3. A proposal bound to a stale live hash or a stale `ledger_updated_at` still halts `PROPOSAL_BINDING_MISMATCH`; a proposal for another network still halts `NETWORK_ID_MISMATCH`.
4. The cadence run leaves `ledger.config_hash` byte-identical (its proposed ledger patches touch site entries only), so a following audit still derives from the plan-time seed.
5. Frozen 0.3.0 ledger behavior is unchanged (`DRIP_APPLY_FROZEN_LEDGER` on `--apply`, dry-run reads as before).

### 2. Rejected options

- Keep the halt. After Q1 it adds no protection (Q1's audit already accepts these networks) and strands every calibrated network at cadence with only destructive exits. It also keeps the perverse operator incentive to hand-edit `ledger.config_hash`, which after Q1 corrupts the audit seed. The 2026-10-18 lock was taken when the refusal was the only integrity story; Q1 changes what the field means.
- Compare something narrower. There is no narrower baseline to compare against: the ledger stores only the whole-config `config_hash`, and inventing a cadence-fields hash requires a plan-time value that no existing ledger holds (and back-filling one is the migration walk the 2026-09-13 lock forbids). The narrow comparison that does exist is already in force: proposal binding ties the run to the live config as of proposal generation. A second narrower ledger check would duplicate it with a staler baseline. Rejected as machinery without a baseline.
- Rebind on cycle apply (not listed in Q2, rejected here so nobody reaches for it): writing the live hash into `ledger.config_hash` when a cycle applies would make the halt disappear by redefining the seed, and under Q1 the next audit would derive bindings from the new hash and mismatch every `schema.json`. This is the one option that actively breaks Q1 later.

### 3. Evidence

- Better-than-training, inspected 2026-10-24 on main 9586d0127: `run-drip-cadence.ts` `main` computes `configHashOf(config)` (`proposal-inputs.ts`, whole-config `sha256(stableJsonForHash)`) and asserts `ledger.config_hash === configHash` only inside `if (isCycleLedger)`; the site loop runs `for (const site of ledger.sites)`; live config reads are `network_id`, `drip_cadence` (including `quarter_length_days`, banned domains) and `dilutor_count_range`. `config.sites` has no reader in the cadence scripts. Proposed ledger patches are built from per-site runs and do not carry `config_hash`.
- Better-than-training, same pass: `proposal-context.ts` `main` stamps `config_hash: configHashOf(config)` and `ledger_updated_at: ledger.updated_at` into the proposal context and maps `ledger.sites`; `loadProposal` output is asserted against both in `run-drip-cadence.ts`.
- Locks as carried in INTAKE.md: operator 2026-09-13 "4a" (load-time validation only, no migration walk); A's autopilot pick 2026-10-18 (config changes respect the `config_hash` refusal); `legacy-config-compat` rejected re-hash variants. The drop pick conflicts only with the 2026-10-18 line and only for cadence.

### 4. Pitfalls

- Whole-config proposal binding is the remaining brittle edge: any config edit between proposal generation and cadence apply, even a lighthouse knob, halts `PROPOSAL_BINDING_MISMATCH`. Regenerating the proposal context is a cheap script run, but the proposal itself is recorded producer output; if regenerating it costs a producer (model) run, a harmless edit buys a paid rerun. Remover for later, not this leaf: bind the proposal to the fields cadence consumes (`drip_cadence`, `dilutor_count_range`, `ledger_updated_at`). That changes the recorded fixture shape (`regenerate-fixture.ts` hashes the whole config), so it needs its own deliberate step.
- Operator habit: consumers who learned to "fix" `CONFIG_HASH_MISMATCH` by editing the ledger will, after Q1, break their audit seed. Remover: the halt disappearing removes the incentive prospectively; networks whose ledger was already hand-rebound under the old regime are broken for the audit either way and are a support case, not code.
- Someone later "restores" the assert for symmetry with init/plan. Remover: done-criterion 2 (edited `drip_cadence` completes a cycle) makes that regression red.
- Site added to the config post-plan silently never drips, because cadence iterates `ledger.sites`. That is true today as well (the assert hid it behind a halt). A new site requires planning by design; if silence worries anyone, a site-set comparison between config and ledger is a separate, cheap check — but adding it here would be a new fail on a state that breaks nothing in cadence itself.

### 5. Question the fork does not ask

Should `init.ts` and `network-plan.ts` keep halting `CONFIG_HASH_MISMATCH` on any drift forever, now that Q1 establishes "ledger `config_hash` means plan-time, permanently"? Today an operator who calibrates thresholds can never re-run init or plan without a full re-plan conversation, even for an unrelated reason. If plan reruns are meant to stay forbidden after any edit, say so as a lock; if not, plan-time is where a rebind rule would have to live, and it is a different fork from both Q1 and Q2.
