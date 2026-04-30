# Position

Codex's independent implementation position is that the current `implementation/plan.md` is not executable yet. It is still the scaffold placeholder, while `../planning/plan.md` contains the real synthesized contract. The implementation synthesis should therefore rewrite the implementation brief before execution, using the planning plan as the source of truth and preserving the low-complexity posture.

The implementation itself should be a documentation-and-dispatch registration change, not a runtime integration rewrite. The target skill, `.claude/skills/test-audit-backlink-portfolio/SKILL.md`, is still scaffold-only and advertises no subroutines. The live `meta-update-skill-subroutines` contract writes flat files at `[target_skill_path]/subroutines/[partition]/[name].md`, requires exactly two kebab-case ID segments, and updates the target skill's `## Subroutines` table. The live `test-audit-technical-seo` skill confirms that precedent with flat subroutine files such as `subroutines/prep/compute-audit-batches.md` and `subroutines/phases/whole-skill-setup.md`.

So the execution plan should produce five complete subroutine specs, run the meta updater for each, and then verify that the generated files and backlink skill table match the synthesized planning contract. It should not hand-create folder-style `SUBROUTINE.md` files, should not add live Ahrefs pulls, and should not wire later blueprint phases from issues [05], [07], [11], [12], [14], [15], or [16].

# Recommended Direction

Rewrite `implementation/plan.md` around four workstreams.

1. Pre-work and source evidence.
   - Read `.claude/skills/meta-update-skill-subroutines/SKILL.md`.
   - Read `.claude/skills/meta-update-skill-subroutines/kit/subroutine-spec-template.yaml`.
   - Read `.claude/skills/meta-update-skill-subroutines/kit/feature-subroutine-template.md`.
   - Inspect `.claude/skills/test-audit-backlink-portfolio/SKILL.md`.
   - Inspect `.claude/skills/test-audit-technical-seo/subroutines/prep/compute-audit-batches.md` and `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-setup.md` for flat-file style.
   - Search for existing target URL or site slug normalization helpers before writing `prep/target-resolution`; if none exists, document the normalization rules directly in the target subroutine.
   - Search for canonical Ahrefs export examples. In this worktree `.spec/workspaces/seo/deliverables` is absent, so the implementation plan must either point to a real fixture location if one exists elsewhere in the repo or require explicit header sets to be written into the CSV doctor contract from planning evidence rather than guessing.

2. Author five subroutine spec inputs for the meta updater.
   - `prep/input-source-select`
   - `prep/target-resolution`
   - `prep/ahrefs-credentials-doctor`
   - `prep/csv-ingest-doctor`
   - `prep/justification-gate`

   Each spec should use:
   - `target_skill_name: test-audit-backlink-portfolio`
   - `target_skill_path: /.claude/skills/test-audit-backlink-portfolio`
   - `target_category: test`
   - `subroutine_kind: prep`
   - `overwrite_policy: halt` unless synthesis intentionally says existing partial files should be replaced
   - complete `inputs_required`, `outputs_written`, `procedure_steps`, `halt_conditions`, `verification`, `direct_mode_or_whole_skill_impact`, and `skill_table_update`

3. Register the subroutines through `meta-update-skill-subroutines`.
   - Use the meta updater once per complete spec.
   - Do not manually create `subroutines/prep/<name>.md` unless the implementation plan explicitly records why the meta updater is unavailable.
   - Verify the target files land at:
     - `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/ahrefs-credentials-doctor.md`
     - `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/csv-ingest-doctor.md`
     - `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/input-source-select.md`
     - `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/justification-gate.md`
     - `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/target-resolution.md`

4. Verify the behavioral contract in generated docs and the target skill table.
   - `SKILL.md` gains a lexicographically sorted `## Subroutines` table containing all five IDs.
   - API mode order is documented as `prep/input-source-select`, `prep/target-resolution`, `prep/ahrefs-credentials-doctor`, `prep/justification-gate`.
   - CSV mode order is documented as `prep/input-source-select`, `prep/target-resolution`, `prep/csv-ingest-doctor`, `prep/justification-gate`.
   - Manifest authorship is clear across the five generated files.
   - No folder-style `SUBROUTINE.md` files are created.

Subroutine-specific execution contracts:

- `prep/input-source-select`
  - Required inputs should include the resolved handoff or manifest path and the user-selected source value when running non-interactively.
  - Writes or confirms `manifest.json.input_source`.
  - Valid values: `ahrefs-api`, `user-csv`.
  - API is the default when the analyst is prompted.
  - Existing valid `input_source` is confirmed, not silently replaced.
  - Switching source requires explicit reset.
  - It must not infer CSV mode from stale raw files.
  - HALTs on `MISSING_INPUT`, `USER_CANCELLED`, and `INVALID_INPUT_SOURCE`.

- `prep/target-resolution`
  - Required inputs should include the manifest path and target URL or domain, plus analyst-authored target token inputs.
  - Writes `target_url`, `site_slug`, `target_resolved_at`, `toxicity_window_days`, and `target_site_tokens`.
  - Default `toxicity_window_days` is 90, with a documented per-target override path.
  - `domain_tokens` is mechanically derived from `target_url`.
  - `brand_tokens`, `service_tokens`, and `body_scrape_sentinels` are analyst-authored and required non-empty.
  - `location_tokens`, `competitor_domain_tokens`, and `cluster_taxonomy` are conditionally required when the chosen tiering scheme needs them.
  - HALTs on `MISSING_INPUT`, `EMPTY_TARGET`, `MALFORMED_URL`, `TARGET_SITE_SLUG_MISMATCH`, and `EMPTY_TARGET_SITE_TOKENS`.

- `prep/ahrefs-credentials-doctor`
  - Required inputs should include the manifest path, Ahrefs API key source, and configured quota threshold source.
  - Runs only when `manifest.json.input_source == "ahrefs-api"`.
  - Validates the key and checks remaining quota through a cheap endpoint such as user-info or quota balance.
  - It does not run anchors, referring-domains, backlinks, or competitor pulls.
  - Threshold is read from skill config or blueprint constraints.
  - Missing threshold is a hard HALT, not a default.
  - `SKILL.md` guidance should document a recommended starting number and per-pull cost breakdown, but that guidance must not become fallback behavior.
  - HALTs on `MISSING_INPUT`, `MISSING_API_KEY`, `INVALID_API_KEY`, `MISSING_QUOTA_THRESHOLD`, and `QUOTA_BELOW_THRESHOLD`.

- `prep/csv-ingest-doctor`
  - Required inputs should include the manifest path and backlink pull root or timestamp needed to resolve `seo/<site-slug>/backlink-pulls/<timestamp>/raw/`.
  - Runs only when `manifest.json.input_source == "user-csv"`.
  - Reads `site_slug` from manifest, so it must run after target resolution.
  - Verifies target CSV presence only:
    - `raw/anchors.csv`
    - `raw/referring-domains.csv`
    - `raw/backlinks.csv`
  - Does not check `raw/competitors/`; that belongs to [07].
  - Validates required-column presence only, not full-header equality or column order.
  - HALTs on `MISSING_INPUT`, `MISSING_ANCHORS_CSV`, `MISSING_REFERRING_DOMAINS_CSV`, `MISSING_BACKLINKS_CSV`, and `HEADER_REQUIRED_COLUMN_MISSING`.

- `prep/justification-gate`
  - Required inputs should include the manifest path and analyst evidence response.
  - Runs last in both modes.
  - Records `disavow_justification: { status, evidence, notes, recorded_at }`.
  - Status enum: `justified`, `unjustified-with-override`, `unevaluated`.
  - Evidence enum: `manual-action`, `known-pbn-history`, `coordinated-negative-seo-surge`, `none`.
  - Does not block the phase for `unjustified-with-override`.
  - Hard-fails only on `USER_CANCELLED` or `INVALID_EVIDENCE_STRING`.
  - Documents downstream caveat-banner contract for [11] and [12] without implementing those downstream changes here.

# Risks

1. **The implementation plan is currently non-executable.** If implementation starts directly from the placeholder `implementation/plan.md`, the executor has to reconstruct scope from planning prose. That invites missed checks and accidental overreach. Smallest fix: synthesis must rewrite `implementation/plan.md` into an execution-grade brief before `implement-issue` runs.

2. **Meta-updater path contract can be bypassed accidentally.** The planning synthesis already resolved flat files as load-bearing. The implementation plan should make `meta-update-skill-subroutines` the required path and make the "no `SUBROUTINE.md` folders" check explicit.

