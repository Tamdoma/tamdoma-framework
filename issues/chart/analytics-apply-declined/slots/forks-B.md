# Slot B: analytics apply fork notes

Blind position, 2026-10-16. Source baseline: main `38985e4ad`. No peer fork notes read. Paths below are repository-relative unless stated otherwise. These are recommendations for operator choice, not settled decisions. Runtime costs below are estimates, not measurements. No recorded model-dollar figures were found in the supplied material, so none are invented.

## 1. Election home

### Pick, reason and cost

**1a: Parent-owned election in the handoff, public IDs in the existing business integrations record, preflight-owned execution snapshot.** The parent orchestrator asks the operator before dispatching analytics preflight. The forked skill receives an explicit apply/decline value and never asks the operator. Collect known public IDs during info-gathering, before the build needs them. Keep them at `/.spec/shared/business/integrations/google-analytics.yaml`. OAuth secrets remain in their existing secret channel.

These records answer different questions. The business record identifies the business's integrations. The handoff authorizes this run. `analytics-apply-branch.json`, written by preflight, records the validated branch and target snapshot consumed by execute and its verification. Remove the business file's competing `analytics_apply.decision` authority rather than allowing three independently writable election records. Give the analytics writer one loader for its machine-read branch file and route consumers through it.

Explicit decline must win even when credentials exist. Explicit apply with missing credentials must stop before an API mutation. Neither credential discovery nor a previous run's file supplies new authorization. Declining API work does not mean declining browser analytics or abandoning the manual-import deliverable.

Later change of mind: the parent obtains a new explicit election and dispatches preflight again, which produces a new branch snapshot before execution. Do not mutate a completed run's election and reuse its success receipt. Public-ID changes go through the existing info-gathering writer before a dependent build/apply dispatch. A missing source record is an input-gathering task owned by the parent, not a request that the operator manually edit YAML inside preflight.

Cost: operator judgment plus model-assisted conversation, followed by deterministic enum/schema validation and file loading. Estimate 1–3 minutes of active operator interaction when the choice or IDs are missing, excluding response wait. Local reads/writes should take less than 0.1 minute per run. Model cost is unrecorded. No dependency on new-rules-pilot: this is an input/output ownership change that can use present admission.

### Rejected options and costs

- **1b: Ask only during initial info-gathering and retain the election indefinitely.** It collects IDs at the right time but mistakes an old preference for authority for a later API run. Acceptable only with explicit reconfirmation at apply, which becomes 1a. Model-assisted/operator judgment, estimate 1–3 minutes initially, negligible deterministic reads later, model cost unrecorded.
- **1c: Let the forked skill ask and write a declared business output.** Narrow declared business output permission already exists, so this would not require a blanket write grant. It still puts an interactive decision inside a dispatched fork and collects IDs too late for earlier site builds. Deterministic output permission plus model/operator interaction, estimate 1–3 minutes plus a blocked fork when interaction is unavailable. Model cost unrecorded.
- **1d: Widen business-write permission for analytics.** Permission does not supply the missing decision or make a fork interactive. It also reopens the settled business-write boundary. Deterministic gate change, local runtime below 0.1 minute estimated, but still requires the same operator/model interaction as 1a. Model cost unrecorded.
- **1e: Put every public ID only in handoffs.** Removes a shared file read but duplicates business facts across builds, apply and offer-import. Those readers need the facts at different times. Deterministic copying/loading and model-assisted gathering, below 0.1 minute local overhead estimated, with unmeasured reconciliation effort and unrecorded model cost.

### Evidence, tier, source and date

All entries read/rechecked 2026-10-16.

- **operator:** `issues/chart/analytics-apply-declined/INTAKE.md`, #179 and operator note dated 2026-10-10. The reported failure is a fork unable to obtain its election/integrations inputs. This supports moving the question before dispatch. The report is an observation, not proof of every current code path.
- **operator:** `issues/chart/analytics-setup/CHART.md`, settled privacy-context and CTA API-proof scope, and `issues/closed/business-data-writes/ISSUE.md`. Preserve the confirmed privacy record and info-gathering business writer. Do not add a privacy interview or live GTM experiment here.
- **better-than-training, code:** `.claude/skills/arch-create-analytics-config/subroutines/api/check-credentials.md:107` loads the fixed integrations home. Lines 130–149 distinguish existing targets from greenfield parent accounts. Lines 216–224 make credentials sufficient for apply and consult the recorded election only when API access is disabled. This is a concrete authority defect independent of the reported missing file.
- **better-than-training, code:** the same file at lines 254–280 writes the branch artifact and public-ID snapshot. Keep that output boundary rather than inventing a second execution receipt.
- **better-than-training, code:** `.claude/hooks/validation/business-write-gate.ts:320` permits a matched declared business output and `:337` permits info-gathering. A global grant is not necessary even for the rejected declared-output alternative.

