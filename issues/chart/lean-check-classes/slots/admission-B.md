# Admission notes, slot B

2026-12-04. "Local" means the five ledgers I can read: framework, two client repos, website, Stopsol.

## 1. `validate-handoff-schema.ts`

**Facts.**

- F1 · One ledger code covers many sources. `enforcement/rules/handoff-schema.ts` joins every validator error under `handoff-schema-invalid`. The validator's last step also builds the dispatch context and adds its failures, so `cross-owner-write`, `batch-missing-work-items` and "effective phases unavailable" come from `_shared/scripts/context-build.ts` and `infrastructure/handoff-route.ts`, not from the 26 ids.
- F2 · Local stops: 27 rows of `handoff-schema-invalid`, 3 of `handoff-invalid` (`jq` on the five ledgers). Labels come from `mixed-read.md`: 21 right, 8 wrong of 29.
- F3 · The 8 wrong, by cause: removed fields 3, a verified-inputs list 2, a missing ownership kind with an opaque message 1, `..` in generated paths 1, phase state 1.
- F4 · The verified-inputs refusal is already gone. `grep -rn verified_inputs .claude/hooks` finds only a type and one fixture builder.
- F5 · Five shipped skills still tell the worker to read `handoff.outputs.deliverable_path`, a field the validator refuses (`grep -rn deliverable_path .claude/skills/*/SKILL.md`).
- F6 · No removed-field stop after 2026-11-19 in the local ledgers.

**Per-id table.** Stops are local rows that carry the message. A row can carry several. "0" means no local row.

| Branch (id or message) | Class | Stops | Wrong | If cut, what catches |
|---|---|---|---|---|
| Input and output path security: `..`, sensitive names, repo-relative (`infrastructure/path-security.ts`) | protection, target and secrets | 2 | 1 | not cut |
| `handoff-business-path-invalid`, `-undeclared` | protection, client originals | 0 | 0 | not cut |
| `handoff-amend-decision-invalid` (operator words and date) | protection, approval | 0 | 0 | not cut |
| `handoff-edit-evidence-invalid` (deploy list, 6 branches) | protection, public effect | 0 | 0 | not cut |
| `INV_*` operator invariant refs | protection, approval | 0 | 0 | not cut |
| PCC-DLPR-003 inputs (approval log, selected angle) | protection, approval | 0 | 0 | not cut |
| `outputs.scratch_dir`, `business_data_path`, output path policy | protection, target | 0 | 0 | not cut |
| `cross-owner-write` (context build) | protection, target | 1 | 1 | not cut, message fix |
| Envelope: `$schema`, `id`, `skill`, `mode`, `inputs`, `outputs` | objective input | 0 | 0 | kept |
| Skill mismatch | objective input | 0 | 0 | kept |
| Missing required input, manifest types, enum, bounds, `one_of` | objective input | 5 | 0 | kept |
| Placeholder values (`tbd`, `todo`, six fixed patterns) | objective input | 0 | 0 | kept |
| Missing `outputs.deliverable_dir` | objective input | 1 | 0 | kept |
| Blueprint mode requires blueprint, phase, objective | objective input | 1 | 0 | kept |
| `handoff-route-invalid`, `phase-route-required`, `phase-route-unknown`, `direct-route-required`, `offer-route-required` | objective input | 3 | 0 | kept |
| `phase-not-in-blueprint`, `skill-not-allowed-in-phase`, `phase-scope-mismatch` | objective input, reads the phase resolver | 6 | 0 | kept |
| `subroutine-output-placeholder-unresolved`, `subroutine-output-invalid`, `subroutine-outputs-written-unparseable`, `output-parity-mismatch` | objective input | 3 | 0 | kept |
| `unknown-batch-worker`, `worker-pin-matches-no-group`, `parallel_max`, `work.items` needs a directory, `batch-missing-work-items` | objective input | 1 | 0 | kept |
| Business bindings unresolved in unit spec | objective input | 0 | 0 | kept |
| Dispatch-time fit (`checkFit`, page budget) | objective input | 0 | 0 | kept |
| `handoff-invalid` (invalid selection), `handoff-blueprint-mismatch` | walk | 0 | 0 | lean-walk-control |
| `skipped-phases-invalid`, `skipped-phase-unknown`, `skipped-phase-not-prior` | walk | 0 | 0 | lean-walk-control |
| "effective phases unavailable", `handoff mode … is not "blueprint"` (context build) | walk | 2 | 1 | lean-walk-control |
| Missing `outputs.log_path` ("required for log enforcement") | walk, with log-form (map X1) | 0 | 0 | lean-walk-control |
| `handoff-libraries-removed`, `handoff-ownership-removed`, `handoff-deliverable-path-removed` | form | 2 | 2 | skill contract libraries, route `outputs_written` plus `cross-owner-write`, missing `deliverable_dir` |
| `handoff-subroutines-removed`, `inputs-subroutines-removed` | objective input | 3 | 3 | see O1 |
| `delta.generated_at` ISO form, `delta.selection_reason`, `user_confirmation.confirmed_at` | form, nominated | 0 | 0 | no reader in `.claude/hooks` or `_shared/scripts` (grep) |
| Other delta fields (`enabled`, `reason`, `base_handoff_id`, `items_in_scope`) | objective input | 0 | 0 | kept |

