# Position

The synthesised planning brief is solid and should not be re-litigated during implementation. Five leaf subroutines (`prep/input-source-select`, `prep/target-resolution`, `prep/ahrefs-credentials-doctor`, `prep/csv-ingest-doctor`, `prep/justification-gate`), the manifest schema (with field-by-field `target_site_tokens` authorship), the dispatch order (`input-source-select → target-resolution → source-doctor → justification-gate`), the explicit-or-HALT quota threshold, and the never-blocks justification gate are all settled. Implementation should land them faithfully.

But the synthesised brief assumed the host skill is ready to receive five new subroutines. Reading the live repo, that assumption is partially wrong. Five execution-glue gaps need explicit decisions before anyone touches a subroutine spec:

1. **The host skill is currently a scaffold that explicitly says "This skill has no subroutines."** `.claude/skills/test-audit-backlink-portfolio/SKILL.md` line 45 documents that the skill always executes the whole-skill path; lines 90–104 are scaffold-only Process steps that validate the scope enum and return. `meta-update-skill-subroutines` updates the subroutine table but explicitly does not edit Process sections or skill frontmatter (its `When NOT to Use` list rules that out). Implementation must manually edit SKILL.md to convert the skill from scaffold to dispatcher: drop the "no subroutines" wording, replace scaffold-only Process steps with a phase-dispatching shape, and add `target_url` plus the new optional inputs to the manifest.

2. **Nothing wires the five leaves into a phase order.** In the live `test-audit-technical-seo` skill, that wiring lives in `phases/whole-skill-setup.md` — a separate subroutine that handoff-loads, then dispatches leaf subroutines inline in order (S1–S4 in the existing file). Without an analogous phase-orchestrator subroutine, the five `prep/*` leaves exist but have no caller; SKILL.md's Process either has to inline the dispatch (which scales poorly when [05]/[07]/etc. add their own phases) or call the leaves directly (which mixes phase concerns into SKILL.md). The architecturally durable answer is to add `phases/whole-skill-setup.md` as a sixth subroutine in this issue, mirroring the technical-SEO precedent. The planning brief listed five subroutines because it scoped only the leaves; the phase orchestrator is necessary glue, not scope creep.

