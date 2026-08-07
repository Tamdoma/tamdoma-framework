# Position

Interview scan:

- **Scope** — `asked`. Batch 1 Q1 (blast radius) and batch 2 Q1 (sibling vocabulary coordination). Locked: repair `dev-cf-workers-deploy` fully plus a stated re-run obligation in framework sole-producer documentation, no change to the generated `.claude/workflow/skill-dependencies.yaml`; define shared terms here without blocking on either sibling.
- **Decision triggers** — `asked`. Batch 1 Q2 (producer posture) and Q3 (ownership-declaration mechanism); batch 2 Q2 (preservation-read laxity). Locked: carry-forward with fail-closed on unparseable input; a typed ownership manifest beside `ProjectDeployConfig` consumed by the merge itself; region-scoped validation that ignores `_schema_version`.
- **Acceptance criteria** — `no material fuzz`. The seed states seven criteria, each independently testable, and batch 2 Q2 settled the mechanism behind the one that was mechanism-dependent ("preservation succeeds against an artifact written by an earlier schema version"). Nothing is marked open or deferred in `plan.md` `## Acceptance Criteria`.
- **Non-goals** — `no material fuzz`. `plan.md` `## Non-Goals` names each exclusion as settled rather than open: the specific workspace's migration and its local patch, hand-editing as an alternative remedy, pipeline redesign beyond preservation, the three adjacent findings each routed to their own seed, and the siblings' own scopes.
- **Risk/rollout posture** — `asked`. Batch 1 Q4 (consumer hardening depth) settled the defence-in-depth posture: an explicit provisioning fact plus a bring-up refusal, with remote preflight reconciliation against the Cloudflare API excluded from this issue.

**The seed is correct, and the defect is wider than it states.** Every claim I checked held against live code, and two regions the seed does not mention are erased by the same write.

`projectConfigFromPrep` takes `handoff: PrepHandoff` as its only argument and returns a fresh object literal with `builds: {}` hardcoded; `runPrep` then commits that literal over the existing file (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`). Four regions of the artifact are settled by later lifecycle steps and blanked by that write:

| Region | Written by | Prep re-run result |
|---|---|---|
| `builds.{repo_connection_uuid, production_trigger_uuid, preview_trigger_uuid, build_token_uuid}` | `runBringUp` via `persistBuildResource` | erased to `{}` |
| `go_live.config_sync_smoke` | `runGoLive` via `persistConfigSyncSmoke` | erased |
| `review.{mode, wrapper_path, build_evidence_path, probe_evidence_path}` | `runReviewDeploy` | erased |
| `worker.workers_dev_post_go_live` | settled at go-live | reset to the hardcoded `disable_after_config_sync` |

All four are declared legal, representable properties of the artifact (`.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`); `builds` and `review` are optional, so an emptied file still validates and nothing downstream can detect the loss. The consumer then converts that silence into infrastructure: `runBringUp` reads each identifier as `config.builds.<key> ?? await client.create...`, so all four fall through to creation (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`).

The `review` erasure deserves emphasis because it is the case the blocked workspace was actually in. The operator was entering the built-site review phase. A prep re-run there blanks `review.mode: on`, and prep separately rewrites `wrangler.jsonc` in its preview-safe form with no review wrapper reference. The sanctioned remedy would therefore have silently torn down review mode *and* orphaned the pipeline, in one call, reporting success.

**Two findings the seed does not raise.**

First, the sole-producer path is the only writer of this file that bypasses the shared atomic primitive. `runPrep` commits through a module-local `writeYaml` helper — a bare `writeFile` of a YAML dump, taking no schema argument. `persistBuildResource`, `persistConfigSyncSmoke`, `runReviewDeploy`, and `runGoLive` all use `writeYamlAtomic` from `.claude/skills/_shared/libraries/atomic-write/`, which validates against the schema before replacing the file. The step the framework trusts most is the one with the weakest write.

Second, the version boundary is narrower than the seed implies, and that is good news. Commit `8cbdb147` bumped `_schema_version` from `1.0.0` to `2.0.0`, and the sole breaking change was adding a required `worker.artifact_authority` object. The `builds`, `go_live`, and `review` shapes are byte-identical across the boundary. The migration is hostile only at the whole-file level; at the region level, one schema already covers both versions. That is exactly what makes the locked region-scoped preservation read cheap and safe.

