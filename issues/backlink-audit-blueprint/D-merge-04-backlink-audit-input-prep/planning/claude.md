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

Codex's independent position lands close to mine on the substantive shape — five subroutines, `input_source` as a string, separate API and CSV doctors, mode-agnostic `target-resolution` carrying `target_site_tokens`, non-blocking `justification-gate`. The disagreements are real but tactical, not architectural. Two are factual corrections I should have caught; two are sequencing/specificity refinements; one is a documentation concern I want to add into the brief explicitly. Taking them in order.

**1. Path model: concede in full.** Codex is right and my plan is wrong. I checked `meta-update-skill-subroutines/SKILL.md` — Step 6 writes to `[target_skill_path]/subroutines/[partition]/[name].md` and the schema requires exactly two kebab-case segments in `subroutine_id`. The live `test-audit-technical-seo/subroutines/` tree confirms it: `prep/compute-audit-batches.md`, `phases/whole-skill-setup.md`, etc. — flat files, no folder-style `SUBROUTINE.md`. My plan repeatedly named `subroutines/prep/<name>/SUBROUTINE.md` paths, which would either be silently ignored by the dispatcher or require a manual table patch outside `meta-update-skill-subroutines`. The synthesized `plan.md` must replace every `subroutines/prep/<name>/SUBROUTINE.md` reference with the flat `subroutines/prep/<name>.md` form, and the registered IDs stay as the two-segment `prep/<name>` pairs. This change touches Workstream B authoring bullets, the YAML examples in Recommended Direction, and the Authoring/Verification checklist sections.

**2. Stale technical-SEO reference: concede in full.** I cited `seo-spider-preflight/SUBROUTINE.md` as the target-resolution mirror, but that path does not exist in this worktree. The closest live precedent is the flat structure under `test-audit-technical-seo/subroutines/` plus the phase-level orchestration in `subroutines/phases/whole-skill-setup.md`. The "mirror existing normalisation logic" intent stands — what we're avoiding is divergent URL normalisation across blueprints — but the reference target needs to change. I'll re-anchor the pre-work checklist to read the live flat-form subroutines under `test-audit-technical-seo/subroutines/` and `whole-skill-setup.md` for setup-phase orchestration shape. If a `target-resolution` analogue exists under a different name, the implementation plan should call out the actual filename rather than perpetuate a stale folder-style reference.

**3. Sequencing — `target-resolution` before the source-specific doctor: concede, and stronger than Codex argues.** Codex calls this "a small sequencing change that improves traceability." It's actually load-bearing for CSV mode. The CSV doctor's input paths are `seo/<site-slug>/backlink-pulls/<timestamp>/raw/anchors.csv` (and the two siblings). `<site-slug>` is produced by `target-resolution`. Without `target-resolution` running first, the CSV doctor either has no canonical site_slug to resolve its paths against, or it has to re-derive site_slug locally, which duplicates normalisation logic and recreates the divergence risk I flagged in my Risks section. For API mode the dependency is softer (the credentials doctor only hits user-info / quota), but moving target-resolution earlier makes API-mode failure logs name the normalized target consistently with CSV-mode logs. The synthesized dispatch order should be:

```
preflight start
  → prep/input-source-select         (writes input_source)
  → prep/target-resolution           (writes site_slug, target_url,
                                       target_site_tokens, toxicity_window_days)
  → if input_source == ahrefs-api:
      prep/ahrefs-credentials-doctor
    else if input_source == user-csv:
      prep/csv-ingest-doctor          (uses site_slug from manifest)
  → prep/justification-gate
preflight checkpoint
```

The user-facing question order does not change — `input-source-select` is still first, the user still gets the API/CSV prompt before anything else. Only the internal dispatch order between the source-doctor and target-resolution flips.

**4. Quota threshold specificity: concede with a stronger contract.** Codex says "sensible default" is too loose for a blocking external doctor. Agreed. The honest choices are (a) pin an explicit numeric threshold inside `prep/ahrefs-credentials-doctor`'s contract, or (b) require an explicit configured value and HALT when it is missing. I lean toward (b) for the implementation contract, with (a) as the documented recommended-starting-value in `SKILL.md` guidance, not as a code-level fallback. Reasoning: the threshold is workload-dependent (anchors-by-subdomain + referring-domains + backlinks + competitor-discovery), and silently consuming a guessed default during a blocking gate is the same anti-pattern we just rejected for input-source auto-detection. The synthesized brief should change "sensible default in SKILL.md" to "explicit configured threshold; HALT on missing", with `SKILL.md` carrying a recommended starting number plus the per-pull cost breakdown so the analyst can size it. This also moves "Decision framing 2 — minimum quota threshold" from "read from constraints or fallback default" to "read from configuration; HALT if absent."

**5. `target_site_tokens` field-by-field contract: concede and refine.** Codex's worry is that the tokens block becomes a vague catch-all. My plan said "block on empty" but did not distinguish mechanically-derivable fields from analyst-authored fields. The explicit split for `prep/target-resolution`'s contract:

- `domain_tokens`: **mechanically derived** from `target_url` (apex + www variants, possibly TLD strip). `target-resolution` populates this automatically; not a block reason if other fields are populated.
- `brand_tokens`, `location_tokens`, `service_tokens`, `competitor_domain_tokens`, `body_scrape_sentinels`: **analyst-authored**. The orchestrator must prompt for these (or accept them via inputs from a per-target config). Empty across all of these is the block condition for `empty-target-site-tokens`.
- `cluster_taxonomy`: **analyst-authored**. Empty allowed when `cluster_taxonomy` is genuinely not used by [16]'s tiering scheme for this run; the subroutine contract must document when empty is acceptable rather than letting it silently default.