**What it protects.** The 21 right stops are missing inputs, a skill sent to another skill's phase, an unknown phase, and a write window that could not resolve. N3 rows: the eight protection lines above.

**Options for the removed-field ids.**

- O1 · Cut the three inert ids and keep the two subroutine ids. A carried `libraries`, `ownership` or `deliverable_path` changes nothing when ignored. A carried subroutine list is an instruction the framework will not follow: the route decides. Ignoring it can run the whole default route when the orchestrator asked for one targeted subroutine.
- O2 · Cut all five (C). Zero removed-field stops. Catcher for a subroutine list that disagrees with the route: none.
- O3 · Collapse into one "unknown field" refusal (my map position). I withdraw it. It refuses every unknown key, which is a new refusal, and the chart's leaves only widen what is accepted (map After rebuttals, B D14).

**Recommendation: O1,** plus the producer fix: delete the stale `deliverable_path` line from the five skills (F5). Reason: classes 2a cuts a branch when writing changes and the result does not, which holds for three ids and not for the subroutine pair. Cost: three subroutine stops in seven weeks continue, each one field deletion.

**Other cuts and moves.**

- M1 · The three nominated form members go to the classes 2a handoff table. No question.
- M2 · Walk rows move with their part. This chart changes none of them.
- M3 · The phase and route ids stay here, unchanged. They compare the handoff with the blueprint through `context.resolveEffectivePhases()`. They hold 9 of the right stops. lean-walk-control gets them listed as readers of its phase resolver.
- M4 · `..`: the check refuses the text segment (`path-security.ts`). The one wrong stop was several hundred generated paths that resolved inside the repo. Resolving first and requiring the result inside the repo would widen acceptance and keep the protection. Nothing changes before N3.

**Pitfalls.**

- R1 · One ledger code hides which branch fired (F1). Every count here needed message parsing. Done-criterion: the scoreboard reads the first id from the ledger detail, so later cuts are measured.
- R2 · `validate-handoff-fixtures.ts` treats this validator as canonical for every `fixtures/handoffs/*.json`, and files named `invalid-*` must fail. A cut can turn an invalid fixture valid and fail verify. Today 5 fixtures exist, 4 invalid, none of them carrying a removed field (`ls` and `grep`). Done-criterion: the leaf runs that one test file.
- R4 · Checks that read the active workspace, for the parallel-workspace list: `handoff-blueprint-mismatch`, `INV_*`, output parity (`specPathFamily(…, activeWorkspace())`), path security (`workspaceAtResolutionRoot`).

**Proof.** Spawn the Skill pretool entry (`pretool/pretool-skill.ts`) with a fixture handoff. Refused before and after: the handoff without a required input, and one with `subroutines`. Allowed neighbour: the same valid handoff plus `outputs.ownership`, exit 2 before, exit 0 after. Unit run is enough.

**Operator choice?** One by name: O1 against O2 for the subroutine pair. The rest is a taken answer (2a for form, split 2a for walk, N3 for protection) or a leaf detail.

## 2. `context-embed`

**Protects today.** Nothing. It cannot fire.

- F7 · The rule runs only for "unit execution": a route entry that starts with `units/`, or a task prompt that contains `units/` (`enforcement/rules/context-embed.ts`).
- F8 · `enforcement/normalize.ts` sets `taskPrompt: null`.
- F9 · Only `write-content` declares `embed_as` (`grep -rl embed_as .claude/skills`: 19 files, all under that skill). Its routes are `default`, `prep`, `finalize`, `apply-change`, with entries under `prep/`, `finalize/` and `targeted/` (SKILL.md frontmatter). No route entry starts with `units/`.
- F10 · Unit writing runs through `write-batch`, which declares no `embed_as` and no routes. It reads voice from the unit's `source_paths` (`write-batch/SKILL.md`).
- F11 · 0 stops in every ledger and in the census.
- N3: no row.

**Options.** O1 delete the rule, its test (`tests/context-embed.test.ts`, 5 cases), its engine entry and the `embed_as` lines. O2 keep. O3 repair it to reach `write-batch`.

**Recommendation: O1.** D's reason to keep, that `write-content` declares `embed_as`, is true, and the rule still never reaches it (F7 to F9). What still catches a unit written without voice: the unit carries its voice sources by path (F10), and `validateBusinessBindings` refuses a unit spec with unresolved business bindings. O3 is a new check that no record asks for.

**Pitfalls.** R5 · `rule-pipeline-order.test.ts` and `engine.ts` list the rule id. Done-criterion: both updated in the same leaf. R6 · A comment in `skill-registry.ts` names the rule. It goes too.