**The framework already has the concept this defect violates — it is just directional.** `.claude/docs/concepts.md` `## Phase-Boundary Contract Coverage` states: "Cross-phase contracts must name the artifact shape at the producer/consumer boundary... A producer writes and verifies its own evidence shape before the consumer mutates downstream state; the consumer references that evidence rather than recreating its facts." That paragraph models one direction only — producer writes, consumer reads. It has no statement covering a consumer that writes *back* into the producer's artifact, which is precisely the shape here. The vocabulary gap is one paragraph wide in a document that already owns the concept.

# Recommended Direction

Seven proposals, ordered by dependency. P1-P3 are the fix; P4-P5 are the consumer-side defence; P6-P7 are the durable contract and the regression lock.

**P1 - A typed ownership manifest is the single source of truth.**
Add to `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`, beside `ProjectDeployConfig`, a `DownstreamOwnedRegion` type and an exhaustive manifest mapping each downstream-owned region to its owning deploy action. Shape it as a mapped type over the region keys — `Record<DownstreamOwnedRegion, DeployAction>` — so that adding a region to the union without declaring its owner is a compile error rather than a code-review miss. `DeployAction` already exists in that module as `"prep" | "bring_up" | "review_deploy" | "go_live"`, so the manifest reuses the skill's existing vocabulary rather than inventing an owner enum. This is the artifact that satisfies "declared, not left to author recall."

**P2 - Derive the preservation read from the manifest; do not write it twice.**
Add a preservation reader in `deploy-core.ts` that: reads the file, returns `null` when absent; parses YAML and halts on a parse failure; then validates *only* the manifest-named regions against a narrow region schema, ignoring `_schema_version` and every producer-owned field. The region schema must be generated from, or structurally shared with, the same source as the manifest. If the manifest and the region schema are hand-maintained as two lists, we have rebuilt this exact defect one level up — a declaration that can silently disagree with the thing it declares.

**P3 - Thread the preserved regions through the constructor, and fix the write.**
Change `projectConfigFromPrep` to take the preserved regions as a second parameter and merge them over its constructed literal, replacing the hardcoded `builds: {}`. Preserve `worker.workers_dev_post_go_live` the same way rather than re-asserting the default. In the same change, switch `runPrep` from the module-local `writeYaml` to `writeYamlAtomic`, deleting the local helper if it has no other caller. This is a genuine reduction: one fewer write path, and schema validation moves to the write boundary where every sibling writer already has it.

**P4 - Record a provisioning fact that survives preservation.**
Add an optional marker under `builds` in `project-deploy.schema.json` and `ProjectDeployConfig`, written by `runBringUp` once provisioning succeeds and listed in the P1 manifest so preservation carries it. Keep `_schema_version` at `2.0.0`. A new optional property under an existing object needs no version bump, and bumping would force updating the `const` plus every `_schema_version: "2.0.0"` literal in `deploy-core.ts` for no gain.

**P5 - Make bring-up refuse rather than duplicate.**
Before the `??` creation fallbacks in `runBringUp`, halt when the marker is present but the identifiers it covers are absent, with a dedicated halt code named in `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` alongside the existing `BUILDS_TRIGGER_FAILED` and `BUILDS_TOKEN_MISSING`. Critically, the legacy case — marker absent, identifiers present — must be treated as provisioned and left alone. Every project provisioned before this change is in that state, so getting this branch wrong converts a silent-erasure bug into a universal false halt.

**P6 - Put the framework vocabulary in `concepts.md`, not the skill-shape contract.**
Extend `.claude/docs/concepts.md` `## Phase-Boundary Contract Coverage` with the missing direction — a later step may enrich an earlier step's artifact, and a sole producer must therefore preserve or refuse — and add the supporting term to that document's concept table, following the existing row style. Add the concrete re-run obligation to `.claude/skills/dev-cf-workers-deploy/SKILL.md` beside the existing sole-producer line.

I recommend against placing the obligation in `.claude/workflow/skill-shape-contract.md`, and I am flagging this as a deliberate divergence from the operator's G1 lock for synthesis to resolve. That document's own `## Purpose and Scope` scopes it to "what belongs in `SKILL.md`, what belongs in `subroutines/...`, how selected subroutines are encoded... and how a spawned skill behaves when explicit subroutine targets are present or omitted," and it explicitly disclaims implementation and runtime-validation concerns in `## What This Contract Does Not Govern`. It also carries a frozen `## Citation Anchors` list with an amendment-log discipline. An artifact-lifecycle obligation is not a skill-shape rule; putting it there widens a contract that has deliberately narrow edges. `concepts.md` already owns producer/consumer artifact-shape vocabulary and is the surface the two sibling issues would naturally draw on, which also serves the G5 lock at no extra cost.

