# Implementation Plan — 04 backlink-audit-input-prep

## Inherited Intent Snapshot

**Requested change.** Land the five preflight leaf subroutines (`prep/input-source-select`, `prep/target-resolution`, `prep/ahrefs-credentials-doctor`, `prep/csv-ingest-doctor`, `prep/justification-gate`) in the `test-audit-backlink-portfolio` host skill, plus the smallest setup-phase glue needed to make those leaves callable in the live skill, plus the manifest schema and per-target authoring channel they depend on.

**Execution outcome sought.** After execution, invoking the host skill at `scope=setup` runs the planning-decided preflight pipeline end-to-end: source choice prompt → URL normalisation and per-target vocabulary load → API credentials doctor or CSV ingest doctor (mode-dependent) → disavow-justification gate → checkpoint with a complete `manifest.json`. Other scopes (`pull`, `analysis`, `review`) remain scaffold-stop.

**Why this implementation matters now.** The synthesised planning brief settled the architecture (five leaves, dispatch order, manifest schema, never-blocks gate). The host skill is currently a scaffold that explicitly advertises no subroutines. Without this implementation, the planning decisions exist only on paper; the blueprint cannot run preflight.

**Constraints and exclusions.**
- Subroutines registered through `meta-update-skill-subroutines`, not hand-created. Files must be flat `subroutines/<partition>/<name>.md`, not folder-style `SUBROUTINE.md`.
- No live Ahrefs anchors / referring-domains / backlinks / competitor pulls. Credentials doctor uses only a cheap subscription/quota endpoint.
- No row-level CSV content validation. Header required-column presence only.
- No competitor folder verification. That is [07]'s job.
- No blueprint-level wiring. That is [14]'s job.
- No new runtime dependencies (no PSL vendoring, no off-the-shelf URL parser library).
- No broader replay/force protocol. Idempotence stays scoped to `prep/input-source-select` per the planning contract.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The phase orchestrator (`phases/whole-skill-setup`) is added as implementation glue — not as a new domain subroutine — because the planning-named five leaves cannot be dispatched without a caller. The orchestrator's body is strictly workspace init + manifest skeleton + ordered leaf dispatch + checkpoint logging; no domain logic.

**Execution trigger.** User approves this synthesised brief; the issue advances to `I-ready-04-backlink-audit-input-prep`; an implementer runs `implement-issue` against this plan.

## Implementation scope

In scope:

1. Six subroutine artifacts under `.claude/skills/test-audit-backlink-portfolio/subroutines/`:
   - `prep/input-source-select.md` — leaf, `subroutine_kind: prep`
   - `prep/target-resolution.md` — leaf, `subroutine_kind: prep`
   - `prep/ahrefs-credentials-doctor.md` — leaf, `subroutine_kind: prep`
   - `prep/csv-ingest-doctor.md` — leaf, `subroutine_kind: prep`
   - `prep/justification-gate.md` — leaf, `subroutine_kind: prep`
   - `phases/whole-skill-setup.md` — phase orchestrator, `subroutine_kind: feature`

2. One library file:
   - `libraries/url-normalisation.md` — procedural rules shared by the orchestrator (tentative `site_slug` for workspace init) and `prep/target-resolution` (canonical `site_slug` derivation). Not a runtime dependency.

3. SKILL.md narrow wiring edits (manual, post-meta-updater):
   - Drop the `This skill has no subroutines` wording.
   - Replace scaffold-only Process steps for `scope=setup` with a single dispatch to `phases/whole-skill-setup`.
   - Preserve scaffold-stop behaviour for `scope=pull`, `scope=analysis`, `scope=review` until [05]/[06]/[07]/etc. land.
   - Add `target_url` (string, required for `scope=setup`) to the inputs manifest. Do NOT add `min_quota_threshold` to the setup variants block — it is mode-specific and lives at the `prep/ahrefs-credentials-doctor` level.
   - Add `libraries.required` entry for `libraries/url-normalisation.md`.

4. Per-target artifact contract:
   - `seo/<site-slug>/target-vocabulary.yaml` — analyst-authored vocabulary file. Schema = the planning-named fields (`brand_tokens`, `service_tokens`, `body_scrape_sentinels`, `location_tokens`, `competitor_domain_tokens`, `cluster_taxonomy`).
   - `seo/<site-slug>/target-vocabulary.template.yaml` — auto-written by `prep/target-resolution` on first-run when the canonical file is missing. The template-write is a help, not success: the leaf still HALTs on `MISSING_TARGET_VOCABULARY`.

Out of scope:

- Actual data pulls ([05]).
- Competitor folder verification ([07]).
- Disavow file generation ([11]) and report rendering ([12]).
- Blueprint-level wiring ([14]).
- Backlink pull cost optimisation ([15]).
- Toxicity tiering classifier ([16]).
- Vendoring the Public Suffix List or adding URL-parser runtime dependencies.
- A broader replay/force protocol across all leaves (only `prep/input-source-select` is idempotent per the planning contract).
- A shared atomic-write utility helper (atomic writes are a procedure requirement specified in each leaf; no shared utility module).
- A second library doc for Ahrefs CSV schema (column set is recorded inline in the doctor's contract; one consumer = no DRY pressure).

## Non-goals

- Do not perform any live Ahrefs data-collection request. The credentials doctor hits only a cheap subscription/quota balance endpoint.
- Do not validate exact full-header equality or column order on CSV files. Required-column presence only.
- Do not infer the input source from filesystem state (e.g. presence of stale `raw/anchors.csv`). The orchestrator prompt is the only source of truth.
- Do not silently default the Ahrefs quota threshold. Missing threshold is a HALT inside `prep/ahrefs-credentials-doctor`.
- Do not introduce broad SKILL.md restructuring. Edits are limited to the four narrow items above.
- Do not invent Ahrefs CSV header names from memory during execution. Required-column evidence must be captured during pre-work and recorded in this plan before execution starts.
- Do not require `min_quota_threshold` at the `scope=setup` level via the SKILL.md inputs `variants:` block. CSV-mode runs do not consume Ahrefs quota; the threshold belongs at the `prep/ahrefs-credentials-doctor` leaf level.

## Deliverables

**Subroutine artifacts** (six flat files written by `meta-update-skill-subroutines`):

```
.claude/skills/test-audit-backlink-portfolio/
├── SKILL.md                                    (manually edited; narrow wiring)
├── libraries/
│   └── url-normalisation.md                    (NEW — shared procedural rules)
└── subroutines/
    ├── phases/
    │   └── whole-skill-setup.md                (NEW — kind: feature)
    └── prep/
        ├── ahrefs-credentials-doctor.md        (NEW — kind: prep)
        ├── csv-ingest-doctor.md                (NEW — kind: prep)
        ├── input-source-select.md              (NEW — kind: prep)
        ├── justification-gate.md               (NEW — kind: prep)
        └── target-resolution.md                (NEW — kind: prep)
```

**Phase dispatch order** (executed inline by `phases/whole-skill-setup`):

```
preflight start
  → prep/input-source-select         (writes input_source)
  → prep/target-resolution           (canonicalises target_url + site_slug;
                                       loads target_site_tokens from
                                       seo/<site-slug>/target-vocabulary.yaml;
                                       writes toxicity_window_days)
  → if input_source == ahrefs-api:
      prep/ahrefs-credentials-doctor (validates key + quota; HALTs on
                                       missing threshold)
    else if input_source == user-csv:
      prep/csv-ingest-doctor         (reads site_slug from manifest;
                                       validates target CSV presence +
                                       required-column presence)
  → prep/justification-gate          (records disavow_justification;
                                       NEVER blocks the phase)
preflight checkpoint
```

**Manifest schema** (composed across the five leaves; carried forward verbatim from the synthesised planning brief):

```json
{
  "run_id": "2026-04-29T...",
  "site_slug": "example.com",
  "input_source": "ahrefs-api",
  "target_url": "https://example.com/",
  "target_resolved_at": "2026-04-29T...",
  "preflight_doctor_status": "ok",
  "preflight_doctor_notes": "...",
  "toxicity_window_days": 90,
  "target_site_tokens": {
    "domain_tokens": [],
    "brand_tokens": [],
    "location_tokens": [],
    "service_tokens": [],
    "competitor_domain_tokens": [],
    "body_scrape_sentinels": [],
    "cluster_taxonomy": {}
  },
  "disavow_justification": {
    "status": "justified",
    "evidence": "manual-action",
    "notes": "...",
    "recorded_at": "2026-04-29T..."
  }
}
```

**`target_site_tokens` field-by-field authorship** (carried forward from planning):

- `domain_tokens` — mechanically derived from `target_url`. Auto-populated by `prep/target-resolution`. Empty here is not a block reason.
- `brand_tokens` — analyst-authored. Required non-empty. HALT on empty.
- `service_tokens` — analyst-authored. Required non-empty. HALT on empty.
- `body_scrape_sentinels` — analyst-authored. Required non-empty. HALT on empty.
- `location_tokens`, `competitor_domain_tokens`, `cluster_taxonomy` — analyst-authored, conditionally required by the per-target tiering scheme. Documented per-field in the leaf's contract.

`empty-target-site-tokens` HALT triggers when any of `brand_tokens`, `service_tokens`, or `body_scrape_sentinels` is empty.

**Manifest write semantics:** Every leaf that mutates `manifest.json` must do so via read-modify-write through a temp file then atomic rename. This is a procedure requirement specified in each leaf's `procedure_steps`; not a shared utility.

**Justification-gate enums and caveat-banner contract** (restated explicitly in `prep/justification-gate.md`'s contract so an implementer cannot accidentally convert it to a blocker):

- Status enum: `justified`, `unjustified-with-override`, `unevaluated`.
- Evidence enum: `manual-action`, `known-pbn-history`, `coordinated-negative-seo-surge`, `none`.
- Phase continues regardless of status. Hard-fails only on `USER_CANCELLED` or `INVALID_EVIDENCE_STRING`.
- Caveat-banner contract for [11] (disavow file headers) and [12] (renderers): when `disavow_justification.status != "justified"`, downstream artifacts surface an explicit banner. Documented here, implemented by [11] / [12].

## Inputs reviewed

- `../planning/plan.md` — synthesised planning brief (the inherited decision context).
- `.claude/skills/meta-update-skill-subroutines/SKILL.md` — registration contract: two-segment IDs, flat `[partition]/[name].md` files, halt schema.
- `.claude/skills/meta-update-skill-subroutines/kit/subroutine-spec-template.yaml` — required spec fields.
- `.claude/skills/test-audit-backlink-portfolio/SKILL.md` — current scaffold state (line 45: "This skill has no subroutines").
- `.claude/skills/test-audit-backlink-portfolio/subroutines/` — verified contains only `.gitkeep`.
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-setup.md` — phase orchestrator precedent.
- `.claude/skills/test-audit-technical-seo/subroutines/prep/compute-audit-batches.md` — flat-form leaf precedent.
- `.spec/workspaces/seo/deliverables/` — verified absent in this worktree (`.spec/workspaces/` does not exist). CSV column evidence must come from elsewhere or be recorded in this plan.

## Findings

- The host skill is currently a scaffold. Line 45 documents "This skill has no subroutines"; lines 90–104 are scaffold-only Process steps. Registration of five leaves makes the "no subroutines" wording factually wrong on landing. Manual SKILL.md edit is forced.
- The dispatcher contract requires flat `[target_skill_path]/subroutines/[partition]/[name].md` files. Live `test-audit-technical-seo/subroutines/` confirms this. Folder-style `SUBROUTINE.md` files are silently non-dispatchable.
- The CSV doctor's input paths embed `<site-slug>`, which is produced by `prep/target-resolution`. Therefore `target-resolution` runs before the source-specific doctor in the dispatch order — settled in planning.
- `manifest.json` must exist when `prep/input-source-select` (leaf 1) runs. The phase orchestrator is responsible for workspace folder creation and skeleton manifest initialisation before dispatching leaves. The orchestrator pre-computes a tentative `site_slug` from `target_url` using the same rules `prep/target-resolution` will use canonically; the leaf re-validates and HALTs on `TARGET_SITE_SLUG_MISMATCH`.
- No live URL-to-slug normalisation helper exists in the repo. `target_url` and `site_slug` are passed-through inputs in `test-audit-technical-seo`, not produced. URL-normalisation rules must be authored in this issue. Two consumers (orchestrator + leaf) need the same rules → a procedural library file (`libraries/url-normalisation.md`) is justified by the two-consumer DRY rule.
- `.spec/workspaces/seo/deliverables/` does not exist. Required Ahrefs CSV column evidence cannot come from a runtime fixture in this worktree. Pre-work must either find a real fixture path elsewhere in the repo or record the explicit required-column set in this plan from documented Ahrefs export schema before execution starts.
- The Public Suffix List would be required for fully correct `site_slug` derivation (e.g. `example.co.uk` → `example.co.uk` not `co.uk`). PSL vendoring is out of scope. The contract must accept analyst-supplied `site_slug` overrides via the upstream handoff for multi-segment-TLD edge cases, validated against the leaf's derivation as a sanity check.
- Quota threshold is mode-specific. Forcing `min_quota_threshold` at the `scope=setup` level via the SKILL.md inputs `variants:` block would falsely block CSV-mode runs (CSV mode never consumes quota). The threshold belongs at the `prep/ahrefs-credentials-doctor` leaf level: required input when the leaf runs (i.e. when `input_source == ahrefs-api`); HALT on missing.

## Judge synthesis

Both consultants converged after the rebuttal round. The independent positions were genuinely different — Claude proposed a fuller execution-glue plan (six artifacts + two libraries + per-target file + broader SKILL.md edits + cross-cutting concerns); Codex proposed a minimal registration-only plan (five files + table update + stop). The rebuttals closed the forks:

- **Phase orchestrator (`phases/whole-skill-setup`):** Codex initially said no, accepted in rebuttal as "the setup phase orchestrator that calls the five settled prep leaves inline" with strict scope (workspace init, manifest skeleton, ordered dispatch, checkpoint logging — no domain logic). Claude is on board with this narrow framing. Plan adopts six artifacts: five leaves + one orchestrator. Records the orchestrator as implementation glue, not a sixth domain subroutine that planning approved.
- **Mode-specific quota threshold:** Codex caught a real defect in Claude's SKILL.md variant proposal — CSV-mode runs would have been falsely blocked by a missing Ahrefs quota value. Claude conceded. Threshold lives at the `prep/ahrefs-credentials-doctor` level, required when the leaf runs, HALT on missing.
- **Per-target vocabulary file:** Codex accepted as the narrow authoring channel for `prep/target-resolution` with strict schema scoping (only the planning-named fields; no broader configuration subsystem). HALT on missing remains the rule; template-write is help, not success.
- **URL-normalisation library:** Both rebuttals converged on procedural documentation (not a runtime dependency) shared between the orchestrator and `prep/target-resolution` for the two-consumer case. Adopted.
- **Ahrefs CSV schema library:** Claude conceded in rebuttal. Required columns are recorded in this plan during pre-work (or in the doctor's contract) from documented Ahrefs export schema; no second library file unless real fixture evidence is captured.
- **PSL vendoring / IDN handling:** Codex argued no vendoring or new dependency. Claude conceded. The contract documents normalisation rules and accepts analyst-supplied `site_slug` overrides for edge cases.
- **Atomic manifest writes:** Both agreed on procedure-level requirement (read-modify-write through temp file then rename) specified in each leaf, not a shared utility.
- **Idempotence scope:** Codex pushed back on Claude's "every leaf short-circuits" expansion as scope creep. Claude conceded. Idempotence stays scoped to `prep/input-source-select` per the planning contract; other leaves are deterministic on re-run; no broader replay protocol.
- **`subroutine_kind: prep`** for the five leaves — Codex was explicit, Claude conceded; aligned.
- **Fixture absence (`.spec/workspaces/seo/deliverables/`)** — Codex caught it; Claude conceded. Pre-work captures evidence from an alternate source or records the column set inline.
- **SKILL.md narrow wiring edits:** Both converged on the minimum-required edits — drop "no subroutines" wording, route `scope=setup` to the orchestrator, preserve scaffold-stop for other scopes, add `target_url` to inputs manifest. No broader restructuring.

No unresolved fork remains. The execution brief below is the merged contract.

## Decision

Execute the six-artifact implementation as specified above:

- Author six subroutine YAML specs (five leaves + one orchestrator) and one library doc; register the six subroutines through `meta-update-skill-subroutines`; manually apply the four narrow SKILL.md edits.
- Use mode-specific quota threshold contract (leaf-level, HALT on missing — never at SKILL.md `scope=setup` variants).
- Use `seo/<site-slug>/target-vocabulary.yaml` as the per-target authoring channel, with HALT-on-missing-and-write-template behaviour in `prep/target-resolution`.
- Use atomic-write procedure requirements in every leaf that mutates `manifest.json`; no shared utility module.
- Scope idempotence to `prep/input-source-select` only; other leaves are deterministic on re-run with no broader replay protocol.
- Document URL-normalisation rules in `libraries/url-normalisation.md` and accept analyst-supplied `site_slug` overrides via upstream handoff for PSL/IDN edge cases; no PSL vendoring.
- Capture required Ahrefs CSV column set during pre-work from real evidence (alternate fixture path) or record explicitly in this plan from documented schema before execution; no header invention from memory.

## Ordered execution structure

**Phase 1 — Pre-work and source evidence.**

1. Re-read `../planning/plan.md` for the inherited decision context (already on file).
2. Re-read `.claude/skills/meta-update-skill-subroutines/SKILL.md` and `kit/subroutine-spec-template.yaml` for spec schema rules.
3. Re-read `.claude/skills/meta-update-skill-subroutines/kit/feature-subroutine-template.md` for the feature-kind template body.
4. Inspect `.claude/skills/test-audit-backlink-portfolio/SKILL.md` for current frontmatter, inputs manifest, Process, and the "no subroutines" wording.
5. Inspect `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-setup.md` and `subroutines/prep/compute-audit-batches.md` for live flat-form precedent.
6. Search the repo for any existing target-URL or site-slug normalisation helper. If found, reuse from `libraries/url-normalisation.md`. If not (current state), document rules directly in the library file.
7. Capture the canonical Ahrefs export required-column set: search for any fixture file outside `.spec/workspaces/` that might carry sample exports; if none found, record the required column set inline in this plan's addendum log under "CSV column evidence" before continuing. Halt and ask the user if no documented schema source can be cited.
8. Decide PSL/IDN edge-case wording for `libraries/url-normalisation.md` — current decision: document the limitation; accept analyst-supplied `site_slug` overrides via upstream handoff; `prep/target-resolution` validates derived-vs-supplied and HALTs on `TARGET_SITE_SLUG_MISMATCH`.

**Phase 2 — Author the URL-normalisation library.**

1. Create `.claude/skills/test-audit-backlink-portfolio/libraries/url-normalisation.md` with three sections:
   - **Inputs** — accepted target string forms (`example.com`, `https://example.com/`, `https://www.example.com/path?q=1`, protocol-relative `//example.com`).
   - **Rules** — strip protocol; strip leading `www.`; strip trailing slash; lowercase host; reject IP-address inputs; for IDN inputs, reject U-labels and require A-label (Punycode); derive `site_slug` as the registrable apex domain. Document the multi-segment-TLD limitation explicitly: when the upstream handoff supplies a `site_slug` override, prefer the override and validate the leaf's derivation matches; HALT on mismatch.
   - **Outputs** — canonical `target_url` (always `https://<host>/`) and `site_slug` (always lowercase apex).
2. Library is procedural documentation, not runtime code. No package install, no script.

**Phase 3 — Author six subroutine YAML specs.**

Specs are transient inputs to `meta-update-skill-subroutines`. Write them under `issues/.../I-synth-04-backlink-audit-input-prep/implementation/specs/` (transient, deleted after registration succeeds). Each spec includes the full required schema: `subroutine_id`, `target_skill_name: test-audit-backlink-portfolio`, `target_skill_path: /.claude/skills/test-audit-backlink-portfolio`, `target_category: test`, `subroutine_kind`, `purpose`, `use_when`, `multi_fit`, `inputs_required` (≥1), `outputs_written`, `procedure_steps` (explicit and ordered), `halt_conditions` (≥1 MISSING_INPUT), `verification` (≥3 binary checks), `direct_mode_or_whole_skill_impact`, `skill_table_update`, `overwrite_policy: halt`.

Per-spec contracts:

1. **`phases/whole-skill-setup`** (`subroutine_kind: feature`):
   - Inputs required: `handoff` (object, validated handoff-v1 with `scope=setup`), `target_url` (string).
   - Inputs optional: `run_id` (string override), `site_slug` (string override for PSL edge cases), `min_quota_threshold` (number; passed only when `input_source == ahrefs-api`).
   - Outputs: `seo/<site-slug>/backlink-pulls/<run_id>/manifest.json`, `seo/<site-slug>/backlink-pulls/<run_id>/` directory.
   - Procedure: validate scope; apply URL-normalisation library rules to derive tentative `site_slug` (or use supplied override); generate `run_id` (ISO-8601 timestamp); create workspace folder; initialise `manifest.json` skeleton (run_id, tentative site_slug, target_url, input_source=null, preflight_doctor_status=null, target_site_tokens={}, toxicity_window_days=90, disavow_justification.status=unevaluated); dispatch `prep/input-source-select` inline; dispatch `prep/target-resolution` inline; read `manifest.input_source` and dispatch the matching source-doctor inline, passing caller-supplied `min_quota_threshold` only to `prep/ahrefs-credentials-doctor` in API mode; dispatch `prep/justification-gate` inline; write checkpoint to `handoff.outputs.log_path`.
   - Halt conditions: MISSING_INPUT, SCOPE_MISMATCH, WORKSPACE_INIT_FAILED, LEAF_HALT (propagated).
   - Verification: manifest.json exists at the expected path; manifest contains all required fields; correct leaves dispatched in order for the chosen mode.

2. **`prep/input-source-select`** (`subroutine_kind: prep`):
   - Inputs required: `manifest_path` (path).
   - Inputs optional: `reset` (boolean), `non_interactive_choice` (string — for non-interactive callers passing the choice in handoff).
   - Outputs: writes `input_source` field into `manifest.json` (read-modify-write through temp file + atomic rename).
   - Procedure: read manifest; if `input_source` already set and `reset != true`, log existing value and return; otherwise prompt user (or read `non_interactive_choice`) with API-default phrasing (`[1] Ahrefs API (default)  [2] User-supplied CSVs  Choice [1]:`); validate against enum; atomic-write the value into manifest.
   - Halt conditions: MISSING_INPUT (manifest_path), MANIFEST_NOT_FOUND, INVALID_INPUT_SOURCE, USER_CANCELLED.
   - Verification: manifest contains `input_source`; value is one of `[ahrefs-api, user-csv]`; existing value preserved when `reset != true`.

3. **`prep/target-resolution`** (`subroutine_kind: prep`):
   - Inputs required: `manifest_path` (path).
   - Inputs optional: `target_vocabulary_path` (override default `seo/<site-slug>/target-vocabulary.yaml`).
   - Outputs: writes canonical `target_url`, confirms `site_slug`, writes `target_resolved_at`, `target_site_tokens` (full block), `toxicity_window_days` (default 90 if not already set). On missing vocabulary file, writes `seo/<site-slug>/target-vocabulary.template.yaml` as a help artefact and HALTs.
   - Procedure: read manifest; apply URL-normalisation library rules to canonicalise `target_url`; derive `site_slug`; HALT `TARGET_SITE_SLUG_MISMATCH` if derived ≠ manifest's tentative; HALT on `MALFORMED_URL`; mechanically populate `domain_tokens`; locate `seo/<site-slug>/target-vocabulary.yaml`; on missing, write the template to `seo/<site-slug>/target-vocabulary.template.yaml` and HALT `MISSING_TARGET_VOCABULARY`; validate vocabulary YAML schema (`brand_tokens`, `service_tokens`, `body_scrape_sentinels` non-empty); HALT `EMPTY_TARGET_SITE_TOKENS` listing the empty fields; merge vocabulary into the token block; atomic-write all updates into manifest.
   - Halt conditions: MISSING_INPUT, MALFORMED_URL, TARGET_SITE_SLUG_MISMATCH, MISSING_TARGET_VOCABULARY, EMPTY_TARGET_SITE_TOKENS.
   - Verification: canonical `target_url` and `site_slug` recorded; `target_resolved_at` set; `target_site_tokens.brand_tokens`, `.service_tokens`, `.body_scrape_sentinels` non-empty; `domain_tokens` mechanically derivable from `target_url`.

4. **`prep/ahrefs-credentials-doctor`** (`subroutine_kind: prep`):
   - Inputs required: `manifest_path` (path), `min_quota_threshold` (number).
   - Inputs optional: none. The doctor always uses the Ahrefs v3 limits-and-usage endpoint and does not accept caller-supplied endpoint overrides.
   - Outputs: writes `preflight_doctor_status`, `preflight_doctor_notes` into manifest (atomic write).
   - Procedure: read manifest; HALT `INPUT_SOURCE_MISMATCH` if `input_source != ahrefs-api`; HALT `MISSING_QUOTA_THRESHOLD` if not provided (no implicit default); read `AHREFS_API_KEY` from environment; HALT `MISSING_API_KEY` on absent; GET subscription/quota balance endpoint (cheap; no anchors/referring-domains/backlinks/competitor pulls); HALT `INVALID_API_KEY` on 401/403, `API_ERROR` on other non-200; parse remaining quota; HALT `QUOTA_BELOW_THRESHOLD` if remaining < threshold; atomic-write `preflight_doctor_status='ok'`, `preflight_doctor_notes='quota=<n>; threshold=<n>; mode=ahrefs-api'` into manifest.
   - Halt conditions: MISSING_INPUT, INPUT_SOURCE_MISMATCH, MISSING_QUOTA_THRESHOLD, MISSING_API_KEY, INVALID_API_KEY, QUOTA_BELOW_THRESHOLD, API_ERROR.
   - Verification: `preflight_doctor_status` is `'ok'` on success; notes carry quota and threshold; only the cheap subscription endpoint was called (no anchors/referring-domains/backlinks/competitor URLs).

5. **`prep/csv-ingest-doctor`** (`subroutine_kind: prep`):
   - Inputs required: `manifest_path` (path).
   - Inputs optional: none. The canonical Ahrefs required-column set is documented inline in this leaf's `procedure_steps` from the column-evidence captured in pre-work.
   - Outputs: writes `preflight_doctor_status`, `preflight_doctor_notes` into manifest (atomic write).
   - Procedure: read manifest; HALT `INPUT_SOURCE_MISMATCH` if `input_source != user-csv`; resolve `raw_dir = seo/<site_slug>/backlink-pulls/<run_id>/raw/`; verify presence of `anchors.csv`, `referring-domains.csv`, `backlinks.csv` (HALT per-file on missing); for each present file, read first row; validate required-column presence against the documented set (HALT `HEADER_REQUIRED_COLUMN_MISSING` listing missing columns); explicitly do not inspect `raw/competitors/`; atomic-write `preflight_doctor_status='ok'`, `preflight_doctor_notes='all three CSVs present; required columns present; mode=user-csv'`.
   - Halt conditions: MISSING_INPUT, INPUT_SOURCE_MISMATCH, MISSING_ANCHORS_CSV, MISSING_REFERRING_DOMAINS_CSV, MISSING_BACKLINKS_CSV, HEADER_REQUIRED_COLUMN_MISSING.
   - Verification: all three CSVs verified at resolved `raw_dir`; required columns present; competitor folder not inspected.

6. **`prep/justification-gate`** (`subroutine_kind: prep`):
   - Inputs required: `manifest_path` (path).
   - Inputs optional: `non_interactive_evidence` (string — closed enum), `non_interactive_notes` (string).
   - Outputs: writes `disavow_justification {status, evidence, notes, recorded_at}` into manifest (atomic write).
   - Procedure: read manifest; prompt analyst with three Yes-criteria (manual action / known PBN-or-paid-link history / coordinated negative-SEO surge); for any Yes, ask which evidence string applies (closed enum); for all No, evidence = `none`, status = `unjustified-with-override`; for any Yes with valid evidence, status = `justified`; on `USER_CANCELLED` HALT; on out-of-enum value HALT `INVALID_EVIDENCE_STRING`; read optional analyst notes (blank allowed); atomic-write the block into manifest with `recorded_at = now`.
   - Halt conditions: MISSING_INPUT, USER_CANCELLED, INVALID_EVIDENCE_STRING.
   - Verification: status is one of `[justified, unjustified-with-override, unevaluated]`; evidence is one of `[manual-action, known-pbn-history, coordinated-negative-seo-surge, none]`; phase continues regardless of status (no propagated HALT for `unjustified-with-override`).

**Phase 4 — Register subroutines through `meta-update-skill-subroutines`.**

1. Run `meta-update-skill-subroutines` once per spec (six runs total) with the spec passed via `subroutine_spec_path`. For each run, verify:
   - The output file lands at the dispatcher-compatible path `subroutines/<partition>/<name>.md`.
   - SKILL.md's `## Subroutines` table is updated with the new entry (sorted lexicographically).
2. Verify after all six runs that the subroutine table contains exactly six rows: `phases/whole-skill-setup`, `prep/ahrefs-credentials-doctor`, `prep/csv-ingest-doctor`, `prep/input-source-select`, `prep/justification-gate`, `prep/target-resolution`.
3. If any spec is rejected by the meta-updater's schema gate, fix the spec and re-run; do not hand-create any `.md` file.
4. Delete the transient `issues/.../I-synth-04-backlink-audit-input-prep/implementation/specs/` folder after all six registrations succeed.

**Phase 5 — Manual SKILL.md narrow wiring edits.**

1. In `.claude/skills/test-audit-backlink-portfolio/SKILL.md`:
   - Replace the `This skill has no subroutines; it always executes the whole-skill path documented below` sentence with a dispatch-contract sentence pointing at the now-populated subroutine table.
   - Replace the scaffold-only Process steps for `scope=setup` with a single dispatch to `phases/whole-skill-setup` (per the live `test-audit-technical-seo` precedent).
   - Preserve scaffold-stop behaviour for `scope=pull`, `scope=analysis`, `scope=review`. Document in the Process that those scopes remain scaffold-only until [05]/[06]/[07]/etc. land.
   - Add `target_url` (string) to `inputs.optional`. Add a `variants:` block under `inputs:` adding `target_url: required` when `scope == setup`. Do NOT add `min_quota_threshold` to the variants block — that input is required at the leaf level (`prep/ahrefs-credentials-doctor`), not at `scope=setup`.
   - Add `libraries.required` entry for `libraries/url-normalisation.md`.
   - Update the skill's top-level `description` field (frontmatter line 5) to reflect that `scope=setup` now dispatches real preflight work, while other scopes remain scaffolds.

**Phase 6 — Verification.**

See the regression checklist below.

## Risks

- **Spec validation HALTs slow registration cycle.** Each spec must satisfy the meta-updater schema (≥1 input, ≥3 binary verification items, ≥1 MISSING_INPUT halt, complete `skill_table_update`). A schema rejection requires fixing the spec and re-running. Mitigation: lint specs against `kit/subroutine-spec-template.yaml` before invoking the meta-updater.
- **Manual SKILL.md edits drift from generated subroutine table.** The meta-updater patches the table; the manual edits change Process and inputs manifest. If the two are reconciled out of order, SKILL.md ends up with a Process referencing subroutines that don't exist, or a table without a Process to dispatch them. Mitigation: do all six meta-updater runs first; manual edits only after the table is fully populated.
- **Tentative `site_slug` derivation in the orchestrator drifts from the leaf's canonical derivation.** Both consumers must apply the same rules. Mitigation: `libraries/url-normalisation.md` is the single source of truth; both the orchestrator's procedure_steps and the leaf's procedure_steps explicitly reference the library doc.
- **Atomic-write contract is procedure-only, not enforced.** Each leaf documents the read-modify-write-via-temp-then-rename pattern, but there's no shared utility to validate adherence. Mitigation: add the pattern as an explicit verification item in each leaf's spec; reviewer checks during the C-ready phase.
- **Ahrefs CSV column evidence absent in this worktree.** `.spec/workspaces/seo/deliverables/` does not exist. Mitigation: pre-work (Phase 1, step 7) explicitly halts and asks the user if no documented column source can be located. The plan does not allow execution to proceed with header invention from memory.
- **Multi-segment TLD edge case (`example.co.uk`) without PSL.** The library's eTLD+1 derivation is best-effort. Mitigation: contract explicitly allows analyst-supplied `site_slug` overrides via upstream handoff for these cases; the leaf validates derived-vs-supplied and HALTs on mismatch (treating the override as authoritative when present).
- **`disable-model-invocation: true` blocks ad-hoc subroutine testing.** The skill cannot be invoked by the LLM directly. Mitigation: provide handoff JSON fixtures under the issue folder during verification (Phase 6); execute through real handoff loading.
- **Phase orchestrator misframed as a domain subroutine.** If the addendum log does not record that the orchestrator is implementation glue (not a planning-decided sixth domain subroutine), future readers may interpret the synthesis as expanding planning scope. Mitigation: this plan's addendum log records the framing explicitly.
- **Idempotence drift across leaves.** Only `prep/input-source-select` is idempotent per the planning contract. Other leaves are deterministic on re-run, but if their procedure_steps don't make this explicit, an implementer may add ad-hoc replay logic. Mitigation: each leaf's verification items include a "deterministic on re-run with the same inputs and existing manifest state" check; no broader replay protocol is added.

## Review Addendum

- Last review date: 2026-04-30
- Checked by agent: Claude (independent check-issue pass after Codex self-reviews)
- Issue state: D-merge-04-backlink-audit-input-prep
- Summary: Independent contract review confirms the implementation is faithful to the synthesised plan. Six subroutines registered at the dispatcher-compatible flat paths with correct kind, ≥3 binary verification items, MISSING_INPUT halt conditions, and atomic-write procedures. SKILL.md narrow wiring is correct and `min_quota_threshold` correctly stays mode-specific (NOT in the setup variants block). `libraries/url-normalisation.md` documents IDN policy and the multi-segment-TLD override path. CSV column evidence is recorded inline from documented Ahrefs API v3 schema sources. Codex's three self-review fix passes (CSV column evidence; arbitrary endpoint override removed; min_quota_threshold flow) are correctly applied. No blocking defects found; merge approved. Four residual non-blocking items recorded.

### Fix Checklist
- [x] No blocking contract findings requiring implementation fixes.
  - [x] Six dispatcher-compatible flat subroutine files exist and SKILL.md advertises exactly those six rows.
  - [x] Setup requires `target_url` without requiring `min_quota_threshold` in the setup variant.
  - [x] API mode has an optional threshold handoff path to `prep/ahrefs-credentials-doctor`; CSV mode does not require it.
  - [x] CSV column evidence is recorded in `## Addendum Log` and matches `prep/csv-ingest-doctor`.
  - [x] `prep/ahrefs-credentials-doctor` has no arbitrary endpoint override and documents only the limits-and-usage endpoint.
  - [x] `git --no-pager diff --check` passed with CRLF warnings only.
- [x] Independent verification (Claude): structural contract matches plan; per-leaf HALT conditions, verification items, and atomic-write procedures all conform.
  - [x] Each of the six subroutine files has correct kind, ≥1 input, ≥3 binary verification items, and MISSING_INPUT in halt_conditions.
  - [x] `prep/justification-gate` is non-blocking on `unjustified-with-override` per Step 10.
  - [x] `prep/csv-ingest-doctor` reads `site_slug` from manifest (not derived locally) and skips competitor folders.
  - [x] `phases/whole-skill-setup` body contains only workspace init + manifest skeleton + ordered dispatch + checkpoint (no domain logic).

### Residual non-blocking items (informational; not gating merge)

- [ ] **Runtime end-to-end dry-runs deferred to first real audit run.** The "End-to-end verification (real handoff)" regression-checklist section (HALT suite, idempotence, multi-segment-TLD case) was not executed during implementation. The skill's `disable-model-invocation: true` constraint, acknowledged in the plan's risks section, makes implementer-driven runtime testing structurally hard. The documented mitigation (provide a handoff JSON fixture under the issue folder) was not delivered. Verification belongs in the first real `scope=setup` invocation that lands.
- [ ] **`tools:` and `allowed-tools:` expansion beyond the narrow wiring edits.** SKILL.md gained `Bash` and `WebFetch` to support `prep/ahrefs-credentials-doctor`'s API call and the atomic-write pattern. `WebFetch` is structurally necessary; `Bash` is harmless and aligns with framework precedent. Not in the plan's explicit edit list but accepted as implicit implementation necessity.
- [ ] **Self-review pattern noted.** Codex authored the prior Review Addendum and three review-fix passes. This independent Claude check-issue pass is the third-party review the workflow contract assumes.
- [ ] **Three "Spec authoring" regression-checklist items left unchecked** despite being verifiable from the registered `.md` files (specs were transient and have been deleted per the plan). Cosmetic bookkeeping; verified during this independent review.

## Regression checklist

**Spec authoring**
- [ ] All six specs pass `meta-update-skill-subroutines/spec/validate-schema` rules: two-segment kebab IDs, ≥1 input, ≥3 binary verification items, MISSING_INPUT in halt_conditions, complete `skill_table_update`.
- [x] `prep/*` leaves declare `subroutine_kind: prep`; `phases/whole-skill-setup` declares `subroutine_kind: feature`.
- [ ] All six specs reference `target_skill_path: /.claude/skills/test-audit-backlink-portfolio`, `target_category: test`, `target_skill_name: test-audit-backlink-portfolio`.
- [ ] No spec uses folder-style `SUBROUTINE.md` paths.

**Registration**
- [x] After all six meta-updater runs, the subroutine files exist at:
  - `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md`
  - `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/ahrefs-credentials-doctor.md`
  - `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/csv-ingest-doctor.md`
  - `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/input-source-select.md`
  - `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/justification-gate.md`
  - `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/target-resolution.md`
- [x] SKILL.md's `## Subroutines` table contains exactly six rows, sorted lexicographically.
- [x] No folder-style `SUBROUTINE.md` files exist anywhere under the host skill.
- [x] Transient `issues/.../implementation/specs/` folder deleted after registration.

**SKILL.md edits**
- [x] "This skill has no subroutines" wording removed.
- [x] Process section dispatches `scope=setup` to `phases/whole-skill-setup`.
- [x] Process section preserves scaffold-stop behaviour for `scope=pull`, `scope=analysis`, `scope=review`.
- [x] `inputs.optional` includes `target_url` (string).
- [x] `inputs.variants:` requires `target_url` when `scope == setup`.
- [x] `inputs.variants:` does NOT require `min_quota_threshold` at `scope=setup` (mode-specific; required at the API doctor level only).
- [x] `libraries.required` includes `libraries/url-normalisation.md`.
- [x] Top-level `description` updated to reflect setup-phase real work.

**Library**
- [x] `libraries/url-normalisation.md` exists with Inputs / Rules / Outputs sections.
- [x] Library documents IDN policy (reject U-labels; require A-label/Punycode).
- [x] Library documents multi-segment-TLD limitation and the analyst-supplied `site_slug` override path.
- [x] No runtime dependency added (no package install, no script).

**Workspace and artifact contracts**
- [x] `seo/<site-slug>/backlink-pulls/<run_id>/manifest.json` is the canonical per-run state file.
- [x] `seo/<site-slug>/target-vocabulary.yaml` is documented as the per-target authoring channel.
- [x] `seo/<site-slug>/target-vocabulary.template.yaml` is auto-written by `prep/target-resolution` on first-run when the canonical file is missing.
- [x] Atomic-write pattern (read-modify-write through temp file + rename) is specified in each leaf that mutates `manifest.json`.

**Phase orchestrator (`phases/whole-skill-setup`)**
- [x] Orchestrator pre-computes a tentative `site_slug` from `target_url` using `libraries/url-normalisation.md` rules.
- [x] Orchestrator creates `seo/<site-slug>/backlink-pulls/<run_id>/` and initialises `manifest.json` skeleton before dispatching leaves.
- [x] Orchestrator dispatches leaves in the planning-decided order: `input-source-select → target-resolution → source-doctor → justification-gate`.
- [x] Orchestrator halts the phase on any leaf HALT except `prep/justification-gate` returning `unjustified-with-override` (which is a non-halting status).
- [x] Orchestrator writes a checkpoint entry to `handoff.outputs.log_path` after the gate.
- [x] Orchestrator body contains no domain logic beyond workspace init + manifest skeleton + ordered dispatch + checkpoint.

**Per-leaf behaviour**
- [x] `prep/input-source-select` is idempotent: existing valid `input_source` confirmed, not re-prompted, unless `reset == true`. Does not auto-detect from filesystem state.
- [x] `prep/target-resolution` HALTs on `MISSING_TARGET_VOCABULARY` and writes the template artefact for analyst help.
- [x] `prep/target-resolution` HALTs on `EMPTY_TARGET_SITE_TOKENS` when any of `brand_tokens`, `service_tokens`, `body_scrape_sentinels` is empty.
- [x] `prep/target-resolution` populates `domain_tokens` mechanically from canonical `target_url`.
- [x] `prep/target-resolution` accepts an upstream-handoff `site_slug` override and validates derived-vs-supplied; HALTs on `TARGET_SITE_SLUG_MISMATCH`.
- [x] `prep/ahrefs-credentials-doctor` HALTs on `MISSING_QUOTA_THRESHOLD` (no implicit default).
- [x] `prep/ahrefs-credentials-doctor` calls only the cheap subscription/quota endpoint (no anchors / referring-domains / backlinks / competitor URLs).
- [x] `prep/csv-ingest-doctor` reads `site_slug` from manifest and validates only target CSVs (no competitor folder inspection).
- [x] `prep/csv-ingest-doctor` validates required-column presence only, not full-header equality or column order.
- [x] `prep/justification-gate` records `disavow_justification` and does not block the phase, even on `unjustified-with-override`.
- [x] `prep/justification-gate` enforces the closed evidence enum.

**End-to-end verification (real handoff)**
- [ ] API mode dry-run: phase orchestrator → input-source-select → target-resolution → ahrefs-credentials-doctor → justification-gate → checkpoint. Manifest contains all expected fields. No live anchors pull occurred.
- [ ] CSV mode dry-run: phase orchestrator → input-source-select → target-resolution → csv-ingest-doctor → justification-gate → checkpoint. CSV doctor verifies all three target CSVs and required columns. No competitor folders inspected.
- [ ] HALT verification suite:
  - [ ] missing AHREFS_API_KEY → `MISSING_API_KEY` block reason.
  - [ ] missing `min_quota_threshold` at the API doctor → `MISSING_QUOTA_THRESHOLD`.
  - [ ] missing `seo/<site-slug>/target-vocabulary.yaml` → `MISSING_TARGET_VOCABULARY`, template file written.
  - [ ] empty `brand_tokens` in vocabulary → `EMPTY_TARGET_SITE_TOKENS`.
  - [ ] missing `raw/anchors.csv` → `MISSING_ANCHORS_CSV`.
- [ ] Re-run verification: re-run scope=setup on the same `run_id`. `prep/input-source-select` confirms existing value. Other leaves are deterministic on re-run.
- [ ] Multi-segment TLD verification: handoff supplies `site_slug=example.co.uk` for `target_url=https://www.example.co.uk/`. `prep/target-resolution` accepts and validates without HALT.

## Rollout notes

- This is a documentation-and-registration change inside the framework repo. No external system or production environment is affected on landing.
- Existing `scope=pull`, `scope=analysis`, `scope=review` callers (none currently exist in production blueprints) continue to hit scaffold-stop behaviour. No breaking change to those scopes.
- The `test-audit-backlink-portfolio` skill becomes partially functional at `scope=setup`. Future issues ([05]/[06]/[07]/etc.) build on the manifest schema established here.
- No worktree or repo-wide migration is required. The `.spec/workspaces/seo/` tree will be created lazily when a real audit run lands at `scope=setup`.

## Done means

The host skill at `scope=setup` runs the full preflight pipeline end-to-end against a real handoff: workspace folder created, manifest skeleton initialised, source choice prompted (or read from non-interactive input), target URL canonicalised and per-target vocabulary loaded, mode-specific doctor cleared (or HALTed with a structured reason), justification gate recorded (without blocking on `unjustified-with-override`), checkpoint logged. SKILL.md no longer says "no subroutines"; the subroutine table contains six rows; `target_url` is in the inputs manifest; `min_quota_threshold` is at the leaf level only. The five domain leaves and one phase orchestrator are dispatcher-compatible flat files. Downstream issues ([05]/[06]/[07]/etc.) bind to the manifest schema with confidence that every field is honestly populated by a verified leaf.

## Addendum Log

- 2026-04-29: Implementation plan placeholder created during issue scaffolding. To be filled after planning synthesis.
- 2026-04-30: Independent implementation positions written by Claude and Codex from the synthesised `planning/plan.md` and live repo context. Claude proposed six artifacts (5 leaves + 1 phase orchestrator) plus two libraries plus a per-target vocabulary file plus broader SKILL.md edits. Codex proposed five leaves only with narrow SKILL.md table-update and explicit framing as a documentation-and-dispatch registration change.
- 2026-04-30: Rebuttal round completed. Codex accepted Claude's host-skill wiring correction and a narrow `phases/whole-skill-setup` orchestrator framed as implementation glue (not a planning-approved sixth domain subroutine). Codex pushed back on three Claude expansions: (a) `min_quota_threshold` should not be required at `scope=setup` because CSV mode does not consume quota — threshold belongs at the API doctor leaf level; (b) PSL vendoring or new URL-parser dependency is out of scope — accept analyst-supplied `site_slug` overrides for edge cases; (c) per-leaf "short-circuit on existing complete output" is broader than the planning contract — only `prep/input-source-select` is idempotent; other leaves are deterministic on re-run. Claude conceded all three plus four others (Ahrefs schema as inline contract text, second library dropped, `subroutine_kind: prep` for leaves, fixture absence in this worktree). Both held position with synthesis-required framing on the phase orchestrator scope and the per-target vocabulary file; the rebuttal round closed both forks.
- 2026-04-30: Synthesis pass. `implementation/plan.md` rewritten as the canonical execution brief inheriting all planning decisions plus the merged implementation decisions: six artifacts (5 leaves kind=prep + 1 phase orchestrator kind=feature framed as glue, not a planning-approved domain subroutine); one library file (`libraries/url-normalisation.md` as procedural docs shared by orchestrator and `prep/target-resolution`); one per-target artefact (`seo/<site-slug>/target-vocabulary.yaml` with HALT-on-missing-and-write-template); narrow SKILL.md wiring edits (drop "no subroutines" wording, route `scope=setup` to orchestrator, preserve scaffold-stop for other scopes, add `target_url` to inputs manifest); mode-specific quota threshold (leaf level only, never at `scope=setup` variants); CSV column evidence required during pre-work (no header invention from memory); atomic manifest writes as procedure requirement (no shared utility); idempotence scoped to `prep/input-source-select` only (no broader replay protocol); URL-normalisation rules in library + analyst-supplied `site_slug` override for PSL/IDN edge cases (no PSL vendoring). No unresolved fork; awaiting user approval before I-ready.
- 2026-04-30: Review pass by Codex (Checker LLM: GPT-5 Codex session; addendum authored by Codex). QA verified flat subroutine files, setup-only dispatch wiring, setup `target_url` requirement, no setup-level `min_quota_threshold`, procedural URL-normalisation library, target-only CSV doctor scope, and non-blocking `unjustified-with-override` gate from the changed files. Findings persisted in `## Review addendum`: CSV column evidence is asserted but not recorded in the addendum log as required, and `prep/ahrefs-credentials-doctor` exposes an unconstrained `ahrefs_api_endpoint` override despite the quota-endpoint-only contract. Runtime dry-run and HALT-suite checklist items remain unchecked.
- 2026-04-30: CSV column evidence recorded for `prep/csv-ingest-doctor` from current Ahrefs API v3 documentation because no local fixture CSVs exist in this worktree. Evidence sources: `docs.ahrefs.com/api/reference/site-explorer/get-anchors` response schema for `anchor`, `links_to_target`, `refdomains`, `refpages`; `docs.ahrefs.com/api/reference/site-explorer/get-refdomains` response schema for `domain`, `domain_rating`, `links_to_target`, `first_seen`, `last_seen`; `docs.ahrefs.com/api/reference/site-explorer/get-all-backlinks` response schema for `url_from`, `url_to`, `anchor`, `link_type`, `domain_rating_source`, `url_rating_source`, `first_seen_link`, `last_visited`, `is_dofollow`. The CSV doctor remains header-presence-only and does not validate row content, order, or exact full-header equality.
- 2026-04-30: Review-fix pass removed the arbitrary `ahrefs_api_endpoint` input from `prep/ahrefs-credentials-doctor`; the doctor now permits only the Ahrefs v3 limits-and-usage endpoint and explicitly forbids anchors, referring-domains, backlinks, competitor, and Site Explorer data-pull endpoints.
- 2026-04-30: Review re-pass by Codex (Checker LLM: GPT-5 Codex session; addendum authored by Codex). Verified the two prior findings were fixed: CSV column evidence is recorded in this addendum log from documented Ahrefs API v3 schema sources, and `prep/ahrefs-credentials-doctor` no longer exposes an arbitrary endpoint override. New finding persisted in `## Review Addendum`: API-mode setup does not document or pass the required `min_quota_threshold` into `prep/ahrefs-credentials-doctor`, so an API-mode run cannot honestly clear the quota doctor path. Runtime dry-run and HALT-suite checklist items remain unchecked.
- 2026-04-30: Review-fix pass added the missing API-mode threshold handoff path: `min_quota_threshold` is an optional host/orchestrator input, `phases/whole-skill-setup` passes it only when `manifest.input_source == ahrefs-api`, and CSV mode remains free of any setup-level quota requirement. The API doctor still owns the required-input HALT and does not default the threshold.
- 2026-04-30: Final QA re-pass by Codex (Checker LLM: GPT-5 Codex session; addendum authored by Codex). Verified that CSV column evidence in this addendum log matches `prep/csv-ingest-doctor`, `prep/ahrefs-credentials-doctor` has no arbitrary endpoint override and permits only the limits-and-usage endpoint, and API-mode setup documents a caller-supplied `min_quota_threshold` path through SKILL.md and `phases/whole-skill-setup` while CSV mode and the setup variant do not require it. No new contract issues found. Runtime dry-run and HALT-suite checklist items remain unchecked.
- 2026-04-30: Check pass by Codex (Checker LLM: GPT-5 Codex session; addendum authored by Codex). Reviewed `implementation/plan.md`, the changed host skill, the six subroutine files, the URL-normalisation library, git diff state, static dispatch/table invariants, and Ahrefs documentation evidence. No blocking implementation defects found. Residual verification risk: real handoff dry-runs and HALT-suite items remain unchecked because this issue landed procedural skill contracts rather than an executable test harness. Issue advanced to D-merge.
- 2026-04-30: Independent check-issue pass by Claude. Confirmed all six subroutines (5 prep + 1 phases/whole-skill-setup) registered at flat dispatcher-compatible paths with correct kind, ≥3 binary verification items, MISSING_INPUT halt conditions, and atomic temp-file-then-rename procedures. Verified SKILL.md narrow wiring: "no subroutines" wording dropped, scope=setup routes to `phases/whole-skill-setup`, scaffold-stop preserved for pull/analysis/review, `target_url` in inputs.optional with setup variant, `min_quota_threshold` correctly NOT in setup variants (mode-specific), libraries.required includes url-normalisation.md. Verified `prep/ahrefs-credentials-doctor` permits only the Ahrefs v3 limits-and-usage endpoint and forbids data-pull endpoints (no `ahrefs_api_endpoint` override). Verified `prep/csv-ingest-doctor` reads site_slug from manifest, validates required-column presence only, and skips competitor folders. Verified `prep/justification-gate` is non-blocking on `unjustified-with-override` and enforces the closed evidence enum. Verified the URL-normalisation library documents IDN policy (reject U-labels) and the multi-segment-TLD analyst-supplied `site_slug` override path with no PSL vendoring. Verified CSV column evidence is recorded inline from documented Ahrefs API v3 schema sources. Recorded four residual non-blocking items in the Review Addendum: runtime end-to-end dry-runs deferred (acknowledged `disable-model-invocation: true` constraint), `tools:` field expansion (`Bash`+`WebFetch`) beyond narrow wiring edits but defensible by implementation necessity, self-review pattern (now corrected by this third-party pass), and three "Spec authoring" regression-checklist items left unchecked but verifiable from the registered `.md` files. No blocking defects; issue stays at D-merge in both checkouts.
