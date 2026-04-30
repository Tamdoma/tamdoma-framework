# Position

This sub-issue is where the dual-source contract becomes real. API mode and CSV mode aren't two pipelines — they're one pipeline with a mode flag. If we get this right, every downstream subroutine just reads `input_source` from `manifest.json` and dispatches; if we get it wrong, every subroutine has to re-detect the mode and the dual-source promise becomes "two parallel implementations" which is exactly the regression we're trying to avoid.

I take three positions:

1. **`input_source` is a string, not a boolean.** Two values today (`ahrefs-api`, `user-csv`), but the field's contract is "this is the source identifier; downstream subroutines dispatch on it." A boolean (`use_api: true|false`) would force every future source to either masquerade as one of two binary states or break every consumer. String wins.

2. **CSV preflight checks target CSVs only, not competitor CSVs.** Competitor analysis is optional — a run without competitors still produces a valid (smaller) report. Forcing competitor CSV presence at preflight blocks legitimate runs and couples [04] to [07]. [07] handles its own dispatch when competitor data is needed.

3. **The credentials doctor reads its quota minimum from configuration, not from a hardcoded constant.** The seed says "blocks the phase on insufficient quota" without specifying the threshold. Recommend the doctor reads from the blueprint's constraints block (currently empty per [01]) or from `SKILL.md` defaults. Hardcoding a number now makes future changes require code edits rather than configuration edits. The threshold also has to account for the third backlinks pull added by [15] — a credential-and-quota dry run that passes for anchors-by-subdomain alone is no longer sufficient.

4. **The justification gate warns and records — it does not block.** The methodology cites Mueller's stance that disavow without manual-action / known-PBN-history / coordinated-negative-SEO-surge evidence is wasted analyst time. The gate is structural: it asks the analyst the three Yes-criteria and records `disavow_justification.status` (`justified` / `unjustified-with-override` / `unevaluated`) in `manifest.json`. Phase continues either way — but downstream renderers ([12]) and disavow files ([11]) carry an explicit caveat banner when the status is not `justified`. Blocking would push analysts toward "click yes to proceed" theatre; warn-and-record preserves audit integrity without forcing a hard gate.

The traps on this sub-issue:

- `target-resolution` looks trivial and gets thrown together. It is not trivial — URL normalisation has to handle www-vs-apex, http-vs-https, trailing slashes, and protocol-relative inputs consistently. Mirror `seo-spider-preflight` exactly; do not invent a new normalisation rule set here.
- `target-resolution` also writes the `target_site_tokens` block (per-target vocabulary for [16]'s toxicity classifier). An empty block silently breaks [16] downstream — every anchor falls into Tier 0 because the brand/service vocabulary is empty. The subroutine must block when the analyst has not authored tokens; do NOT default to an empty block.
- The justification gate is the easiest subroutine to skip in implementation ("just always record `justified`"). The orchestrator must actually surface the three Yes-criteria and record the analyst's specific evidence string, with a closed enum that includes `none` (which produces `unjustified-with-override` so the cost of skipping is visible downstream).

# Recommended Direction

**Subroutine contract shape** (each `SUBROUTINE.md`):

```yaml
---
subroutine_id: prep/input-source-select
phase: backlink-preflight
runs_in_modes: [ahrefs-api, user-csv]   # both
inputs:
  - source: orchestrator-prompt
outputs:
  - target: manifest.json
    keys: [input_source]
side_effects:
  - writes manifest.json
failure_modes:
  - user-cancelled
  - invalid-input-source
---
```

```yaml
---
subroutine_id: prep/ahrefs-credentials-doctor
phase: backlink-preflight
runs_in_modes: [ahrefs-api]
depends_on: [prep/input-source-select]
inputs:
  - source: env
    keys: [AHREFS_API_KEY]
  - source: skill-config
    keys: [min_quota_threshold]
outputs:
  - target: manifest.json
    keys: [preflight_doctor_status, preflight_doctor_notes]
side_effects:
  - one cheap API call (user-info or quota balance)
failure_modes:
  - missing-api-key (block)
  - invalid-api-key (block)
  - quota-below-threshold (block)
---
```

```yaml
---
subroutine_id: prep/csv-ingest-doctor
phase: backlink-preflight
runs_in_modes: [user-csv]
depends_on: [prep/input-source-select]
inputs:
  - source: filesystem
    paths:
      - seo/<site-slug>/backlink-pulls/<timestamp>/raw/anchors.csv
      - seo/<site-slug>/backlink-pulls/<timestamp>/raw/referring-domains.csv
      - seo/<site-slug>/backlink-pulls/<timestamp>/raw/backlinks.csv
outputs:
  - target: manifest.json
    keys: [preflight_doctor_status, preflight_doctor_notes]
side_effects:
  - none (read-only)
failure_modes:
  - missing-anchors-csv (block)
  - missing-referring-domains-csv (block)
  - missing-backlinks-csv (block)
  - header-mismatch (block)
---
```

```yaml
---
subroutine_id: prep/target-resolution
phase: backlink-preflight
runs_in_modes: [ahrefs-api, user-csv]
depends_on: [prep/input-source-select]
inputs:
  - source: orchestrator-prompt
outputs:
  - target: manifest.json
    keys:
      - target_url
      - site_slug
      - target_resolved_at
      - target_site_tokens         # required block for [16] toxicity tiering
      - toxicity_window_days       # default 90 (quarterly cadence)
side_effects:
  - writes manifest.json
failure_modes:
  - empty-target (block)
  - malformed-url (block)
  - target-site-slug-mismatch (block)
  - empty-target-site-tokens (block — [16] requires populated tokens)
---
```

```yaml
---
subroutine_id: prep/justification-gate
phase: backlink-preflight
runs_in_modes: [ahrefs-api, user-csv]
depends_on: [prep/target-resolution]
inputs:
  - source: orchestrator-prompt   # three Yes-criteria
outputs:
  - target: manifest.json
    keys: [disavow_justification]   # { status, evidence, notes, recorded_at }
side_effects:
  - writes manifest.json
  - phase continues regardless of status (warn-and-record, NOT blocking)
failure_modes:
  - user-cancelled (block — analyst declined to answer)
  - invalid-evidence-string (block)
status_enum: [justified, unjustified-with-override, unevaluated]
evidence_enum: [manual-action, known-pbn-history, coordinated-negative-seo-surge, none]
---
```

**Phase dispatch order:**

```
preflight start
  → prep/input-source-select  (asks question, writes input_source)
  → if input_source == ahrefs-api:
      prep/ahrefs-credentials-doctor  (validates, blocks if quota low)
    else if input_source == user-csv:
      prep/csv-ingest-doctor  (validates presence + headers across
                               anchors / referring-domains / backlinks)
  → prep/target-resolution  (normalises URL, writes site_slug + target_url
                              + target_site_tokens + toxicity_window_days)
  → prep/justification-gate (asks three Yes-criteria, records
                              disavow_justification, NEVER blocks the phase)
preflight checkpoint
```

**Manifest schema** (composed across the five subroutines):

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

`toxicity_window_days` defaults to 90 to match the user's quarterly audit cadence; per-target manifest may override before phase start. `target_site_tokens` is mandatory for [16]; an empty block blocks the phase. `disavow_justification.status` defaults to `unevaluated` until the gate runs.

**Orchestrator prompt phrasing** (recommended):

```
> Pull backlink data through the Ahrefs API or ingest user-supplied CSVs?
> [1] Ahrefs API  (default)
> [2] User-supplied CSVs
> Choice [1]:
```

Default keystroke is enter; "1" and "2" are explicit overrides. The phrasing is API-default-obvious without being condescending.

**CSV header validation:**

The canonical Ahrefs export shape (column headers) becomes part of `csv-ingest-doctor`'s contract. Hard-fail on header mismatch. Header drift in Ahrefs export schema becomes a separate seed when it happens.

# Risks

- **Mode-flag drift downstream.** If a downstream subroutine forgets to read `input_source` and assumes API mode, CSV runs silently fail at the wrong layer. Mitigation: document the dispatch contract in INDEX.md; verification step in [14] explicitly tests CSV mode end-to-end.

- **Quota dry run charging real quota.** Even a "cheap endpoint" call on Ahrefs costs something. If the user has zero quota, the dry run itself fails — but the failure semantics should still emit a useful block reason, not a generic API error. Mitigation: catch quota-zero specifically and emit `quota-below-threshold` as the block reason.

- **CSV header drift.** Ahrefs has historically changed its export column names. If our header validation is too strict, legitimate exports get rejected. If too loose, malformed exports pass through and break [05]'s normalisation. Mitigation: validate column presence (the columns we read), not column order or all columns. Document in `csv-ingest-doctor` contract which headers are required.

- **`target-resolution` divergence from `seo-spider-preflight`.** If we invent a new normalisation rule set, the same target URL produces different `site_slug` values across the two blueprints. Mitigation: copy or invoke the same logic; do not reinvent.

- **Orchestrator prompt invisible default.** If the prompt does not make the default obvious, users hit enter and are surprised when API mode runs (or doesn't). Mitigation: prompt phrasing explicitly shows "(default)" next to API.

- **Re-entrant preflight.** If a user reruns preflight on the same timestamp folder, the credentials doctor should not re-prompt for input source if `manifest.json` already has it. Mitigation: `input-source-select` is idempotent — reads existing `input_source` and confirms rather than re-asking, unless the user explicitly resets.

- **Empty `target_site_tokens` block silently breaks [16].** If `target-resolution` accepts an empty tokens block, [16]'s toxicity classifier produces nonsense (every anchor falls into Tier 0 because the brand/service vocabulary is empty). Mitigation: `target-resolution` blocks the phase when the analyst has not authored tokens. The orchestrator surfaces the empty-block failure with explicit guidance to populate `target_site_tokens` before proceeding.

- **Justification-gate as theatre.** A future implementation might just always record `justified` to skip the prompt. Mitigation: the gate's evidence enum is closed (`manual-action` / `known-pbn-history` / `coordinated-negative-seo-surge` / `none`), and `none` produces `unjustified-with-override` status — which surfaces a caveat banner downstream that the analyst will see in their own report. The cost of skipping shows up in the deliverable; the cost of answering honestly does not.

- **`toxicity_window_days` drift.** A future change might quietly adjust the default from 90 to a different value, breaking quarter-over-quarter diff continuity. Mitigation: the default lives in `target-resolution`'s SUBROUTINE.md and is part of the contract; changes require a blueprint version bump, same as phase wiring changes.

- **Backlinks pull quota underestimate.** The credentials doctor's quota threshold was originally sized for two pulls (anchors-by-subdomain, referring-domains). [15] adds the Ahrefs Backlinks pull, which is more expensive per row. Mitigation: the threshold lives in skill config or the constraints block; raise it to cover all three pulls plus the competitor-discovery pull when API mode is in effect.

# Simpler Alternative

Skip `input-source-select` entirely; detect mode by file presence (if `raw/anchors.csv` exists, CSV mode; else API mode). Rejected because:

- Silent mode detection violates the seed's explicit "orchestrator asks at preflight" requirement.
- Users who intend API mode but accidentally have a stale `raw/anchors.csv` get silently switched to CSV mode.
- The `manifest.json` audit trail loses the explicit user choice.

A second simpler alternative: skip the credentials doctor and let the live pull fail with the API's own error. Rejected because the seed mandates the dry run, and because diagnosing a live-pull auth failure mid-pipeline is much worse than failing fast in preflight.

# Checklist

**Pre-work**
- [ ] Read `seo-spider-preflight/SUBROUTINE.md` for the target-resolution reference shape.
- [ ] Read `meta-update-skill-subroutines/SKILL.md` for registration inputs.
- [ ] Capture the canonical Ahrefs export column-header set from the existing Buffalo run (the file lives at `.spec/workspaces/seo/deliverables/`).

**Authoring**
- [ ] `subroutines/prep/input-source-select/SUBROUTINE.md` — orchestrator question, default API, idempotent.
- [ ] `subroutines/prep/ahrefs-credentials-doctor/SUBROUTINE.md` — quota minimum from skill config or constraints block (raised to cover anchors + referring-domains + backlinks + competitor-discovery pulls).
- [ ] `subroutines/prep/csv-ingest-doctor/SUBROUTINE.md` — target CSVs only (anchors.csv, referring-domains.csv, backlinks.csv); competitor CSVs are [07]'s problem.
- [ ] `subroutines/prep/target-resolution/SUBROUTINE.md` — mirrors `seo-spider-preflight` normalisation. Also writes `target_site_tokens` block (required, blocks on empty) and `toxicity_window_days` (default 90).
- [ ] `subroutines/prep/justification-gate/SUBROUTINE.md` — three Yes-criteria orchestrator prompt, records `disavow_justification { status, evidence, notes, recorded_at }`, NEVER blocks the phase.

**Registration**
- [ ] Run `meta-update-skill-subroutines` to register all five under `test-audit-backlink-portfolio`.
- [ ] Verify discovery: list subroutines from the skill and confirm all five are present.

**Manifest schema**
- [ ] `input_source` is a string with enumerated values (`ahrefs-api`, `user-csv`).
- [ ] `site_slug` and `target_url` are written by `target-resolution`.
- [ ] `target_site_tokens` block is populated by `target-resolution`; empty block blocks the phase.
- [ ] `toxicity_window_days` defaults to 90; per-target manifest override path documented.
- [ ] `preflight_doctor_status` and `preflight_doctor_notes` are written by whichever doctor ran.
- [ ] `disavow_justification` block is populated by `justification-gate` with status, evidence, notes, recorded_at.

**Verification**
- [ ] API mode dispatch order: input-source-select → ahrefs-credentials-doctor → target-resolution → justification-gate.
- [ ] CSV mode dispatch order: input-source-select → csv-ingest-doctor → target-resolution → justification-gate.
- [ ] CSV doctor does not touch competitor folders.
- [ ] CSV doctor verifies all three target CSVs (anchors, referring-domains, backlinks).
- [ ] Credentials doctor's quota minimum is configuration-driven, not hardcoded; threshold raised for the third backlinks pull.
- [ ] `target-resolution` blocks on empty `target_site_tokens`.
- [ ] `justification-gate` does NOT block, even on `unjustified-with-override` status. Phase continues; caveat banner downstream signals the override.
- [ ] Caveat-banner contract: when `disavow_justification.status != "justified"`, [12]'s renderers show an explicit banner; [11]'s disavow file headers carry a comment indicating unjustified-with-override status.
- [ ] Failure modes emit structured block reasons.
- [ ] Re-entrant preflight does not re-prompt unless user resets.

**Sign-off prerequisites**
- [ ] Both consultants agree the five subroutines, the manifest schema (including `target_site_tokens`, `toxicity_window_days`, `disavow_justification`), the dispatch order, and the failure semantics.
- [ ] Both consultants agree the warn-and-record-not-block contract for `justification-gate` and the closed evidence enum.
- [ ] User approves before I-draft.

## Rebuttal Addendum

Pending Codex's independent position.

## Addendum Log

- 2026-04-29: Initial independent planning position written from the parent seed.
- 2026-04-29: Cross-reference back-edit from new sub-issue [16] backlink-audit-toxicity-tiering and the user-provided methodology document. Five subroutines now (added `justification-gate`). The original three positions still hold and extend additively: (1) `input_source` stays a string for extensibility; the new `disavow_justification.status` field uses three enumerated values plus a `unevaluated` sentinel for the same reason. (2) The CSV doctor's "target CSVs only" rule extends to backlinks.csv (third file, not competitor-folder coverage). (3) The credentials doctor's quota threshold reads from configuration, not hardcoded — consistent with the methodology's "constants become subroutine inputs" guidance. The new responsibility for `target-resolution` (collecting `target_site_tokens`) is non-trivial and inherits the trap I called out earlier: do not silently default to an empty block — block downstream subroutines that depend on it (specifically [16]) when the block is empty. `toxicity_window_days` defaults to 90 to match the user's quarterly cadence; per-target manifest may override.
- 2026-04-29: Body propagated per QA audit. The methodology back-edit now reads as one current brief: Position carries four numbered points (added warn-and-record justification-gate as #4); Recommended Direction has the `prep/justification-gate` YAML, the `prep/target-resolution` YAML extended with `target_site_tokens` and `toxicity_window_days` outputs and `empty-target-site-tokens` failure mode, the dispatch order shows all five subroutines, and a manifest schema example is now inline; Risks added empty-tokens-block, gate-as-theatre, window-default drift, and backlinks-quota underestimate; Checklist authoring/registration/manifest/verification all reflect the five-subroutine reality.