The current reference/reader inventory below is **better-than-training, code**, checked 2026-10-16. Skill paths in this table are relative to `.claude/skills/`. Blueprint paths are relative to `.claude/workspaces/website/blueprints/`. Documentation references are distinguished from executable readers.

| Reader or instruction | Current dependency and consequence |
|---|---|
| `arch-create-analytics-config/subroutines/api/check-credentials.md:107`, `:224` | Business integrations and election. Change election authority to explicit handoff input, retain public-ID source. |
| `arch-create-analytics-config/subroutines/planning/plan-summary.md:141` | Business integrations reference in planning. Keep consistent with the public-ID home. |
| `arch-create-analytics-config/subroutines/output/clarity-config.md:69` | Public integration configuration. Do not migrate this reader to a run-specific authorization file. |
| `dev-build-astro/subroutines/analytics/apply-config.md:132`, `:222` | Site ID injection. IDs must exist before this build step, not first appear during postdeploy apply. |
| `arch-create-analytics-config/subroutines/apply/offer-import-preflight.md:124` | Passes business integrations to preparation. Preserve the separate offer-import branch. |
| `arch-create-analytics-config/scripts/prepare-offer-import.js:170`, `:265`, `:318` | Integrations file parsing/CLI and fixture reference. Same public-ID record. |
| `_shared/subroutines/connectors/setup/google-oauth.md:220` | Setup instruction for account IDs in the business record. |
| `arch-create-analytics-config/kit/quickref.md:151`, `kit/contracts.md:78`, `:284` | Prerequisite and branch contract documentation. Remove competing election instructions. |
| `local-business-website.md:1254`, `:1550` | Integrations prerequisite and analytics dispatch instructions. Parent must collect before fork. |
| `national-brand-website.md:1175`, `:1192`, `:1512` | Integrations prerequisites and preflight/apply instructions. Same authority and ordering. |
| `ecommerce-website.md:1165`, `:1442`, `:1607` | Integrations, dispatch and postdeploy elected/declined behavior. Declined must work without OAuth. |
| `advertising-landing-page.md:993`, `:1005`, `:1320` | Shared IDs and separate offer-import preparation/verification. Preserve its distinct receipt. |
| `arch-create-analytics-config/subroutines/apply/declined-import.md:68` | Reads normal branch snapshot and existing public targets. |
| `arch-create-analytics-config/subroutines/apply/offer-import.md:56`, `offer-import-verify.md:55` | Offer-import branch readers, not interchangeable with normal apply. |
| `arch-create-analytics-config/scripts/verify-analytics-apply.js:35`, `verify-offer-import.js:16`, `verify-gtm-import.js:29`, `:785` | Machine branch consumers. Use the writer-owned loader for each applicable file contract. |
| `arch-create-analytics-config/verification-gates.json:11`, `:21` | Normal and offer-import verifier invocation through deliverable directory. |

### Pitfalls and removals

- Credential availability overriding consent: explicit handoff election selects the branch before capability checks. Done criterion covers decline with valid credentials as well as decline without credentials.
- Repeated collection and stale public IDs: one business source, gathered by its existing writer, with a per-run snapshot. A changed target requires fresh preflight and, where injected IDs change, a corresponding build update.
- Late input gathering after a build: blueprint ordering puts known public IDs before site injection. Parent resumes info-gathering for missing facts instead of dispatching an unanswerable fork.
- Forcing API-only identifiers onto manual import: validate only the selected branch's real needs. A GA4 property resource ID and a browser measurement ID are different facts. Do not require an OAuth-only lookup to complete decline.

### Missing question