**P7 - Lock both directions with tests that fail against today's code.**
Extend `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, which already exercises `runPrep` against a fixture in `test("prep writes preview-safe wrangler config and project deploy config")`. Add: preservation of a fully-provisioned config across a prep re-run; genuine emptiness on a fresh project; preservation across a synthetic `1.0.0` fixture missing `worker.artifact_authority`; a halt on an unparseable config; and a bring-up halt when the marker is present with identifiers absent.

# Risks

**R1 - The manifest and the region schema become two lists that drift.** This is the highest-severity risk because it recreates the issue's own defect. Smallest safe mitigation: derive one from the other in code, and add a test asserting the manifest's key set equals the region schema's property set.

**R2 - The legacy provisioning branch is a universal-breakage risk.** Every project provisioned before P4 has identifiers but no marker. If that state halts, the fix bricks every existing deployment. Mitigation: an explicit test for the legacy state, plus stating the branch semantics in the plan rather than leaving them to implementation.

**R3 - The G1 lock names a document whose scope excludes this.** Recorded in P6. If synthesis upholds `skill-shape-contract.md`, the addition needs a new anchor and an addendum-log entry per that document's own amendment discipline, which is a heavier change than the equivalent `concepts.md` paragraph.

**R4 - `additionalProperties: false` means preservation is closed in the forward direction too.** Every object in `project-deploy.schema.json` sets it. A preservation read of a file written by a *future* schema with a new downstream-owned field will silently drop that field — the same bug class, one version forward. I do not propose solving it here, but the plan should name it so the next schema bump does not rediscover it.

**R5 - Region-scoped validation is laxer than the pipeline's normal read by design.** A config whose *producer-owned* fields are corrupt now passes the preservation read, gets rebuilt from the handoff, and validates on write. That is the intended behavior, but it means prep silently repairs producer-owned corruption while refusing downstream-owned corruption. The asymmetry is defensible and should be stated, not discovered.

**R6 - Scope drift into the siblings.** The G5 lock authorizes defining shared terms here. It does not authorize refactoring `export-schema-unvalidated`'s or `output-declaration-unrepresentable`'s surfaces, and neither has written a position yet.

# Simpler Alternative

Roughly thirty lines, no new concepts: in `runPrep`, read the existing config with a tolerant YAML load, spread `builds`, `go_live.config_sync_smoke`, `review`, and `worker.workers_dev_post_go_live` over the constructed literal when present, switch to `writeYamlAtomic`, and add the two directional regression tests.

This satisfies five of the seed's seven acceptance criteria outright. It fails "downstream-owned regions are declared, not left to author recall" — the region list lives in one function body — and it does nothing for consumer-side defence.

I do not recommend it as the primary path, because the seed's whole argument is that this class of defect comes from undeclared ownership, and a fix that leaves ownership undeclared repairs the instance while preserving the cause. But it is the correct fallback if scope pressure appears during implementation: P1-P3 in the simple form deliver the safety, and P4-P7 can be sequenced behind them without rework.

# Checklist

**W1 - Ownership declaration**
- [ ] Add `DownstreamOwnedRegion` and an exhaustive `Record<DownstreamOwnedRegion, DeployAction>` manifest to `scripts/libraries/contracts.ts`, reusing the existing `DeployAction` union.
- [ ] Cover all four regions: `builds.*`, `go_live.config_sync_smoke`, `review.*`, `worker.workers_dev_post_go_live`.
- [ ] Verify: `bun run hooks:typecheck` passes, and removing a region's owner entry produces a type error.

**W2 - Preservation read**
- [ ] Add a preservation reader in `deploy-core.ts`: absent file returns `null`; parse failure halts with a named code; region-scoped validation ignoring `_schema_version`.
- [ ] Derive the region schema from the manifest rather than hand-maintaining a parallel list.
- [ ] Verify: a test asserting manifest key set equals region schema property set.

**W3 - Producer repair**
- [ ] Add the preserved-regions parameter to `projectConfigFromPrep`; replace the hardcoded `builds: {}`; stop re-asserting `workers_dev_post_go_live`.
- [ ] Switch `runPrep` to `writeYamlAtomic`; delete the local `writeYaml` if unused.
- [ ] Verify: `test("prep writes preview-safe wrangler config and project deploy config")` still passes unchanged.

**W4 - Consumer hardening**
- [ ] Add the optional provisioning marker to `project-deploy.schema.json`, `ProjectDeployConfig`, and the W1 manifest; keep `_schema_version` at `2.0.0`.
- [ ] Write the marker in `runBringUp` after provisioning succeeds.
- [ ] Halt before the `??` creation fallbacks when the marker is present and identifiers are absent; add the halt code to `halt-codes.ts`.
- [ ] Treat marker-absent-with-identifiers-present as provisioned; do not halt.
- [ ] Verify: bring-up tests for the erased state (halts) and the legacy state (proceeds).

**W5 - Contract and documentation**
- [ ] Extend `.claude/docs/concepts.md` `## Phase-Boundary Contract Coverage` with the enrich-back direction and the sole-producer preserve-or-refuse obligation; add the term to that file's concept table.
- [ ] Add the concrete re-run obligation to `dev-cf-workers-deploy/SKILL.md` beside the existing "prep is the only project-config producer" line.
- [ ] Add index rows for `scripts/deploy-core.ts`, `scripts/libraries/contracts.ts`, and `data/project-deploy.schema.json` in `.claude/docs/reference-index.md`, which currently indexes six peripheral deploy files but none of these three.
- [ ] Verify: `bun run framework:verify` (or the repo's documented equivalent) passes.

**W6 - Regression lock**
- [ ] Preservation across a prep re-run on a fully-provisioned fixture.
- [ ] Genuine emptiness on a fresh fixture.
- [ ] Preservation across a synthetic `1.0.0` fixture lacking `worker.artifact_authority`.
- [ ] Halt on an unparseable existing config.
- [ ] Verify: each preservation test is confirmed to fail against the pre-fix code before the fix lands.

**W7 - Preservation constraints (must not regress)**
- [ ] Sole-producer exclusivity is unchanged; no hand-edit path is introduced.
- [ ] Prep on a greenfield project produces byte-equivalent output to today.
- [ ] `wrangler.jsonc` emission, artifact-authority proof, and review-wrapper install behavior are untouched.
- [ ] `.claude/workflow/skill-dependencies.yaml` is not modified, per the G1 lock.

## Rebuttal Addendum

### Rebuttal Round 1

Slot B's position is sound and converges with mine on the shape of the fix. I concede three factual corrections to my own position, contest one recommendation on decisive evidence, and raise one ownership-classification error that we both made in opposite directions — which turns out to be the most useful finding of the round.

**Concession 1 - I attributed `go_live.config_sync_smoke` to the wrong action.** My position's region table says it is written by `runGoLive`. It is not. `persistConfigSyncSmoke` has exactly one caller, inside `runBringUp`'s liveness block (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` - `runBringUp`, the `persistConfigSyncSmoke` call guarded by `!livenessCheck.skipped`). Slot B's attribution — "`go_live.config_sync_smoke` (bring-up)" — is correct and mine is wrong.

**Concession 2 - I missed a second writer of `review`.** Slot B cites `turnReviewModeOff`, which I did not find in my pass. It exists and is called from the go-live path (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` - `turnReviewModeOff`, invoked from `runGoLive`). So `review` has two downstream writers, not one. Slot B's "review-deploy/go-live" attribution is correct.

**Concession 3 - Slot B's handling of the absent provisioning fact is better than mine.** My P5 collapsed the legacy case to "marker absent with identifiers present means provisioned, proceed." Slot B splits it further: with no fact recorded, reuse whatever identifiers exist, create only the missing ones, and stamp the fact once the set is complete. That preserves crash recovery through a *partially* provisioned run, which my formulation would have obscured. Adopt slot B's version.

**Contest - the schema version bump is not compatible, and it would fire this issue's own failure mode across every provisioned project.** Slot B recommends that adding `builds.provisioned` "should receive an explicit compatible version bump rather than silently changing the `2.0.0` contract." No compatible bump is available here. `_schema_version` is declared as `{ "const": "2.0.0" }`, not a range or enum (`.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` - `_schema_version`), and every non-prep action validates the whole config against that schema on entry (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` - `readProjectConfig`, called by `runBringUp`, `runReviewDeploy`, and `runGoLive`). Bump the const to `2.1.0` and every deploy config already on disk becomes invalid at the first read of the next bring-up, review-deploy, or go-live — the exact "halted at first read on a version mismatch" symptom this issue exists to remove, delivered to the entire fleet at once, with the only remedy being a prep re-run. That is the trap, reproduced.

The two escapes both defeat the purpose. Widening the const to an enum of `2.0.0` and `2.1.0` makes the version stop enforcing anything, so the bump becomes decorative. Requiring a prep re-run everywhere makes an optional additive field into a forced migration. Since the field is optional, purely additive, and its absence is already load-bearing under slot B's own partial-progress rule, keep `_schema_version` at `2.0.0`. I read slot B's concern as being about *silence* rather than about the number, and that concern is better answered by the next point.

**Sharpen, don't split - slot B already saw the right fork and I want to pick a side.** Slot B's checklist offers "making `provisioned: true` with missing identifiers invalid **or** explicitly halt-worthy." Make it invalid, in the schema, via `dependentRequired` on the `builds` object listing the four identifiers. Ajv 2020 supports it, `builds` already carries `additionalProperties: false` and no `required` list, so this adds a constraint without touching the version. That makes the erased-with-marker state unrepresentable rather than merely detected.

But then the two halves must not be specified as if both are load-bearing. Once the schema forbids the state, a config that reaches it fails inside `readProjectConfig` before `runBringUp`'s explicit check can run, so slot B's named-missing-keys halt becomes unreachable through the normal path. The diagnostic value slot B wants is real and should be kept — it just belongs at the read boundary, as a specific halt code and message when the config fails validation on the `builds` dependency, rather than as a separate pre-mutation check that cannot fire. Synthesis should choose one authority and state which.

**The finding neither of us got right, and what it implies.** Slot B lists `go_live.durability_model` and `worker.workers_dev_post_go_live` as downstream-owned, under "go-live policy." My position listed `worker.workers_dev_post_go_live` as "settled at go-live." Both are wrong. Neither field is written anywhere after prep. Across the module they appear only as reads — the Wrangler config's `workersDev` derivation, the smoke-record consistency comparison, the smoke record's own copied values, and the go-live evidence payload (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` - `wranglerConfigFromProject`, the `config_sync_smoke` comparison halt, `runBringUp`, `runGoLive`). Prep writes both as constants and nothing re-settles them.

They are therefore a third category that neither position named: producer-owned fields with no downstream writer, where a *legacy* file may nonetheless carry a value prep would reset. A 1.x config holding `keep_enabled` would be silently flipped to `disable_after_config_sync` by a re-run, changing observable go-live behavior — but preserving it would mean carrying forward a value no sanctioned writer produces. I do not think it belongs in the ownership manifest, and I no longer claim it as an erased downstream region; my position's table row for it should be treated as withdrawn. Synthesis should decide it explicitly rather than let it fall through.

The implication is bigger than the field. Two independent consultants, both reading the same module in the same pass, produced two different and both-incorrect owner attributions for the same regions. That is precisely the author-recall failure this issue is about, occurring inside the issue itself. Neither proposed mitigation catches it: slot B's enrich-every-region fixture proves a listed region survives, and my manifest-versus-region-schema key-set equality test proves no key is missing — but a region listed with the *wrong owner*, or listed when it has no downstream writer at all, passes both. The manifest needs its owner column verified against the set of fields actually written outside prep, not authored from reading comprehension. I recommend the plan require that verification and treat the manifest's owner attribution as a claim to be checked, not a declaration to be trusted.

**Ordering, which slot B implies and the plan should state.** Slot B's checklist requires prep to halt "without replacing the existing config or `wrangler.jsonc`." That is a real constraint with a concrete consequence: `runPrep` currently writes `wrangler.jsonc` immediately before the deploy config (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` - `runPrep`), so the preservation read and every halt it can raise must be hoisted above that write. Otherwise a preservation failure leaves a rewritten `wrangler.jsonc` beside an un-rewritten `deploy.yaml` — a torn state worse than the one we are fixing. Neither position stated the ordering; it should be an explicit plan item.

**Two small corrections to slot B's cleanup item.** Slot B says remove the local YAML writer and `dump` import "only if `runPrep` is their sole caller." Checked: `writeYaml` has exactly one caller and is safe to remove, but `readYaml` has two and must stay (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` - `writeYaml`, `readYaml`, `readProjectConfig`, `readRegistry`). The `dump` import stays with `readYaml`'s sibling `load` regardless. Separately, slot B's checklist omits the reference-index rows my W5 raises: the index carries rows for six peripheral deploy files but none for `deploy-core.ts`, `contracts.ts`, or `project-deploy.schema.json`, the three surfaces this repair touches (`.claude/docs/reference-index.md`). Adding them is small and keeps the configured lookup surface honest.

**Where I hold my position, narrowed.** On documentation placement, slot B follows the G1 lock literally and proposes the obligation "under the skill-shape contract's `SKILL.md` ownership guidance." That anchor choice is better than a generic addition, and it moves me part way. `## SKILL.md Ownership` genuinely governs what a skill's `SKILL.md` must contain (`.claude/workflow/skill-shape-contract.md` - `## SKILL.md Ownership`), so a rule of the form "a skill declaring an exclusive producer must state that producer's regeneration obligation in `SKILL.md`" is in scope there — it is an authoring requirement about SKILL.md content.

What is still out of scope for that document is the obligation itself and the vocabulary behind it, which describe runtime artifact behavior; the contract's `## Purpose and Scope` and `## What This Contract Does Not Govern` both disclaim that territory, and its `## Citation Anchors` are frozen under an amendment discipline. The concept already has a home: `.claude/docs/concepts.md` `## Phase-Boundary Contract Coverage` states the producer/consumer artifact-shape rule in the forward direction only and has no sentence for a later step enriching an earlier step's artifact (`.claude/docs/concepts.md` - `## Phase-Boundary Contract Coverage`). Slot B's own four terms — baseline producer, downstream enricher, owned region, regeneration invariant — are exactly what that section and its concept table are shaped to carry, and putting them there also discharges the G5 lock, since it is the surface both sibling issues would draw on.

So I withdraw the either/or framing from my P6 and propose the split: the obligation and the four terms land in `concepts.md`; a one-line authoring requirement lands in `skill-shape-contract.md` `## SKILL.md Ownership`; the concrete rule lands in the deploy skill's `SKILL.md` and `prep/emit-deploy-config.md` as slot B proposes. That satisfies the G1 lock's letter, respects the contract's declared edges, and costs one paragraph more than either of our original proposals.

### Rebuttal Round 2

Three forks, three answers. I hold my F1 position on decisive new evidence, sharpen F2 into a form that gives slot B the diagnostic it asked for through an existing in-module primitive, and reverse myself on F3 — my round-1 reading of both documents was wrong.

**F1 - Exclude the policy fields. The decisive fact is that no sanctioned input path can ever set them to a non-default value.**

`deploy-handoff.schema.json` declares no input for either field: neither `workers_dev_post_go_live` nor `durability_model` appears anywhere in the handoff contract, while every other `worker.*` value prep writes is copied from `handoff.inputs` (`.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` - `projectConfigFromPrep`). Both were introduced as bare literals in a single commit, and no writer has been added since. Combined with the round-1 finding that nothing writes them after prep, the full picture is: **there is no sanctioned path, at any lifecycle stage, that produces a value other than `disable_after_config_sync` and `config_declared`.**

That settles the fork's stated consequence. The brief warns that excluding the fields could "silently change go-live behavior and can strand an existing smoke record behind a mismatch halt." Trace it: `persistConfigSyncSmoke` copies the *then-current* config values into the smoke record at bring-up, and `assertConfigSyncSmokeSettled` halts when the recorded copy and the live config disagree (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` - `runBringUp`'s `persistConfigSyncSmoke` call, `assertConfigSyncSmokeSettled`). For a prep re-run to create that disagreement, the pre-existing config must hold a value the prep literal will overwrite. Since only the literal is reachable, the only configs that can reach the mismatch are hand-edited ones — and hand-editing is an excluded remedy under the brief's `## Constraints and exclusions`. So excluding the fields introduces zero regression across every state a sanctioned run can produce, and preserving them would specifically make an unsanctioned hand-edit durable across the very step that exists to reassert producer ownership.