3. **Manifest.json has no canonical filesystem home until `prep/target-resolution` runs.** The brief's manifest schema says `seo/<site-slug>/backlink-pulls/<timestamp>/...` for the CSV doctor's input paths. `<site-slug>` is produced by `prep/target-resolution`, which is the second leaf. But `prep/input-source-select` is the first leaf and writes `input_source` to `manifest.json` — so `manifest.json` must already exist when leaf 1 runs. Two clean options: (a) the phase orchestrator pre-computes a tentative `site_slug` from `handoff.inputs.target_url` and creates the workspace folder + skeleton `manifest.json` before dispatching leaves, and `prep/target-resolution` confirms (re-computes from the canonical rules and validates the orchestrator's tentative value) rather than originates; (b) leaves write to a transient `seo/__inflight/<run-id>/manifest.json` that gets moved when `prep/target-resolution` resolves the canonical site_slug. (a) is simpler and matches the live technical-SEO pattern where the orchestrator handles workspace identity. (b) duplicates state and adds a move-step failure mode.

4. **No live URL-to-slug normalisation helper exists.** I grepped `.claude/skills/` for `slugify`, `url_to_slug`, `normalize_url`, `normalise_url`, and `site_slug`. Hits are all consumers (`spider-findings-ingest.md`, `spider-findings-triage.md`, etc. take `site_slug` as a string input from upstream); no producer. The synthesised plan's "reuse any existing live helper if found, otherwise document the rules directly inside `prep/target-resolution`" clause therefore resolves to "document directly". Concrete normalisation rules need to be in `prep/target-resolution`'s procedure: lowercase, strip protocol, strip leading `www.`, strip trailing slash, validate it's a registrable domain, derive `site_slug` as the eTLD+1 (or apex) form. Since both the phase orchestrator (option 3a) and `prep/target-resolution` need this logic, the best DRY answer is a small library file `libraries/url-normalisation.md` in the host skill, referenced by both. Putting it inline in two places is a regression hazard the moment Ahrefs adds a TLD edge case.

5. **`target_site_tokens` has no authoring channel defined.** The planning brief says `prep/target-resolution` writes the block, with `brand_tokens`, `service_tokens`, and `body_scrape_sentinels` required non-empty. The brief did not say *how* the analyst supplies those values. Three options: (a) per-target YAML file at `seo/<site-slug>/target-vocabulary.yaml` that `prep/target-resolution` reads and merges; (b) inline orchestrator prompts during preflight; (c) per-run handoff input. (a) is the right answer because the vocabulary is stable per-target across audits — the analyst writes it once when adding a new client, not every audit run. The implementation contract for `prep/target-resolution` should: look for `seo/<site-slug>/target-vocabulary.yaml`; if missing, HALT with `MISSING_TARGET_VOCABULARY` and write a template scaffold to `seo/<site-slug>/target-vocabulary.template.yaml` so the analyst has a starting point.

The traps on this issue:

- The `meta-update-skill-subroutines` schema requires `inputs_required: non-empty` (`MISSING_REQUIRED_FIELD: inputs_required` HALT). Some of our subroutines have minimal explicit inputs (e.g. `prep/input-source-select` reads from orchestrator-prompt and writes to manifest.json; the only "input" is the orchestrator prompt itself). Each spec must declare at least one named input — typically `manifest_path` (the path to the workspace's manifest.json) is the right minimum.
- `verification: at least 3 binary checks` is a registration HALT condition. Each of the six specs needs three concrete binary verifications. Generic checks like "subroutine ran" don't satisfy the "binary verifiable" bar — they need to be checkable from the artifact (file exists, JSON contains key, value is in enum).
- The skill's `inputs.optional.subroutines: array` already exists in frontmatter (line 18). Adding subroutine-specific input variants (per `meta-update-skill-subroutines` Step 8) means extending the `inputs` block with a `variants:` section. This is mechanical but easy to miss.
- `disable-model-invocation: true` (line 25) means the skill can only run via orchestrator dispatch. That's correct for our use case but means we cannot test the subroutines via direct LLM invocation; verification must run through a real handoff JSON.

# Recommended Direction

**Six subroutine artifacts** (five leaves + one phase orchestrator), each registered through `meta-update-skill-subroutines` to land at `subroutines/<partition>/<name>.md`:

```
.claude/skills/test-audit-backlink-portfolio/
├── SKILL.md                                    (manually edited)
├── libraries/
│   └── url-normalisation.md                    (NEW — shared rules)
└── subroutines/
    ├── phases/
    │   └── whole-skill-setup.md                (NEW — phase orchestrator)
    └── prep/
        ├── input-source-select.md              (NEW — leaf 1)
        ├── target-resolution.md                (NEW — leaf 2)
        ├── ahrefs-credentials-doctor.md        (NEW — leaf 3a, API mode)
        ├── csv-ingest-doctor.md                (NEW — leaf 3b, CSV mode)
        └── justification-gate.md               (NEW — leaf 4)
```

**Phase orchestrator contract** (`phases/whole-skill-setup`):

```yaml
subroutine_id: phases/whole-skill-setup
target_skill_path: /.claude/skills/test-audit-backlink-portfolio
subroutine_kind: feature
inputs_required:
  - { name: handoff, type: object, description: "Validated handoff-v1 with scope=setup" }
  - { name: target_url, type: string, description: "Target URL for the audit run" }
inputs_optional:
  - { name: run_id, type: string, description: "Override the auto-generated ISO-8601 run_id" }
outputs_written:
  - { path: "seo/<site-slug>/backlink-pulls/<run_id>/manifest.json", description: "Initialized manifest with run_id, site_slug, target_url" }
  - { path: "seo/<site-slug>/backlink-pulls/<run_id>/", description: "Workspace folder for this run" }
procedure_steps:
  - "Step 1: Validate handoff scope == setup; HALT on mismatch"
  - "Step 2: Read libraries/url-normalisation.md; derive tentative site_slug from target_url"
  - "Step 3: Generate run_id = ISO-8601 timestamp (or use override); create seo/<site-slug>/backlink-pulls/<run_id>/"
  - "Step 4: Initialize manifest.json with run_id, site_slug (tentative), target_url, input_source=null, preflight_doctor_status=null, target_site_tokens={}, toxicity_window_days=90, disavow_justification.status=unevaluated"
  - "Step 5: Dispatch prep/input-source-select inline; halt the phase if it halts"
  - "Step 6: Dispatch prep/target-resolution inline; halt the phase if it halts"
  - "Step 7: Read input_source from manifest.json; if ahrefs-api dispatch prep/ahrefs-credentials-doctor inline, else if user-csv dispatch prep/csv-ingest-doctor inline; halt the phase if either halts"
  - "Step 8: Dispatch prep/justification-gate inline; halt the phase only on user-cancelled or invalid-evidence-string"
  - "Step 9: Write checkpoint entry to handoff.outputs.log_path"
halt_conditions:
  - "HALT: MISSING_INPUT: [handoff, target_url]"
  - "HALT: SCOPE_MISMATCH: scope must be setup"
  - "HALT: WORKSPACE_INIT_FAILED: <reason>"
  - "HALT: LEAF_HALT: <leaf-id>: <reason>" (propagated from leaves)
verification:
  - "manifest.json exists at seo/<site-slug>/backlink-pulls/<run_id>/manifest.json"
  - "manifest.json contains run_id, site_slug, target_url, input_source, preflight_doctor_status, target_site_tokens, disavow_justification"
  - "All four leaves matching the chosen mode were dispatched in order"
```

**Leaf 1: `prep/input-source-select`** — orchestrator prompt; idempotent against existing `manifest.json.input_source`; writes `ahrefs-api` (default) or `user-csv`.

```yaml
inputs_required:
  - { name: manifest_path, type: path, description: "Path to manifest.json initialized by phase orchestrator" }
inputs_optional:
  - { name: reset, type: boolean, description: "When true, force re-prompt even if manifest already has input_source" }
outputs_written:
  - { path: "<manifest_path>", description: "Adds input_source string field to manifest.json" }
procedure_steps:
  - "Step 1: Read manifest_path; HALT MISSING_INPUT if manifest does not exist"
  - "Step 2: If manifest.input_source is already set and reset != true, log existing value and return; do not re-prompt"
  - "Step 3: Prompt user: 'Pull backlink data through the Ahrefs API or ingest user-supplied CSVs? [1] Ahrefs API (default)  [2] User-supplied CSVs  Choice [1]:'"
  - "Step 4: Read response; default keystroke (enter) → ahrefs-api; '1' → ahrefs-api; '2' → user-csv; anything else → HALT INVALID_INPUT_SOURCE"
  - "Step 5: Write input_source to manifest.json atomically (read-modify-write with serialize-and-replace)"
halt_conditions:
  - "HALT: MISSING_INPUT: [manifest_path]"
  - "HALT: MANIFEST_NOT_FOUND: <path>"
  - "HALT: INVALID_INPUT_SOURCE: <value>"
  - "HALT: USER_CANCELLED"
verification:
  - "manifest.json contains input_source"
  - "input_source is one of [ahrefs-api, user-csv]"
  - "Existing input_source preserved when reset != true"
```

**Leaf 2: `prep/target-resolution`** — reads `target_url` from manifest.json; canonicalises via `libraries/url-normalisation.md` rules; reads `seo/<site-slug>/target-vocabulary.yaml` for analyst-authored tokens; writes the full token block plus `target_resolved_at` and `toxicity_window_days`.

```yaml
inputs_required:
  - { name: manifest_path, type: path, description: "Path to manifest.json" }
inputs_optional:
  - { name: target_vocabulary_path, type: path, description: "Override the default seo/<site-slug>/target-vocabulary.yaml location" }
outputs_written:
  - { path: "<manifest_path>", description: "Confirms site_slug; adds target_url (canonical), target_resolved_at, target_site_tokens, toxicity_window_days" }
  - { path: "seo/<site-slug>/target-vocabulary.template.yaml", description: "Written only when target-vocabulary.yaml is missing; analyst fills it in then re-runs" }
procedure_steps:
  - "Step 1: Read manifest_path; HALT on MISSING_INPUT or missing manifest"
  - "Step 2: Apply url-normalisation library rules to manifest.target_url; derive canonical target_url and site_slug"
  - "Step 3: HALT TARGET_SLUG_MISMATCH if derived site_slug != manifest.site_slug (sanity check on phase orchestrator's tentative value)"
  - "Step 4: HALT MALFORMED_URL on protocol-relative or non-resolvable hosts"
  - "Step 5: Compute domain_tokens mechanically (apex, www variant, eTLD-stripped variant)"
  - "Step 6: Read seo/<site-slug>/target-vocabulary.yaml; if missing, write seo/<site-slug>/target-vocabulary.template.yaml and HALT MISSING_TARGET_VOCABULARY"
  - "Step 7: Validate vocabulary YAML schema: brand_tokens (list, non-empty), service_tokens (list, non-empty), body_scrape_sentinels (list, non-empty); HALT EMPTY_TARGET_SITE_TOKENS on any of those three empty"
  - "Step 8: Merge vocabulary fields (brand, service, location, competitor_domain, sentinels, cluster_taxonomy) into target_site_tokens block"
  - "Step 9: Write target_resolved_at = now (ISO-8601), toxicity_window_days = 90 unless already set, full token block to manifest.json"
halt_conditions:
  - "HALT: MISSING_INPUT: [manifest_path]"
  - "HALT: MALFORMED_URL: <value>"
  - "HALT: TARGET_SLUG_MISMATCH: <expected> != <derived>"
  - "HALT: MISSING_TARGET_VOCABULARY: <path> (template written to <template_path>)"
  - "HALT: EMPTY_TARGET_SITE_TOKENS: <which fields>"
verification:
  - "manifest.json contains target_url (canonical), site_slug, target_resolved_at"
  - "target_site_tokens.brand_tokens, .service_tokens, and .body_scrape_sentinels are non-empty arrays"
  - "domain_tokens is mechanically derivable from target_url"
```

**Leaf 3a: `prep/ahrefs-credentials-doctor`** — runs only when `input_source == ahrefs-api`. Reads quota threshold from skill config; HALTs if absent. Hits a cheap Ahrefs endpoint (user-info or quota balance). Records `preflight_doctor_status` + `preflight_doctor_notes`.

```yaml
inputs_required:
  - { name: manifest_path, type: path, description: "Path to manifest.json" }
  - { name: min_quota_threshold, type: number, description: "Minimum quota units required to proceed" }
inputs_optional:
  - { name: ahrefs_api_endpoint, type: string, description: "Override default Ahrefs API base URL for testing" }
outputs_written:
  - { path: "<manifest_path>", description: "Sets preflight_doctor_status and preflight_doctor_notes" }
procedure_steps:
  - "Step 1: Read manifest_path; HALT on MISSING_INPUT or missing manifest"
  - "Step 2: HALT INPUT_SOURCE_MISMATCH if manifest.input_source != ahrefs-api"
  - "Step 3: HALT MISSING_QUOTA_THRESHOLD if min_quota_threshold not provided (no implicit default)"
  - "Step 4: Read AHREFS_API_KEY from environment; HALT MISSING_API_KEY on absent or empty"
  - "Step 5: GET https://api.ahrefs.com/v3/subscription-info (or equivalent cheap endpoint); HALT INVALID_API_KEY on 401/403; HALT API_ERROR on other non-200"
  - "Step 6: Parse remaining quota; HALT QUOTA_BELOW_THRESHOLD if remaining < min_quota_threshold"
  - "Step 7: Write preflight_doctor_status='ok', preflight_doctor_notes='quota=<remaining>; threshold=<min>; mode=ahrefs-api'"
halt_conditions:
  - "HALT: MISSING_INPUT: [manifest_path, min_quota_threshold]"
  - "HALT: INPUT_SOURCE_MISMATCH: expected ahrefs-api, got <value>"
  - "HALT: MISSING_QUOTA_THRESHOLD"
  - "HALT: MISSING_API_KEY"
  - "HALT: INVALID_API_KEY"
  - "HALT: QUOTA_BELOW_THRESHOLD: remaining=<n>; threshold=<n>"
  - "HALT: API_ERROR: <status>"
verification:
  - "manifest.json sets preflight_doctor_status to 'ok' on success"
  - "preflight_doctor_notes carries quota and threshold values"
  - "No live anchors pull occurred (only cheap subscription-info endpoint)"
```

**Leaf 3b: `prep/csv-ingest-doctor`** — runs only when `input_source == user-csv`. Reads `site_slug` and `run_id` from manifest; verifies presence of three target CSVs; validates required-column presence (not order or full-header equality).

```yaml
inputs_required:
  - { name: manifest_path, type: path, description: "Path to manifest.json" }
inputs_optional:
  - { name: ahrefs_export_schema_path, type: path, description: "Override default canonical Ahrefs export schema doc; defaults to skill libraries/ahrefs-export-schema.md" }
outputs_written:
  - { path: "<manifest_path>", description: "Sets preflight_doctor_status and preflight_doctor_notes" }
procedure_steps:
  - "Step 1: Read manifest_path; HALT on MISSING_INPUT or missing manifest"
  - "Step 2: HALT INPUT_SOURCE_MISMATCH if manifest.input_source != user-csv"
  - "Step 3: Resolve raw_dir = seo/<site_slug>/backlink-pulls/<run_id>/raw/"
  - "Step 4: For each of [anchors.csv, referring-domains.csv, backlinks.csv]: HALT MISSING_<file>_CSV if absent"
  - "Step 5: For each present file, read first row (header); HALT HEADER_REQUIRED_COLUMN_MISSING listing missing columns against canonical Ahrefs schema's required-column set"
  - "Step 6: Write preflight_doctor_status='ok', preflight_doctor_notes='all three target CSVs present; required columns present; mode=user-csv'"
halt_conditions:
  - "HALT: MISSING_INPUT: [manifest_path]"
  - "HALT: INPUT_SOURCE_MISMATCH"
  - "HALT: MISSING_ANCHORS_CSV: <path>"
  - "HALT: MISSING_REFERRING_DOMAINS_CSV: <path>"
  - "HALT: MISSING_BACKLINKS_CSV: <path>"
  - "HALT: HEADER_REQUIRED_COLUMN_MISSING: <file>: <columns>"
verification:
  - "All three target CSVs verified at the resolved raw_dir"
  - "Each CSV has the required column set per canonical Ahrefs export schema"
  - "Competitor folders were not inspected"
```

**Leaf 4: `prep/justification-gate`** — non-blocking. Three Yes-criteria orchestrator prompt with closed evidence enum. Records the verdict in `disavow_justification`. Phase continues regardless of status.

```yaml
inputs_required:
  - { name: manifest_path, type: path, description: "Path to manifest.json" }
outputs_written:
  - { path: "<manifest_path>", description: "Adds disavow_justification {status, evidence, notes, recorded_at}" }
procedure_steps:
  - "Step 1: Read manifest_path; HALT on MISSING_INPUT or missing manifest"
  - "Step 2: Prompt user with three Yes-criteria: (a) Manual action against the site? (b) Known PBN-or-paid-link history? (c) Coordinated negative-SEO surge signal?"
  - "Step 3: For each Yes, ask which evidence string applies (closed enum: manual-action, known-pbn-history, coordinated-negative-seo-surge); for all No, evidence = none"
  - "Step 4: Compute status: any Yes with valid evidence → justified; all No → unjustified-with-override; user-cancelled response → HALT USER_CANCELLED"
  - "Step 5: Read free-text notes from analyst (optional, blank allowed)"
  - "Step 6: Write disavow_justification = {status, evidence, notes, recorded_at: now}"
  - "Step 7: Return; do NOT halt the phase regardless of status"
halt_conditions:
  - "HALT: MISSING_INPUT: [manifest_path]"
  - "HALT: USER_CANCELLED (analyst declined to answer the gate)"
  - "HALT: INVALID_EVIDENCE_STRING: <value> (closed enum violation)"
verification:
  - "disavow_justification.status is one of [justified, unjustified-with-override, unevaluated]"
  - "disavow_justification.evidence is one of [manual-action, known-pbn-history, coordinated-negative-seo-surge, none]"
  - "Phase continues regardless of status (no propagated HALT for unjustified-with-override)"
```

**Library: `libraries/url-normalisation.md`** — three-section doc carrying:

1. **Inputs** — accepted target string forms (`example.com`, `https://example.com/`, `https://www.example.com/path?q=1`, protocol-relative `//example.com`).
2. **Rules** — strip protocol; strip leading `www.`; strip trailing slash; lowercase host; reject IDN if not Punycode; reject IP-address inputs; derive `site_slug` as the apex domain (eTLD+1 via Mozilla Public Suffix List rules, with a documented fallback for missing PSL data).
3. **Outputs** — canonical `target_url` (always `https://<apex>/`) and `site_slug` (always the eTLD+1 lowercase).

**SKILL.md manual edits**:

```yaml
# Frontmatter additions
inputs:
  required:
    - { key: scope, type: enum, values: [setup, pull, analysis, review] }
  optional:
    - { key: subroutines, type: array }
    - { key: target_url, type: string, description: "Target URL; required when scope=setup" }
  variants:
    - when: { scope: [setup] }
      required:
        - { key: target_url, type: string }
        - { key: min_quota_threshold, type: number, description: "Required for ahrefs-api mode; HALT if absent" }
libraries:
  required:
    - { path: libraries/url-normalisation.md, purpose: "Canonical URL → site_slug rules" }
```

Body changes: replace "This skill has no subroutines" with the dispatch contract. Replace scaffold-only Process steps 1–5 (Load Dispatch Context / Resolve Scope / Confirm Scaffold State / Write Log Entry / Return) with a phase-dispatch shape: when `scope=setup`, dispatch to `phases/whole-skill-setup`; otherwise keep scaffold-stop behaviour for unimplemented scopes (`pull`, `analysis`, `review`) until [05]/etc. land.

**Implementation `plan.md` is currently a scaffold with the wrong title** ("01 backlink-audit-blueprint-scaffold" — line 1 of the file). Synthesis must rewrite it as the canonical implementation brief for "04 backlink-audit-input-prep" inheriting the synthesised planning decisions.

# Risks

- **Phase orchestrator scope debate.** The planning brief listed five subroutines; I'm proposing a sixth (`phases/whole-skill-setup`). Codex may push back on this as scope creep. Mitigation: frame the orchestrator as the architectural counterpart of leaf wiring rather than a new feature; cite the live `test-audit-technical-seo` precedent. If the synthesizer rejects the sixth subroutine, the fallback is inline dispatch in SKILL.md's Process — workable but harder to extend when [05]/[07] add their own phases.

- **Manifest workspace creation responsibility.** Putting tentative site_slug derivation in the phase orchestrator means the orchestrator carries URL-normalisation logic. If we don't extract that to `libraries/url-normalisation.md`, the rules drift between orchestrator and `prep/target-resolution`. Mitigation: make the library file a hard prerequisite; both orchestrator and leaf reference the same doc.

- **Quota threshold passed by skill input vs read by leaf from skill config.** I have `prep/ahrefs-credentials-doctor` taking `min_quota_threshold` as a required input. That means the orchestrator (or whoever invokes the leaf) must surface it. Alternative: leaf reads from a SKILL.md frontmatter constants block. Mitigation: input-passing is more honest about provenance and matches `meta-update-skill-subroutines` schema rules; the SKILL.md `variants` block enforces that the skill cannot run scope=setup without `min_quota_threshold`.

- **target-vocabulary.yaml as a new artifact type.** I'm proposing a per-target YAML file at `seo/<site-slug>/target-vocabulary.yaml` as the analyst-authoring channel. This is a new artifact contract that downstream subroutines (especially [16]) implicitly depend on. Mitigation: document the schema in `libraries/url-normalisation.md` companion file or in `prep/target-resolution.md` itself; write the template scaffold proactively when missing so the analyst gets a starting point on first run.

- **Atomic manifest.json writes.** All five leaves and the phase orchestrator write to one manifest.json. Concurrent-write hazards are nil at single-run scope, but partial writes on crash are real (write-then-die mid-mutation produces corrupt JSON). Mitigation: read-modify-write via serialize-to-temp-then-rename for every mutation. This is a pattern the leaves should share, not reinvent.

- **CSV header validation matrix unknown.** The brief said "validate required-column presence per canonical Ahrefs schema" without naming the columns. Implementation must capture the column set from the existing Buffalo run files at `.spec/workspaces/seo/deliverables/`. If those files are missing or have changed, the doctor's required-column check is undefined. Mitigation: store the required-column list in `libraries/ahrefs-export-schema.md` (a second library doc) so changes are tracked alongside the doctor.

- **Idempotence on prep/input-source-select vs. workflow re-runs.** Re-running preflight on the same workspace folder (same `<run_id>` timestamp) silently re-executes every leaf. The brief said `prep/input-source-select` is idempotent — but `prep/target-resolution` re-running would also re-prompt for vocabulary if the file got deleted, re-write `target_resolved_at`, etc. Mitigation: every leaf should detect when its outputs are already present and complete, and short-circuit with an explicit log line ("already complete; skipping; reset=true to force"), unless the user passes `reset` or the orchestrator passes `force_replay`.

- **`disable-model-invocation: true` blocks ad-hoc testing.** The skill cannot be invoked by the LLM directly to test individual subroutines. Mitigation: provide a small handoff JSON fixture under `kit/` for each scope, so verification runs through the orchestrator with a real handoff.

- **Unicode and IDN domains.** The synthesised `prep/target-resolution` rules say "lowercase, strip protocol, strip leading www., strip trailing slash". They do not address IDN (Punycode) inputs, which produce different `site_slug` values depending on whether normalisation accepts U-labels or A-labels. Mitigation: document this explicitly in `libraries/url-normalisation.md` (reject U-label inputs; require A-label / Punycode form, OR accept and normalise to A-label). Pick one and document it.

- **eTLD+1 derivation requires the Public Suffix List.** A naive "last two segments" rule mishandles `example.co.uk`, `example.com.au`, etc. Mitigation: cite the PSL as the authoritative source; for the implementation, vendor the PSL or use a small library. Alternative: document the limitation and accept analyst-supplied `site_slug` overrides for edge cases.

# Simpler Alternative

Skip `phases/whole-skill-setup.md`; inline the leaf dispatch directly in `SKILL.md`'s Process section under `scope=setup`. Five subroutine files instead of six; SKILL.md grows by ~20 lines.

I do not recommend it. SKILL.md would then carry workspace-folder creation, tentative site_slug derivation, manifest skeleton initialization, and ordered leaf dispatch — a phase orchestrator's concerns by another name. When [05] adds the data-pull phase, those concerns would either repeat in SKILL.md (duplicated) or migrate into `phases/whole-skill-pull.md` (the architecture we're avoiding now). Better to land the architecture once, in this issue.

A second simpler alternative: collapse `libraries/url-normalisation.md` into `prep/target-resolution.md`'s procedure body, with the phase orchestrator re-implementing the same rules. Five files instead of seven (six subroutines + one library + one schema doc).

I do not recommend that either. URL normalisation is the single most likely place for silent rule drift across consumers. Two consumers (orchestrator + leaf) is already enough to warrant a single source of truth.

# Checklist

**Pre-work**
- [ ] Read `.claude/skills/test-audit-backlink-portfolio/SKILL.md` for current state of frontmatter, inputs manifest, and Process.
- [ ] Read `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-setup.md` as the phase orchestrator precedent.
- [ ] Read `.claude/skills/meta-update-skill-subroutines/kit/subroutine-spec-template.yaml` to confirm spec schema and required fields.
- [ ] Inspect `.spec/workspaces/seo/deliverables/` for canonical Ahrefs export column set; capture required columns for `libraries/ahrefs-export-schema.md`.
- [ ] Decide on PSL vendoring vs. analyst-supplied site_slug override for IDN/eTLD edge cases.

**Authoring — libraries**
- [ ] `libraries/url-normalisation.md` — inputs, rules, outputs; IDN handling decision documented.
- [ ] `libraries/ahrefs-export-schema.md` — required-column set per CSV (anchors, referring-domains, backlinks); rationale for each column choice.

**Authoring — subroutine specs (YAML)**
- [ ] Write six YAML specs into `issues/.../implementation/specs/` (transient): `phases/whole-skill-setup.yaml`, `prep/input-source-select.yaml`, `prep/target-resolution.yaml`, `prep/ahrefs-credentials-doctor.yaml`, `prep/csv-ingest-doctor.yaml`, `prep/justification-gate.yaml`.
- [ ] Each spec passes `meta-update-skill-subroutines/spec/validate-schema` rules: two-segment ID, ≥1 input, ≥3 verification items, ≥1 MISSING_INPUT halt condition, complete `skill_table_update` block.

**Registration**
- [ ] Run `meta-update-skill-subroutines` once per spec to land the six `.md` files at the dispatcher-compatible paths.
- [ ] Verify each file lands at `subroutines/<partition>/<name>.md`.
- [ ] Verify SKILL.md's Subroutines table contains all six entries, sorted lexicographically.
- [ ] Verify SKILL.md's `inputs.variants` block was updated with `target_url` and `min_quota_threshold` for `scope=setup`.
- [ ] Clean up the transient `issues/.../implementation/specs/` folder after registration completes.

**SKILL.md manual edits (post-registration)**
- [ ] Replace "This skill has no subroutines" wording with the dispatch contract.
- [ ] Replace scaffold-only Process steps 1–5 with a phase-dispatch shape (scope=setup → `phases/whole-skill-setup`; pull/analysis/review still scaffold-stop).
- [ ] Add `libraries.required` entry for `libraries/url-normalisation.md`.
- [ ] Add `libraries.required` entry for `libraries/ahrefs-export-schema.md`.
- [ ] Update the skill description to reflect setup-phase real work (no longer scaffold-only at scope=setup).

**Workspace artifact contracts**
- [ ] Document `seo/<site-slug>/backlink-pulls/<run_id>/manifest.json` as the per-run canonical state file.
- [ ] Document `seo/<site-slug>/target-vocabulary.yaml` as the per-target analyst-authored vocabulary.
- [ ] Document `seo/<site-slug>/target-vocabulary.template.yaml` as the auto-written first-run template.
- [ ] Atomic write helper: serialize-to-temp-then-rename for every manifest.json mutation across all leaves.

**Verification**
- [ ] API mode dry-run with handoff fixture: phase orchestrator → input-source-select → target-resolution → ahrefs-credentials-doctor → justification-gate → checkpoint. Manifest contains all expected fields. No live anchors pull occurred.
- [ ] CSV mode dry-run with handoff fixture: phase orchestrator → input-source-select → target-resolution → csv-ingest-doctor → justification-gate → checkpoint. CSV doctor verifies all three target CSVs and required columns. No competitor folders inspected.
- [ ] HALT verification: missing AHREFS_API_KEY → MISSING_API_KEY block reason; missing min_quota_threshold → MISSING_QUOTA_THRESHOLD; missing target-vocabulary.yaml → MISSING_TARGET_VOCABULARY with template scaffold written; empty brand_tokens → EMPTY_TARGET_SITE_TOKENS.
- [ ] Idempotence verification: re-run scope=setup on the same `run_id`; each leaf detects existing complete output and short-circuits.
- [ ] Justification-gate verification: `unjustified-with-override` status does NOT propagate as a phase halt; manifest carries the verdict; downstream consumers (per the synthesised plan: [11], [12]) read it.
- [ ] Re-entrant input-source-select: existing `input_source` confirmed (not re-prompted) unless `reset=true`; no auto-detection from filesystem state.
- [ ] CSV header validation: missing required column → block reason names the column; extra columns → no block (lenient on additions).
- [ ] PSL edge case: `example.co.uk` resolves to `example.co.uk` site_slug, not `co.uk`.
- [ ] IDN edge case: U-label input either rejected or normalised consistently with the documented rule.

**Cleanup and follow-ups**
- [ ] Note in implementation `plan.md` addendum log: phase orchestrator (`phases/whole-skill-setup`) added as a sixth subroutine beyond the planning brief's five; rationale recorded.
- [ ] Note in implementation `plan.md` addendum log: per-target vocabulary file (`target-vocabulary.yaml`) introduced as a new artifact contract; documented for future issues to bind to.
- [ ] Note that scope=pull, scope=analysis, scope=review remain scaffold-only until [05]/[06]/[07]/etc. land. SKILL.md retains scaffold-stop behaviour for those scopes.

## Rebuttal Addendum

Codex's independent position is "minimal registration change": five `prep/*` leaves authored as `meta-update-skill-subroutines` specs, registered into the host skill's table, no phase orchestrator, no libraries, no new per-target artifact, narrow SKILL.md edits. Mine was a fuller execution-glue plan. The disagreement is real but mostly about scope, not architecture, and the planning synthesis genuinely left several pieces ambiguous. Taking each substantive disagreement in order, with concessions where Codex is right.

**1. Concede on the missing fixture.** Codex caught a real defect in my checklist: I planned to "capture the canonical Ahrefs export column-header set from the existing Buffalo run (`.spec/workspaces/seo/deliverables/`)." I verified — that path does not exist in this worktree (`.spec/workspaces/` is absent entirely; `.spec/` only contains `config.md`, `learnings/`, `orchestrator/`). The required-column set therefore cannot come from a runtime fixture in this issue. The synthesised execution brief must either (a) cite a real fixture path elsewhere in the repo if one is found during pre-work, or (b) treat the required-column names as explicit contract text inside `prep/csv-ingest-doctor`'s procedure_steps, sourced from documented Ahrefs export schema rather than fixture inspection. Codex's "explicit contract text" framing is the safer default for this issue.

**2. Concede on `libraries/ahrefs-export-schema.md`.** I proposed a second library file to track the required-column set. Codex's position is correct here: with no fixture to capture from and only one consumer (`prep/csv-ingest-doctor`), the column list belongs in the doctor's contract directly, not in a separate library doc. One consumer = no DRY pressure. I drop this library from the recommended direction.

**3. Concede on `subroutine_kind: prep` for the five leaves.** Codex was explicit; I was implicit. The `prep` kind is the right semantic choice for the leaves because they prepare manifest state before downstream phases (data pulls, classification, etc.) consume it. The phase orchestrator (if kept) stays `feature` because it's standalone runs-on-demand orchestration. I align the spec drafts to use `subroutine_kind: prep` for the five leaves.

**4. Hold position with concrete consequences on the phase orchestrator (`phases/whole-skill-setup`).** This is the largest unresolved fork. Codex argues "five subroutines as the planning brief said; not six". The planning brief is genuinely ambiguous — the dispatch order is named, but the dispatcher is not. Three options exist for who actually calls the leaves in order:

- **Option A (mine):** Add `phases/whole-skill-setup` as a sixth subroutine. SKILL.md Process for `scope=setup` dispatches to it. The orchestrator handoff-loads, creates the workspace folder, initialises manifest.json, then dispatches the five leaves inline in order. Mirrors `test-audit-technical-seo/subroutines/phases/whole-skill-setup.md` precedent.
- **Option B (Codex's):** No phase orchestrator. SKILL.md Process inlines the leaf-dispatch logic for `scope=setup` (~10 steps in SKILL.md body). Five leaves only.
- **Option C:** No phase orchestrator and no SKILL.md dispatch. Leaves are registered but unused at the skill level until the upstream caller (the blueprint markdown via [14], or another future issue) wires them up individually.

Each option has a real consequence:

- Option A is more files (six instead of five) but matches the live precedent and is durable when [05] data-pulls, [07] competitor-pass, etc. each add their own phases — each gets its own `phases/whole-skill-<scope>.md` and SKILL.md stays a thin scope-router.
- Option B is fewer files but pushes phase orchestration into SKILL.md. When [05]/[07]/etc. land, SKILL.md either grows N phase scaffolds inline (becomes unwieldy) or the inline pattern gets retroactively extracted to phase orchestrators (rework).
- Option C is the most minimal but means the synthesised plan's "Done means: blueprint can run preflight from 'user invokes blueprint' to 'phase clears'" depends on [14] doing per-leaf wiring. The leaves work in isolation but the skill is a passive registry.

I still lean Option A on the architectural-durability argument. But Codex's reading of the planning brief as "five subroutines, period" is fair, and this is exactly the kind of decision the implementation synthesis should land explicitly rather than letting the implementer pick. Synthesis must pick one of A/B/C and document why; the consequences above need to be visible in the merged brief.

**5. Conditionally concede on `libraries/url-normalisation.md`.** My DRY argument for this library was "two consumers (phase orchestrator + leaf) need the same logic." If synthesis lands Option B or C (no phase orchestrator), there is exactly one consumer (`prep/target-resolution`), and the library is YAGNI — drop it; document the rules inline in the leaf's procedure_steps, exactly as Codex recommended. If synthesis lands Option A, the library is justified by the two-consumer rule, and the URL-normalisation rules (lowercase, strip protocol, strip leading `www.`, strip trailing slash, eTLD+1 derivation, IDN/Punycode policy) live there as a single source of truth. The library decision is contingent on the orchestrator decision, not independent.

**6. Hold position on per-target vocabulary file (`seo/<site-slug>/target-vocabulary.yaml`).** Codex proposes that `prep/target-resolution`'s analyst-authored tokens come in as subroutine inputs (presumably handoff-supplied). My proposal was a per-target YAML file that the leaf reads, with HALT-and-template-write on missing. Both are workable; the design tradeoff is about WHERE the vocabulary lives:

- **Tokens-as-inputs (Codex):** The skill is purely procedural. Storage format is the caller's choice. Each audit run, the blueprint markdown (or orchestrator) loads tokens from somewhere and pushes them through the handoff. Less coupling between skill and filesystem layout. More flexibility but punts the storage decision upstream.
- **Vocabulary file (Claude):** The skill defines `seo/<site-slug>/target-vocabulary.yaml` as the canonical analyst-authored storage. Analyst writes once when adding a new target client; the same file is read across runs. Auto-template-write on missing helps first-run ergonomics. Downstream subroutines that need the vocabulary outside the manifest can read the file directly.

Tokens-as-inputs is the lower-coupling answer. Vocabulary-file is the better-ergonomics answer for a production audit tool where the same target is audited quarterly. Without a vocabulary-file convention, every blueprint markdown and orchestrator that calls this skill has to carry the tokens-loading responsibility. That responsibility will silently land in [14] (blueprint wiring) or the upstream orchestrator unless we define a stable storage format here.

I still recommend the vocabulary file but acknowledge it is a real design call the synthesis should make explicit. If synthesis chooses tokens-as-inputs, the implementation brief must document where those tokens are expected to come from in production runs — leaving "the caller loads them from somewhere" undefined hides a real coupling.

**7. Push back on minimal SKILL.md edits.** Codex's recommendation is "avoid broad manifest restructuring unless the meta updater requires it for schema compliance." Agreed in principle — don't overreach. But two specific edits are forced by the act of registering five subroutines, regardless of which dispatch option (A/B/C) is chosen:

- **Drop the "This skill has no subroutines" wording (line 45 of SKILL.md).** That sentence becomes factually wrong the moment we register the first leaf. Whether the skill dispatches them or not, the documentation must match reality.
- **Update the scaffold-only Process steps (lines 90–104).** The current Process Step 3 says "Confirm Scaffold State: Verify no procedure body is required for this scaffold stage" and Step 5 says "Return DONE without inventing procedure outputs." After registration, `scope=setup` has procedure (the leaves exist and are callable). These steps need to either dispatch (Options A or B) or explicitly defer to the blueprint level (Option C, with the Process noting that scope=setup leaves are callable individually but the skill itself does not orchestrate them).

These two edits are not "broad restructuring" — they are the minimum needed to keep SKILL.md honest. Adding `target_url` and `min_quota_threshold` to the inputs manifest via a `variants:` block (per `meta-update-skill-subroutines` Step 8) is mechanical when the leaves declare those inputs as required; whether the meta-updater handles it automatically or requires a manual edit is itself a synthesis decision.

**8. Items Codex's minimal path did not address but the synthesis should still land.** Even on the narrowest registration-only reading, four cross-cutting concerns affect the leaf contracts and need to be explicit somewhere:

- **Atomic manifest.json writes.** Five (or six) callers mutate one JSON file in sequence. A serialize-to-temp-then-rename pattern prevents partial writes from corrupting state on crash. The synthesised brief should commit to this once and have all leaves follow it, not let each leaf invent its own write semantics.
- **eTLD+1 / Public Suffix List handling for `site_slug` derivation.** `example.co.uk` cannot be derived by a "last two segments" rule. Synthesis should commit to one of: (a) vendor a PSL data file in the host skill, (b) cite an off-the-shelf library and require it as a dependency, or (c) accept analyst-supplied `site_slug` overrides for multi-segment-TLD edge cases and document the limitation.
- **IDN normalisation policy.** U-label vs A-label inputs produce different `site_slug` values. Synthesis should pick one (reject U-labels OR accept-and-normalise-to-A-label) and document it in the rules.
- **Per-leaf idempotence on re-run.** Codex's `prep/input-source-select` re-entrancy rule (existing valid `input_source` confirmed, not silently replaced) is correct. The same rule should apply to every leaf: when manifest already has the leaf's outputs and they are valid, short-circuit with a log line; require explicit `reset` to force re-execution.

These are not new fork debates — they are details the planning synthesis intentionally left for the implementation brief, and the implementation synthesis must close them before execution starts.

**Net effect.** Conceded four points (fixture absence, second library, subroutine_kind, conditional URL-normalisation library tied to orchestrator decision). Held two positions with synthesis-decision-required framing (phase orchestrator A/B/C, vocabulary file vs tokens-as-inputs). Added four cross-cutting items (atomic writes, PSL/eTLD+1, IDN, per-leaf idempotence) that need explicit handling regardless of which forks are picked. The synthesised `implementation/plan.md` will need to land all six decisions explicitly; without that, the implementer makes them ad hoc and the issue ships with hidden coupling.

## Addendum Log

- 2026-04-29: Placeholder file created during issue scaffolding. Awaits planning synthesis.
- 2026-04-30: Initial independent implementation position written from the synthesised `planning/plan.md` plus live repo context (`test-audit-backlink-portfolio/SKILL.md`, `test-audit-technical-seo/subroutines/phases/whole-skill-setup.md`, `meta-update-skill-subroutines/kit/subroutine-spec-template.yaml`, host skill scaffold state). Five execution-glue gaps surfaced: SKILL.md is scaffold-only and needs manual edits; no leaf-dispatch wiring exists (proposed `phases/whole-skill-setup` as a sixth subroutine); manifest.json has no canonical home until target-resolution runs (proposed phase orchestrator pre-creates workspace with tentative site_slug); no live URL-normalisation helper (proposed `libraries/url-normalisation.md`); no analyst-authoring channel for `target_site_tokens` (proposed `seo/<site-slug>/target-vocabulary.yaml` with auto-template-write on missing). Implementation `plan.md` is currently a scaffold with the wrong title and must be rewritten by synthesis as the canonical execution brief.
- 2026-04-30: Rebuttal addendum written against Codex's independent implementation position. Verified two factual claims against the live repo: `.spec/workspaces/seo/deliverables/` does not exist (no `.spec/workspaces/` at all), and the host skill's `subroutines/` folder contains only `.gitkeep`. Conceded four points (Ahrefs export schema as inline contract text; second library dropped; `subroutine_kind: prep` for the five leaves; URL-normalisation library conditional on phase-orchestrator decision). Held position with synthesis-decision-required framing on the phase orchestrator (Options A/B/C with explicit consequences) and the per-target vocabulary file (vs Codex's tokens-as-inputs). Pushed back on "minimal SKILL.md edits" — two edits are forced by registration regardless of dispatch option. Surfaced four cross-cutting concerns Codex's minimal path did not address: atomic manifest writes, PSL/eTLD+1 handling, IDN normalisation, per-leaf idempotence on re-run.
