# Position

This leaf should be a thin **contract** leaf, not a build leaf. The framework already owns every primitive this leaf needs; the work is to bind the PR browser run to those primitives and remove three places where `planning/plan.md` quietly invents a parallel shape instead of reusing what exists.

The grounding pass surfaced four facts that reframe the brief:

1. **The run-manifest contract already exists as a machine-checkable schema.** `.claude/schemas/browser-run-manifest.schema.yaml` defines required `workspace`, `phase`, `ops`, `inputs`, `outputs`, `started_at`, `ended_at`; optional `pack_id`, `recipe_id`; and forbidden orchestration keys (`if`/`when`/`loop`/`retry`/`wait`/`assert`). The prose contract in `.claude/docs/browser-project-overlays.md` and the residency tree (`runs/<run-id>/manifest.json` + `log.md` + `artifacts/`) match it.

2. **A live, schema-valid prior run already exists.** `.spec/workspaces/website/browser-automation/runs/2026-05-27-goodgene-pr-codex/manifest.json` is the exact PR ChatGPT run the parent seed cites, and it validates against the schema today. It is the template this leaf should standardize, not replace.

3. **`plan.md`'s proposed manifest fields diverge from that schema.** `plan.md` line 60 asks for `manifest.json` with `workspace, blueprint, phase, target URL, ops summary, timestamps, output paths`. `blueprint` and `target URL` are **not** schema fields; per `.claude/schemas/browser-run-manifest.schema.yaml` the target URL belongs inside `inputs` (the live run uses `inputs.chatgpt_target`) and there is no top-level `blueprint` field at all. Recording these as new top-level keys would produce a manifest that fails the existing schema.

4. **The no-stop checklist conflates two different "stops."** `plan.md` line 71 says "Never invoke `stop` while ChatGPT is thinking." But the browser-core `stop` operation means "Stop one or all per-tab daemons" — it detaches CDP control/observation; it does **not** click ChatGPT's "Stop generating" control (browser-core global skill, `~/.claude/skills/browser-core/SKILL.md`, Canonical Operations table). The hazard that actually fired in the live run was *interrupting ChatGPT generation* — the log records "Accidentally stopped the first-pass run once before the operator's correction arrived," recovered by sending a resume instruction and polling via `eval`, never the daemon `stop` op (`.spec/workspaces/website/browser-automation/runs/2026-05-27-goodgene-pr-codex/log.md`). The invariant must name that hazard precisely.

So the leaf's four deliverables (manifest path contract, run log contract, no-stop invariant text, output-extraction evidence contract) all resolve to *reuse-and-specialize*, not *author-new*.

# Recommended Direction

**R1 — Bind the manifest contract to `browser-run-manifest.schema.yaml`; specialize only the open `inputs`/`outputs` objects.**

- The "Browser run manifest path contract" deliverable = the existing residency path `.spec/workspaces/<workspace>/browser-automation/runs/<run-id>/manifest.json` (`.claude/docs/browser-project-overlays.md`, Residency Tree) plus the existing schema. Do not introduce a PR-specific manifest format.
- Drop `blueprint` and `target URL` as top-level fields. Carry blueprint identity in `phase` (the live run used `phase: codex-goodgene-pr-generation`) and the ChatGPT URL in `inputs.chatgpt_target`, matching `.claude/schemas/browser-run-manifest.schema.yaml`.
- For a pure exploratory dry run, set `pack_id` and `recipe_id` to `null` — the optional-field convention the live manifest already follows. No `run_kind` flag is needed.
- The leaf's real authoring work is the **PR-specific `inputs` and `outputs` substructures**, which the schema leaves as open `type: object`. Reuse the live run's `outputs` shape verbatim as the contract: `conversation_url`, `selected_campaign`, `shortlist[]`, `materialized_files[]`, `quality_check{ calculated_outputs, placeholder_scan, markers_present[], remaining_risk }`, `notes`.
- No automated writer. `.claude/docs/browser-project-overlays.md` ("Explicitly Deferred") leaves "a capture subroutine or run-manifest writer" out of scope; the schema exists but manifests stay agent-authored during the run, as the live run was. This leaf must not propose building a writer.

