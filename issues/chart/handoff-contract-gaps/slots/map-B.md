# Slot B — handoff-contract-gaps

Independent territory map, 2026-09-13. Baseline: local main and HEAD `9b287a55882a4eaae9893753f47e65227f6820bb`. Inspected `.claude` sources match main. Read this chart's CHART.md and INTAKE.md, relevant live code/contracts, and closed skill-lane-rebuild briefs/designs. No issues/open contents or slot A files were read. No repository edits were made.

## Existing decisions that constrain this chart

- **D1 — Routes are skill-owned named lists.** The closed epic chose this explicitly at `issues/closed/skill-lane-rebuild/lane-flip/handoff-contract-slim/design.md:7`. Restoring handoff.subroutines is not an available repair. Current main also permits `handoff.route` overrides: `.claude/hooks/validation/validate-handoff-schema.ts:1315` and `.claude/hooks/infrastructure/subroutine-registry.ts:136`. Therefore “routes come from blueprint phases” is incomplete for current main. Resolution is override, phase route, then default.
- **D2 — The Skill dispatch hook owns declared-directory creation.** This is settled at the same closed design's line 10. Do not reopen producer versus hook ownership as though nothing shipped.
- **D3 — Route trace and an analytics column were explicitly selected.** The closed design's line 13 requires a Route line and `subroutines_read`. These are narrower than proving objective completion or automatically recording every run's cost.

## Per-report verdicts

### HCG1 — handoff-subroutines-key-placement

**Verdict: live contract residue. The original top-level-versus-inputs mirror failure is moot.**

Commit `d56c5037f5` removed the top-level field and mirror contract. `.claude/hooks/validation/validate-handoff-schema.ts:1228` now rejects `handoff.subroutines` with `handoff-subroutines-removed`. However `.claude/skills/test-audit-technical-seo/SKILL.md:65` still declares `inputs.optional.subroutines` as an ordered target list. The same misleading input exists in `arch-create-wireframe/SKILL.md:115` and `test-verify/SKILL.md:29`. Wireframe instructions at lines 203 and 205 still branch on the removed top-level field.

Pure validation confirmed the current mismatch: a complete envelope carrying top-level subroutines is rejected, while a Direct test-verify handoff carrying `inputs.subroutines: ['verify/css-output-coverage']` plus `route: writing` is valid. The nested list does not select the route. The route resolver only reads the override, phase and skill route map at `.claude/hooks/infrastructure/subroutine-registry.ts:131`.

Do not implement the legacy recommendation to move the list to top level. The bounded current repair is removing obsolete dispatch-field declarations/instructions and making attempted use of the nested dispatch key unambiguous. Whether to reject that obsolete nested key explicitly is Q1. The whole report is not “fixed” while its named skill still advertises an ineffective input.

### HCG2 — wireframe-context-lane-mismatch

**Verdict: live, reproduced on current main.**

`.claude/skills/arch-create-wireframe/SKILL.md:134` places unit specs under `context/architecture/[project]/unit-specs/`, but lines 135–136 place manifest and batch assignments one level above that directory. The accepted workspace patterns at `.claude/hooks/validation/validate-spec-path.ts:191` and line 195 admit unit YAML and batch assignments inside unit-specs. Unmatched structured context paths block through lines 556–559 and 616–621.

Read-only calls to `decideSpecPath(path, 'website')` produced:

| Path suffix beneath `.spec/workspaces/website/context/architecture/project/` | Result |
|---|---|
| `manifest.yaml` | blocked: malformed structured context path |
| `_batch-assignments.yaml` | blocked: malformed structured context path |
| `ia-sections.yaml` | blocked: malformed structured context path |
| `unit-specs/manifest.yaml` | allowed |
| `unit-specs/_batch-assignments.yaml` | allowed |

The permissive unmatched-path branch at validator line 625 does not exempt structured context paths. This is not cured by the Skill lane or output-directory creation. The prep subroutine also carries an older batch destination in prose at `.claude/skills/arch-create-wireframe/subroutines/prep/compute-template-batches.md:23`; editing only frontmatter would leave contradictory instructions.

The operator must choose the canonical metadata location before a migration is specified. Moving a file into a matching lane proves path admission, not correct schema selection or compatibility with every reader.

### HCG3 — objective-subroutine-divergence

