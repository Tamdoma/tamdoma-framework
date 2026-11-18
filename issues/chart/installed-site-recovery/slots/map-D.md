# Map D: installed-site-recovery

Slot D, read 2026-11-18 at head `def6a2465a`. All seven seeds reproduced by code inspection. No fixture was run. Paths are relative to the framework root.

## 1. Seeds at head

| Seed | Verdict | Evidence at head |
|---|---|---|
| #661 | Still reproduces | `validate-orchestrator-work.ts:371` honors a declared output window only when `caller.agentId` is a non-empty string. `dev-build-redirects` and `dev-build-emdash` are the only `output-type: artifact` handoff skills with no `context: fork` (frontmatter scan of all `SKILL.md`). `technical-seo-fix.md:94` tells a `skill: manual` phase to write under `deliverables/`. New at head: `technical-seo-fix.md:119` (append to `promotion.yaml`) hits the same refusal, because `.spec/shared/deliverables/` matches `^\.spec/[^/]+/deliverables/` (`validate-orchestrator-work.ts:231`). The seed had not inspected that. |
| #675 | Partly fixed, data loss remains | `emit-map.ts:66` still writes the whole file from map rows only. The inventory half is fixed: `04f69df1e5` (2026-11-12, already inside release `cdaafb3c`) added `--url-list` and `--prior-map` sources (`build-redirect-inventory.ts:26,125,669`), so existing redirect sources can enter the map. The crawl still drops non-200 rows (`:332`). New: the verifier also assumes whole-file ownership. `verify-redirect-continuity.ts:253-256` fails any rule whose source is not in the approved map, and `:226` fails any non-301 rule. Keeping hand-written lines today would fail the verifier. |
| #676 | Still reproduces | `build-verify.md:9-31` requires `component_library_path`, `composition_maps_path`, `analytics_config_path`, `schema_recommendations_path`. `extension.yaml:50-60` routes `redirect-rebuild` to `build-verify`. |
| #677 | Still reproduces | `verification-gates.ts:311-313` returns `GATE_DIST_ROOT_FOREIGN_BUILD` when `.build-published.json` is absent. All 18 gates bind `build-verify` (`verification-gates.json`). `setup.md:78` installs the kit copies only in new-project setup. `run-factory-update.ts:388-390` refuses every consumer path. A manual repair text exists (`kit/README.md:556-563`) but the refusal does not name it, and nothing covers `.page-bindings.json`. |
| #678 | Still reproduces | `interaction-checkpoints.md:184` points to a section that does not exist. `phase_reset` has readers (`validate-phase-sequence.ts:60,469,511-537`, `invoke-contract.md:16-18`) and no writer anywhere in hooks or workflow scripts. New: a dispatch of an earlier phase is admitted (`validate-phase-sequence.ts:610-614`, "Returning to phase"), but its completion cannot move the tuple (`posttool-core.ts:396-411` refuses when the slot does not hold the matched phase). So rework is admitted and then has no close. |
| #680 | Still reproduces | `record-residue-acceptance.ts` has no advance call. Its only transition is deleting `pending_verification_gates` entries (`:154`). Completion excuses accepted findings only when a gate produced them (`skill-completion.ts:372-376,388`). A coverage residue log is never DONE evidence (`validate-phase-sequence.ts:352`). I did not run `recheck-completion.ts` after an acceptance, so that path is unproven. Low confidence on that one point. |
| #684 | Still reproduces | `shared-promotion.ts:396-403` refuses when the shared root exists and `readPromotionRecord` returns null. Missing, unparsable and non-mapping records share that one branch (`:223-238`). `posttool-core.ts:264-274` prints only the generic recheck command. |

Consumer check: the local checkouts of `Doctor Lanna` and `Glow by Elena Reitman MD` have an empty `website/` folder, so I could not confirm the `_redirects` or `astro.config.mjs` shapes there. `Soris Pain Vascular Institute` was not opened.

## 2. Root mechanisms

The intake grouping ("writers and phases assume a fresh install") holds for three seeds only. The code shows four mechanisms.