For an existing site, does the parent already have an authorized info-gathering reentry path for correcting public IDs? The leaf must name that actual path. If it does not exist, settle a narrow declared writer for those corrections rather than silently broadening business-write permissions. Also settle whether an existing persisted decline is offered as a default for operator confirmation or deliberately ignored. Neither choice may silently elect apply.

## 2. Execute inputs

### Pick, reason and cost

**2a: One receiving execute procedure with an honest external-input manifest, loading completed planning/preflight artifacts and calling internal procedures in order.** Its declared inputs are existing artifact locations and project context, not API identifiers that it will create. Use writer-owned loaders to parse those files once. Before any API mutation, check every external dependency of the elected branch. Then resolve targets, resolve/create the workspace, and validate each produced value at its first consumer. The declined branch calls only manual-import work.

Make the executable route and the body describe this same sequence. A single receiving procedure can be used with today's union validator because that route declares only that procedure. Do not list internal procedures with their not-yet-produced required inputs as dispatch requirements. This implements the carried receiving-boundary decision without requiring the conditional new-rules-pilot leaf to merge or changing the generic validator within this repair.

| At dispatch | Apply-elected | Declined |
|---|---|---|
| Deliverable directory and branch receipt | Must already exist from preflight | Must already exist from preflight |
| Analytics config, project identity, relevant planning artifacts | Existing files from planning, checked before mutation | Existing config/project context for manual import |
| Desired state | Existing plan can be loaded from `gtm-desired-state.json`, checked before mutation | Current declined-import regenerates it from config. Do not require inline API state just to admit this branch. |
| Credentials and external target selectors | Branch-specific credential capability and existing target/public IDs or greenfield parent selectors | No OAuth prerequisite. Public IDs required by the actual chosen manual-import/config type still apply. |
| Canonical container and GA4 resource names | Produced/resolved inside execute | Not needed for API execution |
| Workspace path | Produced by workspace resolution after the container is known | Not needed |

Cost: model-guided procedural execution plus deterministic file/schema checks. No extra dispatch is intrinsically required. Local admission/loading overhead estimated below 0.1 minute. API work and model execution are unmeasured and already part of the existing route. No recorded model-dollar figure.

### Rejected options and costs

- **2b: Flatten all subroutine inputs into the dispatch handoff.** Cannot supply a workspace that has not been created, and blocks declined execution before its skip branch can run. Deterministic validation with model-generated handoff values, local check below 0.1 minute estimated, but the workflow has no legitimate completion time for missing future values. Model cost unrecorded.
- **2c: Make the internal API inputs optional or populate dummy strings.** Gets through admission by discarding meaningful contracts. Keep required fields at their real internal boundary. Deterministic admission, negligible local runtime, with model troubleshooting cost/time unmeasured.
- **2d: Split target resolution, workspace creation and execution into separate dispatched routes.** Valid if separate human approval or resumption boundaries are actually needed. No such requirement is established here, and every split adds persisted intermediate contracts and handoffs. Model-assisted dispatch with deterministic validation, estimate 1–3 additional minutes per added agent dispatch excluding API latency, model cost unrecorded.
- **2e: Depend on new-rules-pilot to change generic admission first.** Architecturally compatible with the carry, but delivery is conditional on trials. It does not itself fix the execute route's omitted resolvers. Deterministic admission plus existing model execution, negligible local validation time, merge wait not estimable. Model cost unrecorded.

### Evidence, tier, source and date

All read/rechecked 2026-10-16.