3. **Ahrefs CSV header evidence is not currently present at `.spec/workspaces/seo/deliverables` in this worktree.** The planning checklist says to capture required columns from the Buffalo run, but the expected folder is absent here. The implementation plan needs a concrete evidence path or must treat required-column names as explicit contract text, not an inferred runtime discovery.

4. **Target resolution can become fake validation if analyst-authored tokens are optional.** The downstream toxicity-tiering issue depends on real per-target vocabulary. The implementation contract should force required non-empty values for `brand_tokens`, `service_tokens`, and `body_scrape_sentinels` instead of allowing a syntactically present empty block.

5. **The credentials doctor could accidentally become the first data pull.** Its purpose is boundary validation, not data collection. The execution checklist should explicitly verify no anchors, referring-domains, backlinks, or competitor endpoints are called by this subroutine.

6. **The justification gate can drift into a blocker.** The gate must capture analyst accountability while still letting the audit proceed. The implementation plan should make the never-blocks rule and downstream caveat contract visible in the generated subroutine.

7. **Changing `SKILL.md` inputs could broaden scope.** The meta updater can add manifest variants when a subroutine adds required inputs. Because the target skill currently has a simple scaffold input manifest, synthesis should decide whether the five prep subroutines need frontmatter variants now or whether this issue only updates the subroutine table and docs. My recommendation is to avoid broad manifest restructuring unless the meta updater requires it for schema compliance.

# Simpler Alternative

The smallest viable implementation is to create the five prep subroutines through complete inline `subroutine_spec` payloads, update `SKILL.md` through the meta updater, and stop. That means no new helper libraries, no generated test fixture tree, no real API call implementation, and no downstream phase wiring.

This simpler path is acceptable because the target skill is currently scaffold-only and these subroutines are procedural framework contracts. The value of this issue is to make the preflight handoff honest and dispatcher-visible. Later issues can implement API pulls, CSV normalization, competitor handling, rendering caveats, and disavow behavior against the manifest fields established here.

The implementation synthesis should only choose a broader path if it finds an existing backlink skill dispatch mechanism that must be updated for the new subroutine table to be callable. I did not see that in the scaffold `SKILL.md`; it currently documents no subroutines and a whole-skill scaffold path.

# Checklist

- [x] Read `implementation/plan.md`.
- [x] Read sibling `planning/plan.md` for inherited decision context.
- [x] Did not read `implementation/claude.md`.
- [x] Inspected `.claude/skills/test-audit-backlink-portfolio/SKILL.md`.
- [x] Inspected `.claude/skills/meta-update-skill-subroutines/SKILL.md`.
- [x] Inspected meta updater spec and file templates.
- [x] Inspected live flat subroutine precedent in `test-audit-technical-seo`.
- [x] Checked that backlink skill currently has only `.gitkeep` under `subroutines/`.
- [x] Checked that `.spec/workspaces/seo/deliverables` is absent in this worktree.
- [x] Await Claude's independent implementation position.
- [x] Write Codex rebuttal after Claude's independent implementation position exists.

## Rebuttal Addendum

Claude's central implementation correction is valid: five registered leaf subroutines are not enough if `.claude/skills/test-audit-backlink-portfolio/SKILL.md` still describes the skill as scaffold-only and says it has no subroutines. My independent position intentionally stayed close to the planning deliverables, but Claude is right that the implementation plan must make the setup path callable, not merely create five well-formed files that nothing selects.

The synthesis should therefore adopt a narrow host-skill wiring step. At minimum, `SKILL.md` must stop saying the skill has no subroutines, must advertise the registered subroutine table, and must route `scope=setup` into the new preflight sequence while preserving scaffold-stop behavior for `pull`, `analysis`, and `review`. That is implementation glue for this issue, not downstream [14] blueprint wiring.

I am open to Claude's sixth subroutine, `phases/whole-skill-setup`, but synthesis should frame it carefully. It is justified only as the setup phase orchestrator that calls the five settled prep leaves inline in the planning order. It must not add new backlink-audit behavior beyond workspace initialization, manifest skeleton creation, ordered leaf dispatch, and checkpoint logging. If synthesis chooses it, it should explicitly record that the planning phase named five domain/prep leaves and implementation adds one phase wrapper because the live host skill needs a caller. That avoids pretending the planning brief already approved a sixth domain subroutine.