The block rule should be: HALT on `empty-target-site-tokens` when any of `brand_tokens`, `service_tokens`, or `body_scrape_sentinels` is empty. Those are the three [16]'s tiering classifier cannot do useful work without. Location, competitor-domain, and cluster taxonomy are conditionally required depending on whether the per-target methodology uses them.

**6. Justification-gate enum and caveat-banner restated in the implementation plan: concede.** Codex's concern is that an implementer reads the implementation brief in isolation and converts the gate into a hard stop, or replaces the closed evidence enum with a free-text field. The fix is documentation duplication for the right reason: the implementation plan should restate the status enum (`justified` / `unjustified-with-override` / `unevaluated`), the evidence enum (`manual-action` / `known-pbn-history` / `coordinated-negative-seo-surge` / `none`), the never-blocks-the-phase rule, and the caveat-banner contract for [11] and [12]. This is the one place where carrying decisions forward into the implementation brief is worth the redundancy.

**Where I stay put.** Codex did not push on the four substantive positions — `input_source` as string, CSV doctor scoped to target CSVs only, doctors stay separate, justification-gate non-blocking — and I see no reason to soften any of them. The Simpler Alternative Codex floated (combined `source-doctor` branching internally) was rejected by Codex itself for the same reason I'd reject it: the failure semantics for "missing API key" and "missing local CSV" are different evidence, and merging them produces a multi-mode unit at exactly the boundary where the blueprint needs a clean split.

**Net effect on the synthesized plan.** Six concrete edits flow out of this rebuttal:

1. Replace folder-style `SUBROUTINE.md` paths with flat `subroutines/prep/<name>.md` everywhere in the brief.
2. Re-anchor the technical-SEO reference from `seo-spider-preflight/SUBROUTINE.md` to the live flat subroutines under `test-audit-technical-seo/subroutines/` plus `subroutines/phases/whole-skill-setup.md`.
3. Move `prep/target-resolution` ahead of the source-specific doctor in the dispatch order; document that the CSV doctor reads `site_slug` from manifest.
4. Tighten the quota threshold contract from "sensible default" to "explicit configured threshold; HALT if absent", with a recommended starting value in `SKILL.md`.
5. Split `target_site_tokens` into mechanically-derived vs analyst-authored fields in the `prep/target-resolution` contract; redefine the empty-block HALT condition as missing `brand_tokens`, `service_tokens`, or `body_scrape_sentinels`.
6. Restate the justification-gate enums and caveat-banner contract in the implementation brief explicitly so the implementer cannot accidentally convert it to a hard stop.

None of these are architecture changes. The five-subroutine, string-flag, separate-doctors, mode-agnostic-target-resolution, non-blocking-gate shape stands. Synthesis can proceed cleanly once Codex confirms the rebuttal pass.

## Addendum Log

- 2026-04-29: Initial independent planning position written from the parent seed.
- 2026-04-29: Cross-reference back-edit from new sub-issue [16] backlink-audit-toxicity-tiering and the user-provided methodology document. Five subroutines now (added `justification-gate`). The original three positions still hold and extend additively: (1) `input_source` stays a string for extensibility; the new `disavow_justification.status` field uses three enumerated values plus a `unevaluated` sentinel for the same reason. (2) The CSV doctor's "target CSVs only" rule extends to backlinks.csv (third file, not competitor-folder coverage). (3) The credentials doctor's quota threshold reads from configuration, not hardcoded — consistent with the methodology's "constants become subroutine inputs" guidance. The new responsibility for `target-resolution` (collecting `target_site_tokens`) is non-trivial and inherits the trap I called out earlier: do not silently default to an empty block — block downstream subroutines that depend on it (specifically [16]) when the block is empty. `toxicity_window_days` defaults to 90 to match the user's quarterly cadence; per-target manifest may override.
- 2026-04-29: Body propagated per QA audit. The methodology back-edit now reads as one current brief: Position carries four numbered points (added warn-and-record justification-gate as #4); Recommended Direction has the `prep/justification-gate` YAML, the `prep/target-resolution` YAML extended with `target_site_tokens` and `toxicity_window_days` outputs and `empty-target-site-tokens` failure mode, the dispatch order shows all five subroutines, and a manifest schema example is now inline; Risks added empty-tokens-block, gate-as-theatre, window-default drift, and backlinks-quota underestimate; Checklist authoring/registration/manifest/verification all reflect the five-subroutine reality.
- 2026-04-30: Rebuttal addendum written against Codex's independent position. Verified two factual claims against the live repo: `meta-update-skill-subroutines` writes flat `subroutines/[partition]/[name].md` files (Step 6 of `SKILL.md`), and `seo-spider-preflight/SUBROUTINE.md` does not exist in this worktree. Conceded six points: flat path model, refreshed technical-SEO reference, target-resolution-before-source-doctor sequencing (CSV doctor depends on `site_slug`), explicit-configured-quota-threshold-with-HALT, field-by-field `target_site_tokens` split (mechanically-derived `domain_tokens` vs analyst-authored brand/service/sentinels with HALT on the latter being empty), and restating justification-gate enums plus caveat-banner contract in the implementation brief. Held position on the four core decisions (string flag, target-CSV-only scope, separate doctors, non-blocking gate). Architecture unchanged; six concrete plan edits flow from the rebuttal.