- **operator:** `issues/chart/shared-contracts/forks/systemic-structure.md`, Taken 4a, requires external inputs checked before real change and internal results checked after creation. `issues/chart/agent-latitude/forks/admission.md`, Taken 1a–3a, makes the receiving procedure the admission boundary. `issues/open/agent-latitude/new-rules-pilot/brief.md` makes landing conditional. These are constraints, not evidence that the new validator is already installed.
- **better-than-training, code:** `.claude/skills/arch-create-analytics-config/SKILL.md:159` route definitions list execute-api-sequence and declined-import for execute. The body at `:361` additionally calls resolve-target and workspace-resolver. The route and body do not agree.
- **better-than-training, code:** `subroutines/apply/execute-api-sequence.md:8` requires inline desired_state, workspace_path and container_path, with optional property_name. Its `:56` disabled/plan skip is after the admission boundary. A skip cannot repair required inputs rejected before execution.
- **better-than-training, code:** `subroutines/api/resolve-target.md:8` takes mode/api_mode/target_mode and target selectors, and `:43` returns canonical resource identifiers. `subroutines/api/workspace-resolver.md:7` requires the resulting container and returns workspace identity. These are internal API identifiers, not filesystem paths.
- **better-than-training, code:** `subroutines/apply/declined-import.md:8` requires deliverable_dir, analytics_config_path and project_slug. At `:68` it reads the branch, at `:87` it handles branch/container applicability, and at `:99` it reconstructs desired state from config. Its deliverable_dir is currently declared string despite being a filesystem location.
- **better-than-training, code:** `subroutines/prep/load-handoff.md:10` receives handoff_path and exposes project/mode/context outputs. `SKILL.md:289` onwards describes the larger planning/apply flow. Dispatch must name the external context actually used, rather than rely on this prose to fabricate it.
- **better-than-training, code:** `.claude/hooks/validation/validate-handoff-schema.ts:1319` resolves route subroutine manifests and at `:1338` merges their input requirements. `:1860` uses that effective manifest and `:1865` validates against it. At `:1135` verified_inputs is required for applicable path/deliverable-sourced inputs. The current implementation still has the union behavior.

Subroutine paths in the preceding four rows are relative to `.claude/skills/arch-create-analytics-config/`.

### Pitfalls and removals

- Hidden future input in another manifest: route one receiving procedure, whose contract contains only external inputs. Internal calls retain their real required fields.
- Reading external desired state only after creating remote resources: receiving procedure loads and validates the plan, configuration and branch before resolve-target can create anything.
- Decline accidentally making API calls: branch selection precedes target/workspace resolution. Done criteria exercise decline with zero API credentials and verify no API creation call is reached.
- Stale/conflicting receipts: the writer-owned loader verifies the selected run's branch and required artifacts agree before mutation. Do not accept an old success file merely because it exists.
- Documentation sequence drifting again: verify the receiving route entry and its body together, including elected target resolution and declined import, rather than testing only manifests in isolation.

### Missing question

Is the desired-state artifact guaranteed to exist for every elected execute dispatch, including the current greenfield path, and is its schema usable before GA4 measurement-ID resolution? The leaf must trace that actual producer and any intentional substitution of resolved IDs. Reading a directory alone does not settle this dependency. If some desired state is built after target resolution, check all external ingredients first and validate that internally completed state afterwards.

## 3. Gate argument binding

### Pick, reason and cost

**3a: Resolve typed path bindings once at the shared binder, before interpolating suffixes.** Use the existing repo-path resolver, not `path.resolve` on pseudo-root paths. Output `deliverable_dir` and `log_path` are known path fields. Input placeholders get their kind from the applicable declared input contract. Ordinary string values remain unchanged. Fix an incorrectly typed owner manifest instead of guessing from a `_path` suffix. API `workspace_path` is a counterexample to that guess.

Keep dist_root special: it comes from the published build record for the resolved project and current dispatch window. Never replace that provenance check with a handoff input. Resolve project_path consistently for the record lookup and spawned argv. Preserve literal flags and project-relative literal intent filenames.

Cost: deterministic metadata lookup and path resolution, no new model calls and no model charge introduced by this mechanism. Estimated below 0.1 minute per completion, not benchmarked. Works without new-rules-pilot. Reading field types must not reintroduce a union of required admission inputs.

### Rejected options and costs

- **3b: Fix only analytics scripts to understand `/.spec`.** Repairs one symptom while design/build/pitch gates retain different path semantics. Deterministic, no new model calls, below 0.1 minute local overhead estimated. Maintenance cost grows with every script.
- **3c: Resolve every substituted string as a filesystem path.** All current placeholders happen to be paths, but the binder accepts general input keys. This breaks the first ordinary identifier or URL added later. Deterministic, no new model calls, below 0.1 minute estimated.
- **3d: Infer paths from names or leading slash.** Misclassifies API resource paths and misses relative paths. Deterministic, no new model calls, below 0.1 minute estimated, with incorrect binding left possible by design.
- **3e: Add a second independent path-kind registry to gate JSON.** Explicit and workable if no authoritative input declaration exists, but otherwise duplicates the producer/receiver contract. Deterministic, no new model calls, below 0.1 minute estimated. Prefer fixing or exposing existing contract metadata over maintaining a second list.

### Evidence, tier, source and date