**Proof.** Before: a `write-content` handoff with a voice path and a unit spec without `inputs.voice` passes the Skill entry today. After: the same input passes. Unit run is enough.

**Operator choice?** No. Signposts 5a (part deleted) and 8a (no live caller, a guard goes with its part).

## 3. `undeclared-agent`

**Protects today.** A fork skill that does not declare the Agent tool cannot start helper agents. 8 local stops, 8 right (`mixed-read.md`). They are two incidents: `write-review-copy` twice, `dev-build-astro` six sibling calls in one minute (ledgers of Yale and website). Both forks then did the work themselves.

- F12 · The decision is a fixed fact: the skill's declared tool list contains the tool or not (`pretool/pretool-agent.ts`, `getSkillDeclaredTools`).
- F13 · To learn which skill is calling, it reads dispatch records (`runningDispatches(sessionId, agentId)`). With no running dispatch it allows. With several it refuses as `ambiguous-running-skill`. A failed lookup refuses as `agent-lookup-failed`.
- F14 · The Agent hook has `onFailure: block` (`settings.json`).

**Options.** O1 keep unchanged as an objective fact, not an N3 row. O2 keep and list it under N3. O3 cut.

**Recommendation: O1.** It fits 4a exactly: declared or not. It is not one of the six N3 kinds. It stops cost and unplanned fan-out. O3 has no catcher: a helper started by an undeclared fork runs outside the skill's planned work.

**Pitfalls.** R7 · By the boundary test the lookup reads dispatch records, so lean-walk-control owns F13's lookup, `ambiguous-running-skill` and `agent-lookup-failed`. Done-criterion: this chart records the three as readers of dispatch records and changes none.

**Proof.** No change, so no before and after. For the N3 record: a fork payload from a skill without Agent refuses, and one from a skill that declares it passes. Unit run.

**Operator choice?** Only the N3 listing, as one yes or no inside the N3 confirmation. Keeping it is decided by 4a.

## 4. The three conformance scans

**What they protect.** They run in verify, not at runtime. Each checks a fixed fact about shipped files:

- F15 · `validate-handoff-fixtures.ts` (110 lines): every shipped handoff fixture passes the live validator, and every `invalid-*` one fails.
- F16 · `validate-producer-consumer-bindings.ts` (622 lines): every consumer input in a blueprint has a producer, in an earlier phase (`PRODUCER_PHASE_MISSING`, `PRODUCER_PHASE_AFTER`, `CONSUMER_INPUT_UNDECLARED`, `CONSUMER_ROUTE_UNKNOWN`).
- F17 · `validate-write-lane-reachability.ts` (404 lines): every declared output path is accepted by the live write checks. It calls `decideSpecPath` and `decideSkillOutputPath`.
- F18 · Their only importers are their test files, where cases named "live" scan the repo (2, 5 and 7 such cases).
- F19 · No recorded catch found. Search: `issues/merge-attempts.jsonl` holds 0 rows naming any of the three.
- N3: no row.

**Options.** O1 keep all three and hand the test-case audit to lean-tests. O2 cut the two large ones. O3 keep the scans and delete their synthetic cases here.

**Recommendation: O1.** F16 finds at authoring time what admission finds at run time as "Missing required input", the largest right-stop group in the table. F17 finds a declared output that the write hook would refuse, which is the wrong-stop class this chart removes. Both are objective, so they stay under 4a. Cost: 2,661 lines stay. Owner: `hook-guard-test-audit` lists only `validate-handoff-fixtures.test.ts` (`issues/open/lean-tests/test-cuts/hook-guard-test-audit/design.md`). The other two test files have no named lean-tests owner. That gap is for the classes 4a handoff list.

**Pitfalls.** R9 · F17 calls the validators this chart edits. After the spec-path lane cut it accepts more, which is correct. Done-criterion: each leaf that edits `validate-spec-path.ts` or the handoff validator runs these three test files, three small runs. R10 · A scan that lives only in a test file can be deleted as "just a test". Done-criterion: the handoff list marks the "live" cases as kept by name.

**Operator choice?** No. 4a keeps objective checks, and classes 4a covers the lean-tests handoff. One item for the door: name an owner for the two unowned test files.

## 5. Research

Nothing first-hand in the window that is stronger than map-merged. Two standard web searches, 2026-12-04: "agent tool input schema strict validation unknown fields reject vs ignore false rejections LLM tool calls 2026", "multi-agent handoff contract validation orchestrator subagent missing inputs precondition check October November 2026". Results were vendor guidance and secondary posts. Two pointers, not opened by me: a REALM 2026 workshop paper dated October 2026 on checking inter-agent messages against a contract kept outside the agent (aclanthology.org/2026.realm-1.89), and a 2026-07-02 post for rejecting unknown fields (tianpan.co), outside the window. No source measured how often rejecting unknown fields stops correct work.