Slot B's proposed remedy is an entry shape that "can express a policy-owned value with no current downstream writer." I think that shape is the defect in miniature. The manifest's contract is *which regions a later step owns*, and it is the single artifact the acceptance criteria call "declared, not left to author recall." An entry whose owner column names a step that writes nothing makes the declaration false at its first row, and it is precisely the kind of plausible-but-unverified attribution that both of us produced in round 1. A manifest with a "sometimes the owner is not a writer" escape hatch cannot be checked against live code, because there is nothing to check against.

The forward-looking case slot B is protecting against does not need the escape hatch either. If either field later becomes handoff-driven, prep will derive it from `handoff.inputs` like every sibling `worker.*` value, so a re-run with the same handoff reproduces it. It stays producer-owned in that world too. The manifest never needed a row for it.

One thing I owe slot B: the exclusion must be *stated*, not silent. A future reader looking at a manifest that omits `worker.workers_dev_post_go_live` cannot tell whether it was considered and excluded or simply missed. Plan item: the manifest carries a short comment, or the plan carries an explicit line, recording that these two fields are producer-owned constants with no downstream writer and are deliberately outside the preservation set. And the round-1 verification obligation still binds: the manifest's owner column must be checked against the set of fields actually written outside prep, which is the test that catches this class of error rather than re-litigating it per field.