**R2 — Run log contract = the existing `log.md` shape, with a required no-stop attestation block.**

- `log.md` stays free-form human-readable (Operator constraints, Actions recorded, checkpoints, completion, verification notes) exactly as the live run's `log.md` already reads.
- Add one required attestation: the log must state whether ChatGPT generation was interrupted at any point and, if so, how it was recovered (resume instruction). The live run's honest "Accidentally stopped … then sent a resume instruction" entry is the model — the contract records reality, it does not pretend no-stop is unbreakable.

**R3 — No-stop invariant: author canonical text once, disambiguate the two stops, and bind it through the existing operator-invariant primitive.**

- Canonical invariant text (this leaf's deliverable): *"While a ChatGPT response is generating, never interrupt the stream — do not click ChatGPT's Stop-generating control, press Escape in the compose box, navigate/reload/close the tab, or submit a new message that cancels the in-flight response. Observe generation state with `eval`/`snapshot` polling only. Do not run the browser-core `stop` operation on the watched tab's daemon until the run is complete; `stop` ends observation and recording even though it does not halt ChatGPT."*
- Reusable home: the **blueprint phase contract** of the ChatGPT-driving phases (prompt intake `04s`, research build `06s`, research QA `07s`), because the rule must travel with the reusable blueprint, not with one workspace's runtime state.
- Per-workspace enforcement: declare it as a structured operator invariant `INV-N.md` under `.spec/workspaces/<name>/orchestrator/invariants/` validating against `.claude/schemas/operator-invariant.schema.yaml`, with `applies_to.phases` = the ChatGPT phases and `verify_recipe: { kind: artifact-presence, path: <run log/manifest> }` so the recorded run evidence is the machine-checkable proof obligation (`.claude/docs/architecture.md` confirms `/.spec/workspaces/<name>/orchestrator/invariants/` is the operator-invariant home).

**R4 — Resolve the `seo`-vs-`website` workspace divergence and record under the *active* workspace, not a hardcoded one.**

- `plan.md` pins `seo` (`.spec/workspaces/seo/browser-automation/runs/...` and `seo/deliverables/pr/`), but the parent seed and the only live run use `website`, and the live manifest carries an explicit `inputs.workspace_selection_note` explaining it fell back to `website` because no active-workspace sentinel existed.
- The `workspace` field must be the active-workspace name resolved at run time (`.claude/docs/architecture.md`, Ownership Model), with the live run's `workspace_selection_note` fallback pattern when no sentinel is active. This leaf should record the run under whatever workspace the blueprint activates, and flag that the blueprint's deliverable workspace (`seo` vs `website`) is an upstream decision this leaf inherits rather than sets.

**R5 — Hold the scope line against the sibling pack-promotion leaf.**

- This leaf (`11p`) records the *dry-run exit evidence*: one green run, plus a note that the `ops` reduce to canonical browser-core ops (the live `ops` already use `list_tabs`, `open_tab`, `snapshot`, `click`, `type`, `eval`) — that is the dry-run exit criterion in `.claude/docs/browser-packs.md` ("one green run and an ops list that reduces to canonical ops").
- The promotion *decision* — dry-run → recipe → candidate → verified, signoffs, dynamic-branching exclusions — belongs to sibling `12s-pr-pack-promotion`. This leaf must reference that ladder, not re-author it, or the two leaves stop being `files_disjoint`.

**R6 — Final deliverable paths in `materialized_files` must be durable, not `.temp/`.**

- The live run recorded `materialized_files: [".temp/codex-pr.md", ".temp/codex-research.md"]`. The acceptance criterion "run evidence references the final deliverables" only holds if those paths are the durable deliverable paths produced by phase `03`, under the workspace deliverable root (`.claude/docs/architecture.md`, Deliverable Placement), not throwaway `.temp/` files. The contract requires `materialized_files` to point at the phase-03 deliverable paths.

# Risks

- **Schema-drift risk (highest).** If the leaf encodes `plan.md`'s `blueprint`/`target URL` top-level fields, every recorded manifest fails `browser-run-manifest.schema.yaml` and any `framework:verify` run-manifest check. Mitigation: R1 maps those into `phase`/`inputs` before they reach the contract.
- **No-stop ambiguity reaching implementation.** If the conflated "stop" wording survives into the blueprint, an implementer can satisfy "don't invoke `stop`" by avoiding the harmless daemon op while still clicking ChatGPT's UI stop — the exact failure the live run hit. Mitigation: R3's explicit four-way enumeration of interrupt actions.
- **Workspace-path lock-in.** Hardcoding `seo` (or `website`) makes the recording contract wrong for any other workspace and re-creates the `workspace_selection_note` confusion. Mitigation: R4's active-workspace resolution.
- **Scope bleed into `12s`.** Re-authoring the promotion ladder here breaks the phase's `files_disjoint` claim and duplicates the contract. Mitigation: R5's reference-don't-author boundary.
- **Evidence-vs-privacy tension.** "Record enough to reproduce file creation" (`plan.md` line 78) pulls toward storing prompt/response content; "keep credentials out / no full private transcripts" (lines 76, 32) pulls away. Mitigation: store prompt *provenance* (`inputs.prompt_source` path) and a `quality_check` summary, not raw transcript text — exactly what the live manifest did (`prompt_source: ".temp/pr-prompt.md"`, no transcript body).

# Simpler Alternative

If the operator wants the smallest possible leaf: write the contract as a single page that says *"PR ChatGPT runs conform to `.claude/schemas/browser-run-manifest.schema.yaml` and the `.claude/docs/browser-project-overlays.md` residency tree; `log.md` is free-form; the no-stop invariant text lives in the blueprint phase contract,"* and use the existing `2026-05-27-goodgene-pr-codex` run as the worked example verbatim. This drops R3's `operator-invariant.schema.yaml` machinery entirely.

Trade-off: the no-stop rule becomes prose with no machine-checkable `verify_recipe`, so nothing fails a verify pass if a future run omits the no-stop attestation. Acceptable for a first dry-run contract; weaker once this blueprint runs repeatedly. I recommend the full R1–R6 path but would accept this if the operator wants to defer the invariant formalization to `12s`/integration.

# Checklist

### Manifest contract (R1)
- [ ] State that the run manifest is `.spec/workspaces/<workspace>/browser-automation/runs/<run-id>/manifest.json` and validates against `.claude/schemas/browser-run-manifest.schema.yaml`.
- [ ] Remove `blueprint` and `target URL` as top-level fields; map blueprint identity → `phase`, ChatGPT URL → `inputs.chatgpt_target`.
- [ ] Specify the PR `inputs` object: `client_name`, `client_website`, `chatgpt_target`, `model_selection`, `prompt_source` (provenance path only), output path references, `workspace_selection_note` when no sentinel is active.
- [ ] Specify the PR `outputs` object by reusing the live run shape: `status`, `conversation_url`, `selected_campaign`, `shortlist[]`, `materialized_files[]`, `quality_check{...}`, `notes`.
- [ ] Set `pack_id`/`recipe_id` to `null` for exploratory dry runs.
- [ ] Record explicitly that no run-manifest writer is built (deferred per `browser-project-overlays.md`); manifests are agent-authored.

### Run log contract (R2)
- [ ] Define `log.md` sections: Operator constraints, Actions recorded, checkpoint/awaiting-selection, completion, verification notes.
- [ ] Require a no-stop attestation: whether generation was interrupted and how it was recovered.

### No-stop invariant (R3)
- [ ] Author the canonical invariant text with the explicit four-way interrupt enumeration plus the daemon-`stop` clause.
- [ ] Locate the reusable home in the blueprint phase contract for phases `04s`/`06s`/`07s`.
- [ ] Specify the optional per-workspace `INV-N.md` operator invariant (`operator-invariant.schema.yaml`) with `applies_to.phases` and an `artifact-presence` `verify_recipe` over the run evidence.

### Workspace + paths (R4, R6)
- [ ] Require `workspace` = active-workspace name with the `workspace_selection_note` fallback; flag `seo`-vs-`website` as an inherited upstream decision.
- [ ] Require `materialized_files` to reference durable phase-03 deliverable paths, not `.temp/`.

### Scope boundary (R5)
- [ ] Record dry-run exit evidence (one green run + canonical-ops-reduction note); reference but do not re-author the promotion ladder owned by `12s`.

### Acceptance / regression
- [ ] A completed run leaves a schema-valid `manifest.json` + `log.md` under the active workspace `runs/<run-id>/`.
- [ ] The manifest's `outputs.materialized_files` resolve to real deliverables.
- [ ] The no-stop invariant text is unambiguous about UI-interrupt vs daemon-`stop`.
- [ ] browser-core is the only browser lane (no Claude-in-Chrome MCP).
- [ ] The contract does not duplicate `12s` promotion criteria.

## Rebuttal Addendum

Codex and I converge on the load-bearing decisions — reuse `browser-run-manifest.schema.yaml` rather than invent a manifest, keep the dry-run residency `runs/<run-id>/{manifest.json,log.md,artifacts/}`, null `pack_id`/`recipe_id` for exploratory runs, distinguish the browser-core `stop` op from "forbidden during active ChatGPT generation," and defer promotion to `12s`. The rebuttal is therefore narrow: one concession where Codex out-grounds me, two refinements, one hold, and one new tension Codex's position introduces.

**Concede (Codex is right, my independent position was imprecise) — the lane is the connector, not raw browser-core.** Codex asserts framework browser work routes through `connectors/browser-automation`, with raw `browser-core` calls a forbidden alternative (`.claude/docs/browser-default.md`). I checked: that doc states exactly this — Tier 1 is `connectors/browser-automation`, Tier 2 is `browser_packs:`, and Tier 3 lists "raw `node ~/.<runtime>/skills/browser-core/...` calls" as forbidden alternatives, where framework browser work is any agent-driven page interaction "that starts inside a skill, subroutine, blueprint phase, validation routine, or development-check flow" (`.claude/docs/browser-default.md`). The ChatGPT-driving blueprint phases are exactly that. So my independent position's "browser-core is the only browser lane" conflated the *engine* (browser-core) with the *lane* (the connector). The contract should say the run is driven through `connectors/browser-automation`; browser-core is the canonical op vocabulary beneath it. Crucially this does **not** disturb my R1: the connector exposes the *same* canonical op surface (`.claude/docs/browser-default.md` lists the identical 14 ops), so the recorded `ops` are unchanged — only the invocation framing sharpens. No documented-exception note is needed because the workflow's looping/resume control flow lives in the phase logic, not in a connector op (`.claude/skills/_shared/subroutines/connectors/browser-automation.md`).

**Refine — Codex's richer op list is grounded, but in the connector, not browser-core, and it surfaces a doc/code drift.** Codex names `waits, keyboard, scroll, upload, back, reload` and cites `.claude/browser-core/SKILL.md`. Those ops are real — `wait_for_selector`, `press_key`, `scroll`, `upload_file`, `back`, `reload`, `select_option`, `set_geolocation`, `render_pdf` all exist in the connector subroutine v3.0.0 (`.claude/skills/_shared/subroutines/connectors/browser-automation.md`). But they are **not** in the installed `~/.claude/skills/browser-core/SKILL.md` canonical table nor in `browser-default.md`'s canonical 14-op list, which both stop at `list_tabs … capture_creative`. So Codex's source citation points at the leaner surface while the richer ops live in the connector — a genuine doc/code drift the contract should note and resolve toward the connector as the authoritative vocabulary (it is the lane). This drift is not idle for this leaf: `wait_for_selector` is a cleaner non-destructive completion primitive than raw `eval` polling, and `press_key` means **Escape must be named in the no-stop forbidden list** — pressing Escape in the compose box cancels generation, the same hazard class as clicking Stop. My R3 enumeration and Codex's "no UI control that stops generation" both intended this; grounding the `press_key` op makes it concrete.

**Hold — Codex hardcodes the `seo` workspace and re-creates the exact confusion the live run documented.** Codex writes `.spec/workspaces/seo/browser-automation/runs/<run-id>/` and `seo/deliverables/pr/` throughout, inheriting the plan's `seo` without challenge. But the only live run is under `website`, and its manifest carries an explicit `inputs.workspace_selection_note`: "No `.spec/orchestrator/state.md` active workspace sentinel exists in this checkout; recorded under website…" (`.spec/workspaces/website/browser-automation/runs/2026-05-27-goodgene-pr-codex/manifest.json`). The `workspace` field must resolve to the active workspace at run time, with that fallback note when no sentinel is active (`.claude/docs/architecture.md`). Hardcoding `seo` bakes in a guess; my R4 holds.

**New tension Codex introduces — "record actual operations, not prose-only action summaries" collides with the no-transcript privacy constraint.** Codex is right that the live run's `ops[].with` carries `purpose` prose instead of real op args, which weakens reproducibility. But recording the literal `type` text would capture the full prompt and business content — the live run deliberately wrote a prose summary into `type.with.text` ("Filled PR strategy prompt from .temp/pr-prompt.md…") precisely to keep transcript content out, satisfying the plan's "no full private ChatGPT transcripts" non-goal (`.spec/workspaces/website/browser-automation/runs/2026-05-27-goodgene-pr-codex/manifest.json`). Resolution the contract should adopt: record the **real op name, target, and selector** for every entry (Codex's reproducibility point), but reference prompt/response *content* by provenance path (`inputs.prompt_source`) rather than embedding literal text in `type.with.text`. That gives Codex's reproducible op trace and my evidence-vs-privacy boundary at once.

**On the no-stop home.** Codex leaves it as "a validation expectation" plus a fixture-manifest schema check. I keep my R3: the framework already ships `operator-invariant.schema.yaml` (`INV-N.md`, workspace-scoped, `verify_recipe`) as the natural checkable home — reuse over an undefined "expectation." Honest limit, which my independent position already stated: its `artifact-presence` verify_recipe can only assert the run-evidence artifact exists, not that the no-stop behavior held. So Codex's runtime discipline (no `stop` op, no stop-UI action, resume only after generation ceases) is the real enforcement and my operator-invariant is the checkable obligation around it; they compose, they don't conflict. I would accept deferring the `INV-N.md` formalization to integration if the operator wants the lighter contract.

Net: adopt Codex's connector-lane framing and stronger op-entry recording; fold in the `press_key`/Escape and `wait_for_selector` refinements; keep my active-workspace resolution, my provenance-not-transcript boundary, and the operator-invariant home as the checkable no-stop obligation.

## Addendum Log

- 2026-06-13: Initial independent Claude planning position. Grounded in `browser-run-manifest.schema.yaml`, `operator-invariant.schema.yaml`, `browser-project-overlays.md`, `browser-packs.md`, `architecture.md`, the browser-core global skill, and the live `2026-05-27-goodgene-pr-codex` dry run. Surfaced manifest schema divergence, no-stop `stop`-op conflation, `seo`/`website` workspace tension, and the `.temp/` deliverable-path defect.
- 2026-06-13: Claude rebuttal addendum against Codex's independent position. Grounded in `browser-default.md` and the `connectors/browser-automation` subroutine v3.0.0. Conceded the connector-lane framing, refined with the `press_key`/Escape + `wait_for_selector` ops and the browser-core-vs-connector op-list drift, held the active-workspace resolution, and surfaced the "record actual ops" vs no-transcript privacy tension.
