# Analytics-apply forks, blind notes slot C

Code read at main 38985e4ad, 2026-10-16.

# Fork 1: Election home

## Pick

The election and IDs keep living in `.spec/shared/business/integrations/google-analytics.yaml` — it is the only home every reader already reads — and they *arrive* there by handoff inputs to preflight, written by the forked preflight skill through the existing declared-business-output path. Concretely:

- **Who asks**: the orchestrator, and only when the answer is not already recorded. A forked skill cannot ask (`check-credentials.md` Step 4 today tries `AskUserQuestion` inside the fork, which is the seed's first failure). The asking moment is the deployment-prep checkpoint (blueprint `deployment-prep`, checkpoint Yes), not info-gathering (too early: OAuth presence is a machine fact the orchestrator can check from env names at prep time, and asking every operator a question most never face is noise) and not first preflight (too late: the question becomes a halt inside a fork). If preflight is dispatched without the election inputs and no recorded decision exists, it fails as an ordinary step failure naming the missing election — the orchestrator then asks and re-dispatches. That loop is one dispatch, not a phase change.
- **Transport**: preflight's handoff gains optional inputs `analytics_apply_decision` (`apply|declined`) and the non-secret target IDs (`gtm_parent_account_id`, `ga4_parent_account_id`, or the configure-existing trio), with the preflight handoff's `outputs.business_paths` naming the integrations file. Coupling: none.
- **Recording**: check-credentials Step 4 stops trying to ask. It resolves the decision in this order: recorded `analytics_apply.decision` in the integrations file, else the handoff input, else (credentials complete) apply-elected as today, else fail named. When the handoff supplied the values, the fork writes them into the integrations file *before* writing the branch artifact, through the declared-business-output allowance that already exists: `decideBusinessWrite` allows a forked write (`agentId` non-null) to a path in a live declared-output window (`business-write-gate.ts:320`), and `buildDeclaredOutputAuthority` puts `outputs.business_paths` into that window (`hook-state-tracking.ts:53-75`). No gate widening, no new phase permission: the mechanism shipped for exactly "a dispatched skill writes a declared business file", it was simply never wired to this file.
- **Change of mind**: re-running preflight with a different election input rewrites the file's `analytics_apply.decision` and supersedes the branch artifact (which downstream already treats as the recorded decision both gates read: `verify-analytics-apply.js:77,84`, `verify-gtm-import.js:724,744`). No history is kept in the file; the superseded branch artifacts in deliverable dirs are the history.

Every reader keeps reading what it reads today: `api/check-credentials` (decision + IDs), `api/resolve-target` (public IDs), `dev-build-astro/subroutines/analytics/apply-config.md:132,142,222` (measurement ID at build), `prepare-offer-import.js` (takes the path as `--integrations`), the serializer's missing-field names. Zero reader changes is the point: the file was never the wrong home, only unreachable.

Defect prevented: a blueprint run dead-ending at phase 42 because the one actor who could ask (orchestrator) had no channel and the one actor who could write (fork) had no window. Valid variation it must accept: a pre-existing hand-written integrations file with a recorded decision and no election inputs on the handoff at all — today's Stopsol workaround keeps working byte-for-byte. Removal: if handoffs ever become the only input channel (no file), the write-back step deletes in one place and readers move to the branch artifact, which already carries the decision.

## Rejected

- **Declared output as the election's home** (a new election file in the deliverable dir): splits one fact across two files forever — the IDs and target shape stay in integrations, the decision moves out — and every reader above gains a second lookup plus a precedence rule. The branch artifact already *is* the derived record; making it also the source inverts it.
- **Widen the write gate** (allow business writes during analytics-apply phases, or a hard-coded integrations-path exception): the gate's phase list is the protection for client facts (closed business-write-grant); a phase-shaped hole lets any skill in that phase rewrite any business file, and a path-shaped hole is the hard-coded special case the gate's own photo/video-intake precedents (`business-write-gate.ts:288-297`) warn by example how these accrete. Also unnecessary: the declared-output lane already exists.
- **Handoff input only, never persisted**: preflight and execute are separate dispatches, and execute, the build's apply-config step and the offer-import scripts all read the file, not the preflight handoff. The IDs would have to ride every later handoff forever and could disagree between them.

## Evidence

- operator (seed) · INTAKE #179 · file absent + OAuth missing → fork halts `NEEDS_OPERATOR_DECISION`; orchestrator's write blocked "Business writes open only during info-gathering"; no phase asks for these values. Expected behavior names exactly my two candidate transports (file writable in the apply phases, or handoff inputs).
- practitioner (repo code) · `arch-create-analytics-config/subroutines/api/check-credentials.md` Step 2 (reads `/.spec/shared/business/integrations/google-analytics.yaml`, target shapes, `analytics_apply.decision` already a documented key in its format block) and Step 4/4b (decision resolution and branch artifact) · the file format, the reader and the writer-of-record (branch artifact) all exist; only the write path into the file is missing.
- practitioner (repo code) · `.claude/hooks/validation/business-write-gate.ts:299-320` and `hook-state-tracking.ts:53-75,1094-1096` · a forked write to a business path is allowed today when the dispatch's handoff declares it in `outputs.business_paths` and the window is live; main-session writes (`agentId` null) never qualify, which is precisely the seed's geometry (orchestrator blocked, fork could write if it had the values).
- practitioner (repo code) · blueprint structure: `deployment-intake` is `manual`/`user` (`local-business-website.md:135-138`) and seeds this file *partial by design* (its note at `:1067` says values are unknowable then), while `deployment-prep` is the next checkpoint — the natural asking point that already exists.

## Pitfalls and what removes each

- Preflight gains a write to shared business state, so two concurrent preflights (parallel workspaces share `.spec/shared` by design) can race the file. Removed by the write being whole-file-from-validated-values with the recorded decision read first: last writer wins on identical content in the normal case; differing elections in overlapping runs is an operator contradiction no ordering can hide, and the branch artifact of each run records which value it used.
- The orchestrator asking at deployment-prep needs to know OAuth is absent *before* dispatching preflight, or it asks a pointless question when credentials exist. Removed by env-name presence being checkable by the orchestrator itself (names from the registry entry, never values): decision inputs are only required on the handoff when the file is absent/incomplete **and** OAuth names are unset.

## Question I would ask

Should the election question move even earlier, into deployment-intake's seed template as an explicit blank ("decision: — fill at deployment-prep")? It would make the file's incompleteness visible from day one instead of discovered at phase 42, at the price of asking every operator to look at a field most will never need.

# Fork 2: Execute inputs

## Pick

Split the route, and read `desired_state` from the deliverable directory. Both halves of the fork's either/or are the same decision seen from two ends:

- The execute route becomes `api/resolve-target`, `api/workspace-resolver`, `apply/execute-api-sequence`, `apply/declined-import` (today it is only the last two, `SKILL.md:175-177`, while `execute-api-sequence.md:70` still describes its inputs as "from workspace-resolver" — a subroutine no route runs). `workspace_path` and `container_path` become produced-in-route values, checked when they exist (systemic 4a), and are deleted from the execute subroutine's declared inputs. `property_name` follows the workspace it was created in, produced by the same entries.
- `desired_state` stops being a handoff input everywhere: execute reads `<deliverable_dir>/gtm-desired-state.json`, the file the plan route already produces and declares (`SKILL.md` produces `gtm_desired_state_path`, pattern `.../analytics-config/[project]/gtm-desired-state.json`). `deliverable_dir` itself is known at dispatch on both branches, because preflight already takes it as an optional input to write the branch artifact; it becomes execute's one locating input, required. The declined branch then dispatches with exactly the plan/preflight inputs, as the seed asks, because everything execute needs is either produced in-route or read from that directory, including the branch artifact it already keys off.
- Admission (thin, as taken): this works today without waiting for step-checks 1a's derived availability, *provided* the frontmatter changes land together — route entries added, the three produced keys removed from `execute-api-sequence`'s required inputs, `desired_state` removed from any handoff-level required list. Under the current flatten validator that is sufficient: nothing downstream declares the produced keys as handoff inputs once the route's first entries produce them in the same dispatch (the validator never checked intra-route production; it only demanded the keys on the handoff because the subroutine declared them). I say this because "route split" alone, without the frontmatter change, fixes nothing.

Defect prevented: a dispatch that cannot be written truthfully (placeholder marker strings for API paths, a 5 KB object inlined through the orchestrator's context to get it from one subroutine to another — both observed in the seed workaround). Valid variation: the apply-elected branch, where the same produced values flow in-route and no file read is needed for them; `desired_state` as a file works for both branches because plan already wrote it for the declined serializer. Removal: if step-checks' produced-input derivation ever ships in a form that makes in-route production declarable at admission, the split can collapse back to one subroutine with declared produced keys and nothing else changes.

## Rejected

- Read from deliverable dir only (no route split), keeping produced paths as handoff inputs with marker/empty tolerated on the declined branch: this is the seed workaround formalized — admission accepts values the receiver must ignore, and the next reader cannot tell a real path from a marker. It also leaves the apply-elected branch broken in the same way (the orchestrator still cannot know a workspace path before the API run that creates it).
- Wait for step-checks 1a: its derived-availability manifest is exactly the machinery agent-latitude admission 1a deletes (flatten/provenance at `validate-handoff-schema.ts:408-440,1319-1339`). Depending on it couples this chart to the heavier of the two futures for admission; the route split is correct under *both* admission regimes, which is the test of a good split.
- Keep `desired_state` inline but raise its size tolerance: treats the symptom (truncation risk) and keeps two copies of one artifact — the file on disk and the handoff copy — free to disagree, with the gate reading the file (`verify-analytics-apply.js` reads from the deliverable dir) while execute applies the copy. That split-brain is worse than the size.

## Evidence

- operator (seed) · INTAKE #180 · validation fails missing `desired_state`/`workspace_path`/`container_path` on the declined branch; on the elected branch the same values are equally unknowable pre-API; desired state "duplicates `gtm-desired-state.json`, which is already a deliverable".
- practitioner (repo code) · `subroutines/apply/execute-api-sequence.md:6-16,70` (three required inputs, two "from workspace-resolver", one "from generate-desired-state"), `SKILL.md:175-177` (execute route contains neither producer), `subroutines/api/workspace-resolver.md:2` and `api/resolve-target.md:67-73` (they exist, orphaned, and resolve-target already documents feeding both) · the producers exist; only the route wiring is missing.
- practitioner (repo code) · `subroutines/planning/generate-desired-state.md:130,163` and SKILL produces block · desired state is already materialized as a deliverable file by the plan route, so the file-read is a relocation, not a new artifact.
- lock · systemic-structure 4a ("values created inside the route are checked only once they exist", restated in agent-latitude admission Taken 1.3's model) · the split is that sentence applied to one route.

## Pitfalls and what removes each

- Execute re-run after a partial apply: workspace-resolver on an existing workspace must resolve the same workspace, not create a second. Removed by resolve-target's existing contract (it derives canonical paths from public IDs and reports `ALREADY_CONFIGURED`, `execute-api-sequence.md:449` already keys idempotency on that); the split must not reorder resolve-target after any mutating step.
- The branch artifact and desired-state file can disagree if plan reran after preflight (new desired state, stale branch decision). Removed by execute reading the branch artifact's decision and the file in one step and halting named when the file is older than the artifact — a check the reader can do because both sit in one directory; without it, the split swaps a loud admission failure for a silent stale apply.

## Question I would ask

Does `resolve-target` belong in the execute route for greenfield too (it resolves canonical paths from public IDs and halts without `ga4.property_id`), or should greenfield creation stay inside execute-api-sequence as today? Putting it in the route for both target modes makes one more dispatch-internal step boundary than the code has today, and the answer decides whether `container_path` has one producer or two.

# Fork 3: Gate arg binding

## Pick

Resolve at binding, in the binder, for every placeholder that names a path — using the resolver that already exists for exactly these forms.

- `resolveGateArg` (`skill-completion.ts:1053-1072` at 3bbc65b06 numbering) keeps substituting raw values for non-path keys, but for the closed set of path keys — every key in today's gates is one of nine, eight of them path-typed (`project_path` 35 uses, `dist_root` 25, `analytics_config_path` 6, `deliverable_dir` 4, `composition_maps_path` 4, `output_path` 2, `component_library_path` 2, `design_system_path` 1, `schema_recommendations_path` 1; my count today across the five `verification-gates.json` files) plus `log_path` and `deliverable_dir` handled beside them — the substituted value passes through `resolveRepoPathField` from `_shared/libraries/repo-paths` before use. That function is the framework's single definition of what `/…`, `.spec/…`, `${SPEC}/…`, workspace-relative and native absolute forms mean, it is already imported in this very file (`skill-completion.ts:21`), and it is what the consumer's local fix reached for. Telling path from plain value needs no template grammar and no per-gate annotation: the key set is closed and enumerated by the same names in every gate file; a tenth path key added later fails visibly (a gate reading a filesystem-root path), not silently.
- `dist_root` keeps its special resolver (`resolveGateDistRoot`) unchanged; this change applies to the generic branch only, so the one already-correct path keeps its semantics.
- Substitution inside a larger string (e.g. `${deliverable_dir}/tokens.yaml`, design gates) resolves the whole resulting string once, after substitution, which is what `resolveRepoPathField` already does to leading-slash repo forms.

Defect prevented: a gate script receiving `/.spec/…` and `path.resolve`-ing it to the filesystem root (`verify-analytics-apply.js:205` pattern), failing a phase for a file that exists. Valid variation it must accept: a plain value in a path-named key that is already an absolute in-repo path (the resolver returns it unchanged), and non-path placeholders (`${max_json_kb}`-style numbers inlined as args stay raw strings — the closed key list is what protects them). Cost: deterministic, no model, one function call per bound arg — nanoseconds against gate scripts that run seconds. Removal: if handoffs ever stop using the leading-slash form (the parity requirement that created it is itself a candidate for one of these forks' successors), the resolution becomes identity and can be deleted without behavior change; until then it is load-bearing.

## Rejected

- Fix each gate script to resolve its own args: 38 gate entries would each grow the same four lines, the next script forgets, and the failure reappears per-script forever. The seed's own workaround was per-script patching pressure; the binder is the one place every gate already passes through.
- Change handoffs to repo-relative outputs instead: the leading-slash form is load-bearing for output parity across the framework (intake, related #173); unpicking it to save one binder branch trades a one-line fix for a convention migration.
- Resolve by value shape (anything starting with `/`): a genuine absolute path to a scratch dir (the trial machinery passes several) would be silently re-rooted into the repo. Keying on the placeholder name is what makes the transform safe; value-sniffing is how this class of bug started.

## Evidence

- operator (seed) · INTAKE #181 · `resolveTemplateValue` substitutes `outputs.deliverable_dir`/`log_path` unchanged; handoffs use `/.spec/...`; `path.resolve` in the gate script lands at the filesystem root; the consumer's fix was `resolveRepoPathField` at both branches of the same function.
- practitioner (repo code) · `skill-completion.ts:1053-1072` (generic branch returns the raw handoff string), `:1458` (spawn with `cwd: resolveInRepo('.')` — so a *relative* arg would have worked, only the leading-slash form breaks), `_shared/libraries/repo-paths/index.ts:178` (`resolveRepoPathField`, already imported by this file at `:21` for other paths) · the fix is one call in code that already imports its solution.
- practitioner (counted today) · placeholder census across the five `verification-gates.json` files: 38 entries, 9 distinct keys, all path-valued — the closed set the pick relies on is enumerable and small.

## Pitfalls and what removes each

- A gate that today *relies* on the raw leading-slash form (compares the arg against a string in a fixture, or passes it into a file): resolution changes its input from `/.spec/...` to an absolute path. Removed by checking the five gate files' scripts for string comparisons against the template form before landing (a grep-sized audit, named here so the leaf cannot skip it); behavior for path-joining scripts (the majority) is unchanged because `path.join(abs, file)` and `path.resolve(abs)` agree.
- Consumer repos whose `.spec` lives elsewhere: `resolveRepoPathField` already resolves through the spec-root indirection (`rootSpecDir`), which is why binding through it beats `path.resolve(repoRoot, …)` hand-rolled at the call site.

## Question I would ask

Should the same resolution apply to `${dist_root}`'s neighbors in the evidence path — `evidence.path` and other places gate-adjacent code substitutes handoff outputs into script argv (for example the satellite write-stage recorder) — in this fork, or is `resolveGateArg` the only binder that exists? I found one binder; if a second exists outside `skill-completion.ts`, fixing only this one recreates the fork within a year.