- **M1. The walk has one close and no other move.** A non-parallel, non-checkpoint phase closes only when the completion hook sees a DONE log (`posttool-core.ts:450`). `advance-phase.ts:3-5` covers two other categories. Accepted residue (#680), rewind (#678) and a phase that cannot pass (the end state of #676 and #677) have no tuple writer. This is not a fresh-install assumption. It happens on new sites too.
- **M2. A route carries every assumption of its heaviest user.** Required inputs live on the subroutine (`build-verify.md`) and gates bind by route name. `redirect-rebuild` needs one `astro build` so that `dist/_redirects` matches `public/_redirects`. By reusing `build-verify` it imports four design-chain inputs (#676) and 18 full-site gates (#677 as it blocked this blueprint).
- **M3. Framework state stored in files nobody reconciles.** Kit copies inside the consumer project (#677), a shared pack with no record (#684), and a whole-file write over a file the client also edits (#675). Each writer assumes it created the file. This is the fresh-install mechanism.
- **M4. Write permission keyed on caller type, not on the declared contract.** The guard asks "is this an agent" instead of "does a live window of an inline dispatch cover this path" (#661). Manual phases declare no outputs at all, so a blueprint can name a path no one may write.

Point defect inside #661: `technical-seo-fix.md:94,119` name paths the main session cannot write. It goes with M4.

## 3. Systems pass

Stocks:
- S1. Installed sites, each fixed at the kit version of its setup day. It only grows.
- S2. Required-input rows and route-bound gates on shared routes. It only grows (18 gates on three routes, all blocking).
- S3. Walks parked mid-blueprint. It grows with every dead end and drains only by full re-entry.
- S4. Framework-shaped state in consumer files with no owner on update (kit copies, shared packs, `_redirects`).

Flows and loops:
- R1 (reinforcing). An incident adds a gate or required input to a shared route. Every phase that reuses the route inherits it. More old or hand-built sites fail. The operator verifies and ships outside the framework. The walk parks, the consumer record is never written, and the next run starts from older state.
- R2 (reinforcing). The guard refuses a declared write. The operator authorizes a shell write around it. The guard then no longer describes what is on disk, which weakens every check that trusts it.
- B1 (missing). Nothing feeds "this site cannot have this evidence" back into gate applicability. Lock 5a adds this loop.
- B2 (broken). Residue acceptance is the designed release valve. It clears the block and stops before the tuple, so it does not drain S3.
- B3 (partial). `framework:update` balances framework-owned paths only. S4 is outside it by design, and lock 5c keeps it there.

Answers to the three named questions:
- What decides the state a phase may assume: the subroutine's `required` list checked at dispatch, plus `verification-gates.json` `routes`. Neither knows the site's history. The route is the unit of assumption.
- Who owns consumer project files across update: nobody. `planUpdate` refuses them, and `setup.md:78` runs once.
- How a walk recovers when a phase cannot close: it does not, unless the phase is a checkpoint (SKIP), parallel, or `repairs_with`.

What to remove or simplify:
- C1. Delete `phase_reset` (readers, Step 0a, the dangling sentence). It is state with no writer.
- C2. Move the four gate-bound inputs from `build-verify.md` to `post-build-gate.md`, where the gates that read them run. Inputs then follow the check that needs them.
- C3. Stop reusing `build-verify` for the redirect rebuild.
- C4. Delete the whole-file ownership assumption in both the emitter and the verifier.
- C5. Candidate: delete the `consumers:` append in `consumption-finalize`. I found no code that reads `consumers` from `promotion.yaml` (`shared-promotion.ts:327,433` only seed and carry it). Low confidence, needs a charting probe.

## 4. Forks, next first

Evidence dates are all 2026-11-18. Tier is `practitioner` (head code) unless marked.

### F1. Which moves does the walk get, and who performs them?

- Pick O1: two moves through `withProgression`. (a) `record-residue-acceptance.ts` calls the existing checked advance when every problem of the current phase's latest attempt is accepted-current (`attemptEvidenceClear`, `residue-triage.ts:674`). (b) A new `rewind-phase.ts --to <earlier phase>` sets the index back with a fresh `phase_entered_at` and keeps `selected_extension_ids`. Delete `phase_reset`. Reason: `residue-triage.md:35` already promises (a), and return dispatches are already admitted. Cost: one new script, one call site, doc edits in three orchestrator files.
- Rejected O2, re-dispatch to get DONE: about 100K tokens per case and can repeat outward work (#680).
- Rejected O3, a general `set-phase` command: it also allows forward jumps, which the skip record already governs (`validate-phase-sequence.ts:643`).
- Rejected O4, write the missing `phase_reset` protocol: more state for what one index write does.
- Evidence: `posttool-core.ts:396-450`, `advance-phase.ts:3-5`, `validate-phase-sequence.ts:352,610-614`, seeds #678 #680 (`operator` tier for the observed runs).
- Pitfalls: P1, acceptance advancing past a hard break. Removed by a done-criterion that a hard-break problem never advances (`residue-triage.ts:683-689` already separates them). P2, rewind leaving later-phase records that satisfy future checks. Removed by a done-criterion that rewind deletes dispatch records of phases after the target, as `enter-blueprint.ts` does for a blueprint. P3, the #677 note "skipped required checks re-run against the accepted revision before close". Removed by a charting probe of what that re-run does when the check can never pass.
- Missing question: does rewind re-open checkpoints of phases it passes? I would say yes, since the upstream output changed.

### F2. What does a redirect-only rebuild have to prove?

- Pick O1: a new `dev-build-astro` route `rebuild: [phases/build-verify]` with no gates bound, used by `redirect-rebuild`. Apply C2. The continuity verifier already checks the built tree and reads `dist_root` from its own handoff (`extension.yaml:69`), so it needs no build record. Cost: one route line, four rows moved, extension inputs trimmed.
- Rejected O2, make the four inputs optional on `build-verify`: the gates then fail unbound for full builds that forgot them.
- Rejected O3, per-gate skips on hand-built sites: 18 skips to state what one route says.
- Rejected O4, let the verifier run the build: the verifier is documented as independent of generation.
- Evidence: `build-verify.md:9-31`, `verification-gates.json` routes, `extension.yaml:50-60`, seed #676.
- Pitfalls: P1, the new route collects gates later (R1 again). Removed by a done-criterion that the route test reads `verification-gates.json` and asserts no gate lists `rebuild`. P2, the rebuild ships a regression the gates would have caught. Named as accepted: `apply-approved-fixes` already changes the site through `apply-change` with no gates.
- Missing question: does `page-assembly-finalize` still need `build-verify` as a separate standalone route once `rebuild` exists?

### F3. What happens on a full gated build of a site set up before the build record?

- Pick O1: `build-verify` gains an idempotent step that installs `build-origin.cjs` and its config binding when absent (the `kit/README.md:556-563` steps). The skill owns `website/`, so this is not an update-time migration. The two gates that need `.page-bindings.json` record a skip when the site has no bindings file. `GATE_DIST_ROOT_FOREIGN_BUILD` names the recovery. Cost: one subroutine step, a skip record in two gate scripts, one refusal string.
- Rejected O2, recovery text only: leaves a manual config edit on every old site.
- Rejected O3, bind `dist_root` from the handoff: removes the proof that this dispatch built the tree.
- Rejected 5c by lock.
- Evidence: `verification-gates.ts:297-329`, `setup.md:78`, `kit/README.md:556-563`, seed #677.
- Pitfalls: P1, editing a hand-changed `astro.config.mjs`. Removed by an owned marked block per lock 5a and a refusal when the integrations array cannot be located. P2, a skip hiding a real page-map loss on new sites. Removed by skipping only when the bindings file is absent and no writer is installed.
- Missing question: after F2, which blueprint still runs a gated build on a pre-September site? If none, O2 is enough and this leaf shrinks to a refusal string.

### F4. How does the redirect file share one path with the client's rules?

- Pick O1: the emitter owns a marked region and keeps every other line. The verifier applies its map checks (`:226,253-256`) to the region only and fails a foreign rule whose source equals a region source. Cost: emitter, verifier, verifier fixtures, two subroutine texts.
- Rejected O2, import all existing rules into the map: splat rules are not sources the map can hold (path-only, slash-expanded).
- Rejected O3, emit to a sidecar and merge at build: a second writer.
- Evidence: `emit-map.ts:60-67`, `verify-redirect-continuity.ts:210-256`, seed #675. Cloudflare rule precedence is `model-knowledge` only.
- Pitfalls: P1, a foreign splat above the region shadows a region rule. Removed by a charting probe of Cloudflare's documented precedence, then a done-criterion on region placement. P2, the 2,000-rule budget counted per region. Removed by counting the whole file.
- Missing question: should the phase tell the operator to pass the existing rule sources as a `--url-list`, so they are classified? The inventory supports it since `04f69df1e5`.

### F5. Who may write a declared output from the main session?

- Pick O1: the guard honors a live window for a main caller when the window's dispatch is never forked (`isNeverForked`, `hook-state-tracking.ts:1418`). Manual-phase files move to a lane the main session already owns, and the blueprint text is corrected. Cost: one condition, blueprint text.
- Rejected O2, add `context: fork` to both skills: `propose-map.md:45` has the agent draft decisions with the operator at a checkpoint.
- Rejected O3, outputs on manual phases that open windows: new machinery for two files.
- Evidence: `validate-orchestrator-work.ts:360-398`, both `SKILL.md` frontmatters, seed #661.
- Pitfalls: P1, the main session writing into a forked worker's window. Removed by the done-criterion's broken case: fork window plus main caller stays blocked. P2, `execution_plan_path` consumers expecting `deliverables/`. Removed by a probe of every reader of that path.
- Missing question: C5. If nothing reads `consumers:`, delete the append instead of finding it a writer.

### F6. What does promotion do with a shared root that has no record?

- Pick O1: when `promotion.yaml` is absent, write the record with `original_path` set to the handoff's local root, then continue on the existing re-run path. An unparsable or foreign record keeps refusing and names the file to fix. The value is derivable from the project, as 5a requires. Cost: split one branch, add one write.
- Rejected O2, move the legacy pack to a dated sibling: it adds an unowned folder under a protected path.
- Rejected O3, recovery text only: the agent cannot move that folder (#684).
- Evidence: `shared-promotion.ts:223-238,396-415,433-452`, seed #684.
- Pitfalls: P1, two workspaces mapping to one shared root. Removed by a probe of `deriveSharedDeliverableRoots` for whether the workspace is dropped. If it is, adoption needs the legacy files to sit under the same `rel`.
- Missing question: none.

## 5. Leaf split

| Leaf | Mechanism | Proof seeds | Owned files | Deletes | Blocked by |
|---|---|---|---|---|---|
| `walk-moves` | M1 | #678, #680 | `record-residue-acceptance.ts`, new `rewind-phase.ts`, `validate-phase-sequence.ts`, `invoke-contract.md`, `interaction-checkpoints.md`, `residue-triage.md` | `phase_reset` readers, Step 0a, the dangling sentence | none |
| `rebuild-route` | M2 | #676, #677 (this blueprint) | `dev-build-astro/SKILL.md` routes, `build-verify.md`, `post-build-gate.md`, `redirect-continuity/extension.yaml` | four required rows in `build-verify.md`, four unused extension inputs | none |
| `build-record-recovery` | M3 | #677 | `build-verify.md` step, `verification-gates.ts` refusal text, the two page-map gate scripts | nothing | none (F3 may shrink it) |
| `redirects-owned-region` | M3 | #675 | `emit-map.ts`, `emit-map.md`, `verify-redirect-continuity.ts`, its fixtures, `redirect-continuity.md` | whole-file checks at `:226,253-256` as written | none |
| `legacy-shared-pack` | M3 | #684 | `shared-promotion.ts`, `posttool-core.ts:264-274` message | nothing | none |
| `inline-write-window` | M4 | #661 | `validate-orchestrator-work.ts`, `technical-seo-fix.md` | possibly the `consumers:` append (C5) | none |

`rebuild-route` and `build-record-recovery` both edit `build-verify.md`. That is file overlap, not a dependency.

Overlap with open leaves (briefs only): none owns these files. Two are adjacent. `page-map-data-pairing` reads `.page-map.json` and `schema-route-identity` reads `dist/.build-origin.json` with recorded skips. `build-record-recovery` must keep both files' shapes. `pre-page-evidence` already uses counted skip lines in `verify-astro-architecture.js`, which is the precedent for F3. Later charts: no seed taken. `single-source-contracts` holds #653 (runbook CLI docs), which touches the same orchestrator docs as `walk-moves` in different sections.

## 6. Outside operations and things done-criteria rest on

Outside operations: none. No leaf needs a live build of a client site, a deploy or a paid call.

Pre-existing things to probe (I confirmed each exists, not that it passes today):
- `.claude/hooks/tests/validate-orchestrator-work.test.ts`, `shared-promotion.test.ts`, `validate-phase-sequence.test.ts`, `verification-gates.test.ts`, `residue-triage.test.ts`
- `.claude/workflow/scripts/check-residue-acceptance.test.ts`
- `bun run test:redirect-continuity:fixtures` (`verify-redirect-continuity-fixtures.ts`)
- `bun run test:page-map`, `bun run test:factory-update`
- `bun run hooks:typecheck`, `bun run hooks:verify`
- `handoff-resolver.ts draft dev-build-astro ... --scope build-verify` (the #676 reproduction command)
- An Astro fixture project that builds without the build-origin integration. I did not find one. `build-record-recovery` needs it, or its proof stays at the unit level in `verification-gates.test.ts`.

Open probes for the door: Cloudflare `_redirects` precedence (F4 P1), readers of `consumers:` (C5), `recheck-completion.ts` after acceptance (#680), workspace handling in `deriveSharedDeliverableRoots` (F6 P1).