I push back on a few proposed details that would overfit the implementation plan or create new blockers:

1. **Do not require `min_quota_threshold` globally for `scope=setup`.** Claude's SKILL.md variant example would require `min_quota_threshold` whenever `scope=setup`, but the user's chosen `input_source` is not known until `prep/input-source-select` runs. That would make CSV mode require an Ahrefs quota value it does not use. The better contract is: `prep/ahrefs-credentials-doctor` requires the configured threshold when and only when `input_source == "ahrefs-api"`. The setup orchestrator may pass it through when available, but missing threshold should HALT inside the API doctor, not at the top of all setup runs.

2. **Be careful with `target-vocabulary.yaml` as a new stable artifact.** Claude's per-target vocabulary file is a useful answer to "how does the analyst supply `target_site_tokens`?", and I think synthesis can adopt it if it is documented as the narrow authoring channel for `prep/target-resolution`. But it should not become a broader configuration subsystem. The implementation plan should keep the schema small: the fields already named by planning (`brand_tokens`, `service_tokens`, `body_scrape_sentinels`, plus conditional fields). Writing a template on missing input is helpful, but the subroutine must still HALT rather than treating the template as success.

3. **Do not vendor a Public Suffix List or add a dependency in this issue.** Claude is right that naive last-two-segments logic mishandles `example.co.uk`, but PSL vendoring or dependency selection is a bigger implementation choice than this issue needs. The smallest safe contract is to document URL normalization rules and allow an explicit `site_slug` or equivalent upstream handoff override for edge cases, with `prep/target-resolution` validating mismatch. If synthesis wants a `libraries/url-normalisation.md` file, keep it as procedural documentation shared by the setup orchestrator and target-resolution leaf, not a new runtime dependency.

4. **Atomic manifest writes are a good quality rule, but not a new helper project.** The generated subroutine procedures should say read-modify-write the manifest through a temp file then replace, because all five leaves mutate one JSON file. That should be specified as a procedure requirement. It should not expand into a shared utility implementation unless the repo already has a helper pattern to reuse.

5. **The CSV required-column source still needs evidence.** Claude's `libraries/ahrefs-export-schema.md` proposal is stronger than my earlier "write explicit header sets into the CSV doctor" option because it gives the CSV doctor one named source. But it depends on actual columns. Since `.spec/workspaces/seo/deliverables` is absent in this worktree, synthesis should require either a real fixture path discovered during implementation or an explicit column set recorded in the implementation plan before execution. The executor should not invent Ahrefs headers from memory.

6. **Idempotence should stay scoped to the planning contract unless synthesis deliberately expands it.** `prep/input-source-select` idempotence is settled. Claude's "every leaf short-circuits unless reset/force_replay" idea is attractive, but it creates a broader replay protocol that planning did not settle. For this issue, the implementation plan should require the settled idempotence for input-source selection and require other leaves to be deterministic on re-run; a full replay/force protocol can be deferred unless the host skill already has one.

Net: merge Claude's host-skill wiring correction with Codex's narrower execution stance. The implementation synthesis should no longer say "five files and stop." It should say "five prep leaves plus the smallest setup dispatcher needed to call them, registered/verified through the live meta-updater contract." Keep the mode-specific blockers mode-specific, especially the quota threshold. Keep new libraries/artifacts limited to the two that directly solve live execution ambiguity: URL normalization rules if shared by orchestrator and target-resolution, and Ahrefs export schema only after the real required columns are evidenced.

## Addendum Log

- 2026-04-29: Placeholder file created during issue scaffolding. Awaits planning synthesis.
- 2026-04-30: Codex independent implementation position written from `implementation/plan.md`, sibling `planning/plan.md`, and live repo context. Codex did not read `implementation/claude.md`. Main position: implementation synthesis must first replace the placeholder execution brief, then register five flat prep subroutines through `meta-update-skill-subroutines` with narrow verification and no downstream wiring.
- 2026-04-30: Codex rebuttal addendum written after reading Claude's independent implementation position only. Codex accepts Claude's host-skill wiring correction and is open to a narrow `phases/whole-skill-setup` wrapper, but asks synthesis to keep quota checks mode-specific, avoid broad dependency or replay-protocol additions, and require real evidence for CSV header schemas before execution.