**F2 - The schema is the authority. Slot B's named-keys diagnostic is right and is delivered by the same mechanism, plus one existing primitive.**

The schema route is enforced at strictly more boundaries than a `runBringUp` check. `builds` carries `additionalProperties: false` and no `required` list, so `dependentRequired` listing the four identifiers drops in without touching the version or any existing shape (`.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` - `builds`). The validator is `Ajv2020` with `allErrors: true`, so `dependentRequired` is a supported core keyword and every missing dependent is reported in one pass (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/json-schema.ts`). Critically, the shared writer validates against the same schema *before* replacing the file (`.claude/skills/_shared/libraries/atomic-write/index.ts` - `writeYamlAtomic` calling `assertValidSchema`). So the constraint guards every write site as well as every read site: no sanctioned writer can persist the inconsistent state, and no non-prep action can read past it. A check inside `runBringUp` guards one call site and leaves review-deploy and go-live reading the bad state unguarded.

That is also why `allErrors: true` answers slot B's actual requirement. Slot B asked bring-up to "halt with the missing key names." An Ajv `dependentRequired` failure names exactly the missing dependent keys — the same diagnostic, produced at every boundary instead of one.

Where slot B's concern has real teeth is the *halt shape*, and I did not see this in round 1. `readProjectConfig` validates through `assertValidSchema`, which **throws a plain `Error`** rather than calling `halt()` (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/json-schema.ts` - `assertValidSchema`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` - `readYaml`, `readProjectConfig`). A schema-only enforcement therefore routes this failure through the untyped-throw path, which is one of the three adjacent defects the brief explicitly routes to its own seed under `## Non-Goals` — so I cannot lean on that path being fixed here.

The repair is small and reuses what the module already has, rather than adding the unreachable pre-mutation check. `validateForHalt` exists in the same library, is already imported into `deploy-core.ts`, and is already used twice in exactly this shape — validate, then `halt("INVALID_HANDOFF" | "INVALID_CONFIG", \`... ${validation.errors}\`, "validation/preflight", {context})` (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` - `parseHandoff`, the `packageScriptsSchema` validation). Change `readProjectConfig` alone to that pattern with a dedicated code and the config path in the context payload. Leave `readYaml` and the registry path untouched.

So my F2 answer is: `dependentRequired` in the schema is the single authority; `readProjectConfig` becomes a structured halt so the authority is diagnosable; no separate consistency branch is added to `runBringUp`. This satisfies the G4 lock's behavior — bring-up refuses rather than duplicating — while refusing at three actions instead of one. If synthesis disagrees and keeps the runtime check, it must say so explicitly and drop `dependentRequired`, because specifying both leaves a branch that provably cannot execute.

**F3 - I was wrong about both documents. Adopt slot B's placement, with one narrower addition than my round-1 split.**

I made two factual claims in round 1 that the live surfaces do not support.

First, I claimed `skill-shape-contract.md` `## What This Contract Does Not Govern` disclaims "implementation and runtime-validation concerns" as a category. It does not. That section is a list of *deferred issue ownership* — issue 02 owns generators and templates, issue 03 owns hook and schema validation, issue 04 owns scanner thresholds, issues 05-08 own individual skill migrations (`.claude/workflow/skill-shape-contract.md` - `## What This Contract Does Not Govern`). It defers who implements enforcement; it does not exclude authoring rules about skill behavior. And `## SKILL.md Ownership` names "skill-wide invariants" among the content `SKILL.md` must carry (`.claude/workflow/skill-shape-contract.md` - `## SKILL.md Ownership`). A sole-producer regeneration obligation is a skill-wide invariant by that section's own list. Slot B's placement is correct on the document's own terms.

Second, my R3 said the addition "needs a new anchor and an addendum-log entry per that document's own amendment discipline." The document says the opposite: "These anchor IDs are frozen. Renaming one is a contract amendment and requires an addendum-log entry" (`.claude/workflow/skill-shape-contract.md` - `## Citation Anchors`). Adding prose beneath the existing `#skill-md-allowed-content` anchor renames nothing. Slot B's reading is right and mine was wrong. R3 should be struck from my risk list.

Third — and this is the one that reverses my preference rather than merely correcting it — `concepts.md` `## Phase-Boundary Contract Coverage` is not general producer/consumer vocabulary. Its scope is blueprint-authored `## Phase Contracts` tables scanned by `framework:verify`, with `enforced_by` rows naming an enforcement layer; the producer/consumer sentence sits inside that discipline and its examples are blueprint phase transitions (`.claude/docs/concepts.md` - `## Phase-Boundary Contract Coverage`; and the concept-table row defining the term as "Blueprint-authored `## Phase Contracts` section scanned by `framework:verify`"). A deploy skill's on-disk `project-deploy.yaml` is not a blueprint phase contract. Putting a skill-artifact regeneration rule in that section would widen a scanner-backed authoring discipline to cover something the scanner does not see — the same category error I accused slot B of making about the skill-shape contract. I withdraw the proposed `concepts.md` section addition.

What I still think is needed, and it is one row rather than a section: the G5 lock puts the shared vocabulary in this issue, and both siblings are about artifact contracts, not skill authoring. If the four terms live only inside a skill-authoring invariant, the siblings have no neutral definition to cite. The `concepts.md` concept table is the framework's general glossary — it already carries cross-cutting entries well outside blueprint scope, such as `Operator invariant` and `Workspace Resume State` (`.claude/docs/concepts.md` - concept table). One row there defining the baseline-producer/downstream-enricher/owned-region/regeneration-invariant relationship gives the siblings a citable definition at the cost of a single table line, touches no scanner-backed section, and leaves the obligation itself where slot B correctly places it.

So my F3 answer: obligation and invariant in `skill-shape-contract.md` under the existing `#skill-md-allowed-content` anchor, exactly as slot B proposes; concrete rule in the deploy skill's `SKILL.md` and `subroutines/prep/emit-deploy-config.md`, as slot B proposes; one glossary row in `concepts.md`, no section change and no new anchor. If synthesis judges the glossary row to be outside the G1 lock's two named documents, drop it — the obligation placement is settled either way, and I am not defending the row at the cost of the lock.

**Reference-index rows.** The brief classifies these as a maintenance preference with no behavioral consequence, and slot B argues they are not part of the locked repair. I accept both readings and withdraw the item from the implementation scope; the drift stays recorded in `## Doc/Code Tensions` where it already is.

## Fidelity Audit

Pending.

## Addendum Log

- 2026-08-07: Placeholder file created during portable seed import.
- 2026-08-07: Slot A independent planning position written after a two-batch position interview. Diverges from the G1 lock on one point: recommends `.claude/docs/concepts.md` over `.claude/workflow/skill-shape-contract.md` as the framework-documentation home, on the grounds that the latter's own `## Purpose and Scope` excludes artifact-lifecycle obligations. Flagged for synthesis in `# Recommended Direction` P6 and `# Risks` R3.
- 2026-08-07: Slot A rebuttal round 2 written against the shared `## Frozen Fork Brief - PRE-R2`. F1: hold exclusion of the two policy fields, on the new finding that `deploy-handoff.schema.json` exposes no input for either, so no sanctioned path can produce a non-default value. F2: schema `dependentRequired` as sole authority, plus upgrading `readProjectConfig` to the existing `validateForHalt` + `halt` pattern so the refusal is structured rather than an untyped throw. F3: reversed — adopt slot B's `skill-shape-contract.md` placement, struck R3 as factually wrong about the citation-anchor discipline, withdrew the `concepts.md` section addition after finding that section is blueprint/scanner-scoped, and narrowed to one glossary-table row. Withdrew the reference-index rows from implementation scope.
- 2026-08-07: Slot A rebuttal round 1 written against slot B's independent position. Conceded three factual corrections (`config_sync_smoke` owner, second `review` writer, partial-progress handling); contested the schema version bump on `_schema_version` const evidence; withdrew the `worker.workers_dev_post_go_live` row from the erased-region table after finding it has no downstream writer; narrowed the P6 documentation divergence into a three-way split.