**Verdict: live under route-based dispatch. Removing the old field did not remove the conflict between requested work and the mandatory execution list.**

`.claude/workflow/skill-shape-contract.md:88` chooses dispatch from the resolved route. Line 90 requires exact ordered execution with no substitution, while line 118 reserves objective-driven local planning for empty routes. `.claude/hooks/validation/validate-handoff-schema.ts:1295` checks only whether objective is nonempty where required. Lines 1315–1324 check route identity/output parity, not whether the route covers the objective.

A pure `validateHandoffSchema` call accepted a test-verify `writing` route handoff whose objective also required inspecting all response headers. That route contains only content-writing coverage and proper-noun consistency (`.claude/skills/test-verify/SKILL.md:56`). This demonstrates admission without semantic reconciliation, not a newly observed worker falsely claiming completion.

The rebuild did add execution trace: commit `4910a88ad` introduced the Route-line contract, enforced by `.claude/hooks/validation/validate-log-route.ts:98` onward. Verification also requires `coverage_basis` (`.claude/workflow/orchestrator/verification.md:41`), but its dimensions are census/sample, searched surface, and representations. Neither expresses which objective obligations were not attempted. Naming a route or searched surface is not objective coverage.

Current skill-local instructions still complicate the contract: `.claude/skills/test-verify/SKILL.md:120` permits objective-based local planning whenever the removed field is omitted, even though canonical route rules require exact execution. The report needs a current objective/route authority and reporting decision, not a replacement field containing another subroutine list.

### HCG4 — unwired-evidence-input

**Verdict: live in part. The report's blanket claim that subroutine inputs are not resolved is outdated.**

Structured routed inputs are already read and validated: `.claude/hooks/validation/validate-handoff-schema.ts:1169` builds effective manifests from selected subroutine frontmatter, and lines 1581–1586 validate them. This mechanism predates the rebuild (`5fcf71f05d` introduced the manifest merge); `d56c5037f5` changed its selection input to resolved route entries. Do not add a second route-input resolution system.

A concrete surviving evidence gap is `test-verify/verify/proper-noun-consistency`. Its procedure names `proper_noun_evidence_path` at `.claude/skills/test-verify/subroutines/verify/proper-noun-consistency.md:6`, and its catalog names the dependency at `.claude/skills/test-verify/SKILL.md:190`. The subroutine has no YAML input manifest. `.claude/hooks/infrastructure/subroutine-registry.ts:150` returns null without frontmatter, and the effective-input resolver falls back to the skill manifest at validator line 1179. That manifest requires only phase_handoff_path (`test-verify/SKILL.md:22`). A pure effective-manifest call omitted proper_noun_evidence_path, and a writing-route handoff with no evidence path passed structural validation.

No `proper_noun_evidence_path` entry was found in `.claude/workflow/skill-dependencies.yaml`. Its generator collects produced keys at `.claude/workflow/scripts/generate-skill-deps.ts:64`, rather than proving that every consumed requirement has an authority. This establishes a missing registered mapping, not that no legitimate human-supplied evidence can exist. The imported report does not identify its original evidence key or project artifact, so this current example should not be presented as confirmation of that exact historical incident.

The claimed absence of all honest missing-evidence behavior is also too broad. `test-content-quality` already halts for missing qualifying evidence at `.claude/skills/test-content-quality/scripts/content-quality-core.ts:110`. In test-verify, the final verdict instruction still says PASS or FAIL (`SKILL.md:150`), and coverage_basis does not encode substitute authority. There is no demonstrated current worker substitution in this audit. The surviving work is declaring evidence requirements where validation can see them, deciding permitted evidence sources and their verdict effect, and checking satisfiability without treating user-supplied inputs as declaration errors.

A second concrete gap intersects HCG5: required paths under outputs.deliverable_dir are exempted from existence checks even if no route producer supplies them. See its paired reproduction below. This should have one owner across HCG4/HCG5.

### HCG5 — general-phase-output-directory-ownership

**Verdict: live only for the strict-input boundary residual. The first-writer directory owner and creation mechanism are fixed by `d56c5037f5`, with containment repair `89113b053b`.**