All read/rechecked 2026-10-16.

- **operator:** `issues/chart/analytics-apply-declined/INTAKE.md`, #181, reports raw pseudo-root arguments. This identifies the symptom. Current code below establishes the broader boundary defect.
- **better-than-training, code:** `.claude/hooks/posttool/skill-completion.ts:1053` replaces placeholders with raw strings. `:994` also leaves project_path raw. `:1004`–`:1045` binds dist_root using the current published build record. `:1475` spawns argv with repository cwd and shell disabled. Cwd does not change what an absolute-looking `/.spec` means.
- **better-than-training, code:** `.claude/skills/_shared/libraries/repo-paths/index.ts:156` and `:178` implement existing repo/spec/absolute path semantics. Reuse these rather than introducing another resolver.

Complete gate-file placeholder inventory, **better-than-training, code**, inspected 2026-10-16. Paths relative to `.claude/skills/`:

| Gate file and lines | Path placeholders |
|---|---|
| `arch-create-analytics-config/verification-gates.json:11`, `:21` | deliverable_dir |
| `design-create-design-system/verification-gates.json:11`, `:21` | deliverable_dir, output_path, design_system_path. Includes `/tokens.yaml` and `/05-design-system/tokens.yaml` suffixes. |
| `dev-build-astro/verification-gates.json:10`, `:19`, `:37`, `:91`, `:100`, `:109`, `:118` | project_path, dist_root, composition_maps_path, component_library_path, analytics_config_path, schema_recommendations_path |
| `dev-create-pitch/verification-gates.json:10`, `:19`, `:28` | project_path |
| `dev-build-emdash/verification-gates.json:13`, `:90`, `:124`, `:175`, `:222`, `:226` | project_path, dist_root, composition_maps_path, analytics_config_path, plus project_path suffixes for seed and registry files |

There are nine distinct placeholders in these files. `log_path` is supported by the binder but has no current gate-file use. Normalize it as an output path when used. Literal `.indexability-intent.json` and `.navigation-closure-intent.json` are interpreted relative to the project by their scripts, not placeholder paths to normalize against repository root.

- **better-than-training, code:** `design-create-design-system/subroutines/finalize/satellite-tokens.md:7`, `subroutines/targeted/apply-change.md:9`, `dev-build-emdash/subroutines/convert.md:8`, and `dev-build-astro/subroutines/targeted/rendered-review.md:6` declare relevant path inputs. Use declarations as the authority, with owner corrections for any mismatch found during implementation.
- **better-than-training, code:** `arch-create-analytics-config/scripts/verify-analytics-apply.js:205` applies `path.resolve` to the supplied directory. `design-create-design-system/scripts/verify-token-contrast.ts:170` directly checks filesystem existence. `dev-build-astro/scripts/verify-composition-coverage.js:87`–`:92` resolves project and document paths. `scripts/verify-archetype-intent.js:76` and `scripts/verify-nav-closure.js:131` resolve literal intent paths relative to the supplied project. `scripts/verify-emdash-seed.ts:263`, `:274` accepts resolved seed and registry paths. The latter script paths are within dev-build-astro.

No inspected consumer establishes a requirement for the raw `/.spec` spelling. The scripts use filesystem existence, join or resolve operations, which accept absolute paths. This is a source inspection finding, not a claimed passing fleet test. A raw-spelling dependency must be demonstrated before treating the existing defect as a compatibility contract.

### Pitfalls and removals

- Resolving a whole argument damages flags or non-path text: resolve the typed placeholder's value before substitution. Cover both standalone and suffixed substitutions.
- Fixing argv but not dist lookup: use the same normalized project binding for both. Preserve dispatch freshness and wrong-project rejection.
- Converting literal project-relative intent files to repository-relative files: leave literal argv untouched.
- Silent metadata disagreement: correct declarations at their owning procedure and exercise every current gate file's bindings. No name-based fallback.
- A future identifier mistaken for a path: add a plain-string substitution case alongside repo-root, relative, actual absolute, suffix, missing binding and build-provenance cases. Test behavior, not one exact error sentence.

### Missing question

Does completion already expose the receiving procedure's parsed input types, or must that existing metadata be passed into GateArgBinding? Settle that narrow wiring during implementation. It does not justify changing admission policy or replacing the dist-root build receipt.