The settled owner is the pretool Skill adapter. `.claude/hooks/pretool/pretool-skill.ts:81` creates outputs.deliverable_dir and the log parent; line 96 performs mkdir before enforcement at line 108. This removes the original need to fabricate the declared destination before dispatch. The existing sandboxed test at `.claude/hooks/tests/validate-handoff-schema.test.ts:4561` exercises this. I ran that test alone: **1 passed, 0 failed**, confirming both directory creations. It checks directory existence, not a completed worker run.

However the report explicitly requires strict existence validation for required evidence inputs, and the implementation does more than creating a directory. `.claude/hooks/validation/validate-handoff-schema.ts:868` treats every required path beneath deliverable_dir as a forward output path, without requiring a producer. `validateForwardPathInput` at line 776 checks path security and applicable path class, but not existence. The current handoff contract at `.claude/workflow/orchestrator/handoff-schema.md:178` instead promises an exact earlier producer exception for absent ordinary input files.

Paired pure validation used the same nonexistent required `phase_handoff_path`, `.temp/chart-hcg-b-never-created/evidence.json`, on a test-verify writing route. With outputs.deliverable_dir set to a different directory, validation failed for the missing input. Setting deliverable_dir to `.temp/chart-hcg-b-never-created/` made the handoff valid. No file or directory was created for this measurement. Creating the parent directory in the real pretool hook cannot supply the missing evidence.json file.

Thus do not create a new output-directory owner or revert the accepted mkdir behavior. Decide the boundary between a destination directory the hook creates and an evidence file that must already exist or have an exact earlier producer. The broad shipped-phase test still fabricates inputs at `.claude/hooks/tests/validate-handoff-schema.test.ts:5069`; its green result alone cannot prove that boundary.

### HCG6 — no-run-analytics-in-framework

**Verdict: live for automatic, portable per-run cost records. A manual collector and trace columns shipped in `4910a88ad`.**

`.claude/workflow/scripts/collect-analytics.sh:18` writes agent-runs.tsv with turns, tool calls, token/cache counts, max context, time, output counts, subroutines_read and handoff. This is a real framework artifact, so “the framework records nothing” is no longer accurate. The closed leaf deliberately delivered an analytics successor and the extra columns (`issues/closed/skill-lane-rebuild/batch-model/run-trace-and-advance/brief.md:11`).

The remaining limitations are directly visible:

- At collector lines 13–14 and 22, input still comes from Claude scratch/transcript paths and ~/.claude/projects JSONL. It is a transcript parser, not a run-lifecycle cost record supplied by the framework.
- Line 11 defaults output to the script's directory. Line 16 retains a consumer-specific dr-maintenance writing path for its page summary. Lines 18–20 overwrite output files on invocation.
- Line 49 aggregates transcript usage by message id, and lines 64–68 select the newest orchestrator transcript. Run identity, session selection, retention, coverage of script-lane work, and completion triggering are not established by that manual batch script.
- No invocation of collect-analytics was found in package.json, settings hooks, hook code, orchestrator procedures, or other workflow scripts. Its existence therefore does not establish that every dispatched run leaves a record.

I did not run the collector because it writes outputs and reads session transcripts, neither necessary to establish this gap. I did not inspect issues/token-ledger.yaml or assume issue-lifecycle accounting equals skill-run accounting. External Claude telemetry availability was not verified and must not be used to promise a collector design without further grounding.

## Material forks

- **Q1 — Obsolete dispatch input (HCG1):** Remove misleading skill declarations and instructions, then either reject inputs.subroutines explicitly or leave it as an ignored compatibility field. Recommend rejection with the current route contract named, because silent acceptance can dispatch different work from the supplied list. D1 rules out moving it to top level. Limit any sweep to this specific removed dispatch contract.
- **Q2 — Wireframe metadata location (HCG2):** Put manifest, batch assignments and IA metadata inside the existing unit-specs lane, or recognize project-level context metadata explicitly. The first needs producer/consumer path and schema checks. The second needs a precise metadata contract rather than broad acceptance of arbitrary context paths. Choose one location and account for existing consumer artifacts before specifying changes.
- **Q3 — Objective versus route (HCG3):** Keep exact routes and require an explicit report of objective obligations not covered, or define objective as a scoping note that may not introduce obligations outside the chosen route. Recommend coverage reporting with an incomplete outcome when obligations remain. Semantic comparison belongs to the worker/reviewer, not a word-count or numbered-list heuristic in the validator. Do not reopen mandatory route execution by accident.
- **Q4 — Required evidence and substitute authority (HCG4):** Which inputs must come from registered producers, which may be operator-provided, and when is alternate evidence legitimate? Choose halt versus an explicitly qualified incomplete verification when authority is missing or substituted. The report permits legitimate disclosed substitutes. Do not make a new degraded enum mandatory unless its downstream log/state behavior is also chosen. Structured subroutine inputs already have a validation path.
- **Q5 — Destination versus evidence (HCG5, shared with HCG4):** Keep D2's hook-created output directories, but narrow the forward-path exception to the declared destination itself and/or exact earlier producer outputs, or explicitly accept the broader directory-based exception. Recommend the narrow contract. An absent source file inside an authorized output directory is still absent. This decision is about the exemption, not about inventing another directory owner.
- **Q6 — Run-accounting scope (HCG6):** Does the outcome remain “every dispatched run automatically leaves a durable record,” or is an operator-invoked collector sufficient? If automatic records remain required, choose the minimum measures, unit of identity (handoff/invocation/attempt), supported lanes and storage/retention behavior. Then ground the available completion/usage source. Include failed/interrupted runs and represent unavailable measurements explicitly. Token counts, cache volume and currency cost are different measures. Adding subroutines_read alone is already done.

D1–D3 are carried decisions, not questions to ask again. HCG1's residual wording/key rejection and HCG2's paths are concrete bounded fixes after their choices. HCG3 and HCG4 share verdict consumers but concern independent guarantees: execution coverage and evidence authority. HCG4/HCG5 must share one owner for the reproduced path-existence exemption. HCG6 has a separate run-accounting destination and should not be attached to a schema-cleanup leaf merely because it was imported here.

## Pitfalls

- **P1 — A deleted field does not remove its intended behavior.** Mandatory routes still compete with objectives; optional inputs.subroutines declarations still mislead authors. Do not label the whole chart moot based on validator line 1228.
- **P2 — A route list is not proof of work.** Route logs and subroutines_read show selected/read procedures, not every requested check executed. Likewise coverage_basis describes the searched surface without listing omitted objective obligations.
- **P3 — Prose is invisible to the input parser.** A required input in a Read list or catalog table is not a YAML inputs.required entry. Conversely, routed frontmatter inputs already override/fall back to skill manifests according to validator line 1179. A new check must use the actual effective contract, not assume all skill-level constraints are inherited.
- **P4 — No producer does not always mean impossible input.** User-supplied authority, external data and an earlier in-route producer can be legitimate. The original report omits the exact evidence key, so do not fabricate a historical incident identity from the current proper-noun example.
- **P5 — Output authority is not evidence existence.** The paired HCG5 validation demonstrates an actual missing-input admission gap. Preserve the settled mkdir owner while repairing or explicitly deciding that exception. Fabricated test inputs mask missing producers.
- **P6 — Passing the path gate is only one boundary.** Moving wireframe metadata into unit-specs may select a different schema or break readers. Hook mkdir creates directories, not the required metadata files.
- **P7 — A collector is not automatic lifecycle integration.** Do not rerun it against real transcripts merely to prove the script exists, or equate its largest context/cache counters with billed run cost. The consumer-specific page path and newest-session selection need an explicit contract before portable reporting is claimed.
- **P8 — Closed-epic completion is scoped evidence.** Directory creation and analytics columns have concrete commits and one directory test passed here. Neither proves every criterion in these broader historical reports. Legacy test filenames were consolidated into validate-handoff-schema.test.ts, not simply deleted without replacement.

## Checks performed and limits

Inspected current implementation, caller contracts, relevant closed decisions and git blame/history. Pure module calls reproduced the wireframe path blocks, top-level rejection plus nested dispatch-key acceptance, omitted prose-evidence admission, objective/route admission, and the directory-based required-file exemption. These calls did not execute workers, so they do not prove a current false PASS in a completed run. The isolated existing pretool directory-creation test passed. No full suite, real hook against the checkout, browser session, transcript collector or repository write was run. No new temporary helper files were created.

All six reports retain some current gap or contract residue. The rebuild nevertheless closed substantial mechanisms: the old subroutine mirror contract (`d56c5037f5`), declared-directory creation (`d56c5037f5`, repaired in `89113b053b`), and Route/analytics trace additions (`4910a88ad`). The next work should target the specific remaining guarantees above, not repeat the epic.
