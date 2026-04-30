# Planning Plan — 04 backlink-audit-input-prep

## User Intent Snapshot

**Requested change.** Wire the orchestrator's input-source selection step and the source-specific preflight doctors so the blueprint can run cleanly in either API mode (default) or CSV mode.

**Outcome sought.** The orchestrator asks at the very start of preflight whether to use the Ahrefs API or a user-supplied CSV. The choice is recorded in `manifest.json`. The target URL is then normalised and per-target vocabulary collected. In API mode, a credential-and-quota dry run runs against the normalised target; on success, the live pull proceeds without re-prompting. In CSV mode, the orchestrator verifies the expected files have been dropped into the resolved `seo/<site-slug>/backlink-pulls/<timestamp>/raw/` folder. The disavow-justification gate runs last, recording the analyst's verdict without blocking the phase.

**Why this matters now.** The seed's preflight phase is the first checkpoint in the blueprint. Without the source-selection question and the source-specific doctors, every downstream subroutine has to make assumptions about its input shape. [05] (data pulls), [07] (competitor pass), and the rest of the analysis tree all depend on `manifest.json` carrying the mode flag, the normalised target, the per-target vocabulary, and the disavow-justification record honestly.

**Constraints and exclusions.**
- API is the default. The orchestrator's prompt must not silently default to CSV.
- The credential-and-quota dry run is mandatory in API mode. It cannot be skipped on caller convenience.
- CSV mode does not pre-emptively check competitor folders here. Competitor presence is checked by [07]'s CSV-mode dispatch when competitor data is needed.
- Subroutines registered through `meta-update-skill-subroutines`, not by hand. Files must be dispatcher-compatible flat `subroutines/<partition>/<name>.md` form, not folder-style `subroutines/<partition>/<name>/SUBROUTINE.md`.
- Do not invent target-URL normalisation rules. Reuse any existing live helper if present; otherwise document the rules directly inside `prep/target-resolution`.

**Decision trigger.** Both consultants converged on the five subroutines, the orchestrator-question shape, the manifest.json schema for the mode flag and tokens block, the dispatch order, the failure semantics for each doctor, and the warn-and-record contract for the justification gate. User approves before I-draft.

## Scope

In scope (five subroutines, registered via `meta-update-skill-subroutines`):

- `prep/input-source-select` — orchestrator question, default API, idempotent. Records `input_source` in `manifest.json`.
- `prep/target-resolution` — mode-agnostic. Normalises target URL or domain. Writes `target_url`, `site_slug`, `target_resolved_at`, the `target_site_tokens` block (per-target vocabulary for [16] toxicity tiering), and `toxicity_window_days`.
- `prep/ahrefs-credentials-doctor` — API mode only. Validates API key and reads remaining quota against a cheap endpoint. Blocks the phase on insufficient quota using an explicit configured threshold.
- `prep/csv-ingest-doctor` — CSV mode only. Verifies presence of `raw/anchors.csv`, `raw/referring-domains.csv`, and `raw/backlinks.csv` under the resolved `seo/<site-slug>/backlink-pulls/<timestamp>/` path. Validates required-column presence against the canonical Ahrefs export schema.
- `prep/justification-gate` — warn-and-record gate. Asks the orchestrator the three Yes-criteria (manual action / known PBN-or-paid-link history / coordinated negative-SEO surge signal). Records `disavow_justification: { status, evidence, notes, recorded_at }` in `manifest.json`. Non-blocking: an unjustified state still proceeds, but downstream renderers and the disavow builder surface the unjustified status as an explicit caveat banner.

Out of scope:

- The actual data pulls ([05]).
- Competitor folder verification ([07]).
- The phase wiring inside the blueprint markdown ([14]).
- Row-level CSV content validation. Only required-column presence is verified here; row content gets normalised in [05] by `data/csv-normalise`.

## Non-goals

- Do not perform a real Ahrefs anchors pull during the credentials doctor. The dry run uses a cheap endpoint (e.g. user-info or quota balance), not anchors.
- Do not validate exact full-header equality or column order in CSV ingest. Validate required-column presence so legitimate Ahrefs exports do not get rejected when Ahrefs adds columns.
- Do not encode the orchestrator question as "API/CSV" only — phrase it so a future third source can be added without rewriting the question.
- Do not silently default to a quota threshold. The credentials doctor halts if no configured threshold is present.
- Do not silently switch input source based on stale raw files. `prep/input-source-select` is idempotent against an existing `manifest.json` value but does not auto-detect from filesystem state.

## Deliverables

Five flat dispatcher-compatible files registered via `meta-update-skill-subroutines`:

- `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/input-source-select.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/target-resolution.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/ahrefs-credentials-doctor.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/csv-ingest-doctor.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/justification-gate.md`

Registered subroutine IDs (two-segment, kebab-case):

- `prep/input-source-select`
- `prep/target-resolution`
- `prep/ahrefs-credentials-doctor`
- `prep/csv-ingest-doctor`
- `prep/justification-gate`

**Phase dispatch order:**

```
preflight start
  → prep/input-source-select         (asks API/CSV; writes input_source)
  → prep/target-resolution           (normalises URL; writes site_slug,
                                       target_url, target_site_tokens,
                                       toxicity_window_days)
  → if input_source == ahrefs-api:
      prep/ahrefs-credentials-doctor (validates key + quota; blocks on either)
    else if input_source == user-csv:
      prep/csv-ingest-doctor         (uses site_slug; validates target CSV
                                       presence + required headers)
  → prep/justification-gate          (records disavow_justification;
                                       NEVER blocks the phase)
preflight checkpoint
```

The user-facing first question is still the API/CSV prompt. `target-resolution` runs second so the CSV doctor can resolve `seo/<site-slug>/backlink-pulls/<timestamp>/raw/` paths from the manifest, and so API-mode failure logs name the normalised target consistently with CSV-mode logs.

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

**Field authorship and required-non-empty rules for `target_site_tokens`:**

- `domain_tokens` — *mechanically derived* from `target_url` (apex + www variants, optionally TLD-stripped). `prep/target-resolution` populates this automatically. Empty here is not a block reason.
- `brand_tokens` — *analyst-authored*. Required non-empty. Block on empty.
- `service_tokens` — *analyst-authored*. Required non-empty. Block on empty.
- `body_scrape_sentinels` — *analyst-authored*. Required non-empty. Block on empty.
- `location_tokens` — *analyst-authored*. Conditionally required when the target's tiering scheme uses geo signals; the subroutine contract documents when empty is acceptable.
- `competitor_domain_tokens` — *analyst-authored*. Conditionally required (mirrors location).
- `cluster_taxonomy` — *analyst-authored*. Conditionally required when [16]'s tiering scheme uses cluster signals.

The HALT condition `empty-target-site-tokens` is triggered specifically when any of `brand_tokens`, `service_tokens`, or `body_scrape_sentinels` is empty.

**Default values:**
- `toxicity_window_days`: 90 (matches the user's quarterly-cadence audit rhythm). Per-target manifest may override.
- `disavow_justification.status`: `unevaluated` until `justification-gate` runs.

**Failure semantics:**

- `prep/input-source-select` blocks on: user-cancelled, invalid-input-source. Idempotent: when `manifest.json` already carries a valid `input_source`, the subroutine reads and confirms the existing value rather than re-prompting; an explicit reset is required to switch.
- `prep/target-resolution` blocks on: empty-target, malformed-url, target-site-slug-mismatch, empty-target-site-tokens (any of `brand_tokens`, `service_tokens`, `body_scrape_sentinels` empty).
- `prep/ahrefs-credentials-doctor` blocks on: missing-api-key, invalid-api-key, missing-quota-threshold (no configured value), quota-below-threshold. The threshold is read from skill config or the blueprint's constraints block; if absent, the doctor HALTs rather than guessing a default. `SKILL.md` documents a recommended starting value plus the per-pull cost breakdown for anchors-by-subdomain, referring-domains, backlinks, and competitor-discovery pulls.
- `prep/csv-ingest-doctor` blocks on: missing-anchors-csv, missing-referring-domains-csv, missing-backlinks-csv, header-required-column-missing. Validates required-column presence only, not column order or full-header equality.
- `prep/justification-gate` does NOT block the phase regardless of recorded status. Hard-fails only on user-cancelled (analyst declined to answer) or invalid-evidence-string (closed enum). Status enum: `justified` / `unjustified-with-override` / `unevaluated`. Evidence enum: `manual-action` / `known-pbn-history` / `coordinated-negative-seo-surge` / `none`.

## Inputs reviewed

- `issues/P-draft-seo-backlink-portfolio-blueprint.md` (parent seed).
- `issues/buffaloexterminators.com-toxic-link-methodology_2026-04-29.md` (user-provided methodology document).
- `.claude/skills/meta-update-skill-subroutines/SKILL.md` (registration contract: two-segment IDs, flat target paths, halt-conditions schema).
- `.claude/skills/test-audit-technical-seo/subroutines/` (live flat-form precedent: `prep/compute-audit-batches.md`, `phases/whole-skill-setup.md`, etc.).

## Findings

- The seed mandates API as the default. The orchestrator prompt must make that obvious without being condescending: `Pull backlink data through the Ahrefs API or ingest user-supplied CSVs?` with `[1] Ahrefs API (default)` and a clear default keystroke.
- `meta-update-skill-subroutines` Step 6 writes subroutine files to `[target_skill_path]/subroutines/[partition]/[name].md`. The schema requires exactly two kebab-case segments in `subroutine_id`. Folder-style `subroutines/<partition>/<name>/SUBROUTINE.md` is NOT dispatcher-compatible. The live `test-audit-technical-seo/subroutines/` tree confirms the flat shape across all partitions.
- The previously cited reference `seo-spider-preflight/SUBROUTINE.md` does not exist in this worktree. The closest live setup precedent is `test-audit-technical-seo/subroutines/phases/whole-skill-setup.md` plus the flat subroutine files under `subroutines/<partition>/<name>.md`. Reuse any existing live URL-normalisation helper if found; otherwise document the rules directly inside `prep/target-resolution` and verify the rules match the technical SEO setup behaviour where applicable.
- The CSV doctor's input paths embed `<site-slug>` (e.g. `seo/<site-slug>/backlink-pulls/<timestamp>/raw/anchors.csv`). `<site-slug>` is produced by `prep/target-resolution`. Therefore `target-resolution` must run before the CSV doctor; the dispatch order places target-resolution second for both modes.
- The seed does not pin a quota threshold. A blocking external doctor cannot rely on a vague "sensible default"; the doctor reads from configuration and HALTs if no configured value is present. `SKILL.md` carries the recommended starting number plus the per-pull cost breakdown so an analyst can size it correctly.
- `target_site_tokens` is a real precondition for [16]'s toxicity classifier. An empty block silently produces nonsense tiering. The block-on-empty rule is scoped to the three analyst-authored fields the classifier cannot work without; mechanically-derived `domain_tokens` is auto-populated and not a block reason.
- The justification gate is the easiest subroutine to convert into "click yes to proceed" theatre. The closed evidence enum (`manual-action` / `known-pbn-history` / `coordinated-negative-seo-surge` / `none`) is what makes the gate honest. `none` produces `unjustified-with-override`, which surfaces a caveat banner downstream — the cost of skipping shows up in the analyst's own deliverable.

## Judge synthesis

Both consultants converged on the substantive shape: five subroutines, `input_source` as a string enum with API as default, separate API and CSV doctors, mode-agnostic `target-resolution` that owns `target_site_tokens`, and a non-blocking `justification-gate` with closed enums. The rebuttal round resolved every tactical disagreement without escalation:

1. **Path model — flat, not folder-style.** Codex flagged that `meta-update-skill-subroutines` writes flat `subroutines/<partition>/<name>.md` files and Claude's `SUBROUTINE.md` references would not be dispatcher-compatible. Verified against the live registration contract and the `test-audit-technical-seo` tree. Plan adopts flat paths and two-segment IDs throughout.

2. **Stale technical-SEO reference.** The cited `seo-spider-preflight/SUBROUTINE.md` does not exist. Codex's pragmatic resolution wins: reuse any existing live URL-normalisation helper if found, otherwise document the rules directly inside `prep/target-resolution`. The reference target is now the live flat subroutines tree plus `phases/whole-skill-setup.md`.

3. **Sequencing — `target-resolution` before the source-specific doctor.** Both rebuttals agreed. The reason is load-bearing rather than cosmetic: the CSV doctor's input paths embed `<site-slug>`, which is produced by `target-resolution`. Plan adopts `input-source-select → target-resolution → source-doctor → justification-gate` for both modes. The user-facing first question is unchanged.

4. **Quota threshold — explicit configured value or HALT.** Both rebuttals agreed "sensible default" is too loose for a blocking external doctor. Plan adopts: read from skill config or the blueprint's constraints block; HALT on missing-quota-threshold; document a recommended starting number in `SKILL.md` for analyst guidance, not as a code-level fallback.

5. **`target_site_tokens` field-by-field authorship split.** Both rebuttals agreed the block needed structure. `domain_tokens` is mechanically derived from `target_url`. `brand_tokens`, `service_tokens`, and `body_scrape_sentinels` are analyst-authored and required non-empty (block on empty). `location_tokens`, `competitor_domain_tokens`, and `cluster_taxonomy` are conditionally required.

6. **Re-entrant preflight idempotence — narrow scope.** Both rebuttals agreed `prep/input-source-select` should be idempotent against an existing valid `input_source` in `manifest.json` but must not auto-detect from stale filesystem state. Switching sources requires an explicit reset.

7. **CSV header validation strictness.** Both rebuttals agreed the doctor validates required-column presence, not exact full-header equality or column order. This protects [05]'s normaliser without false-blocking on Ahrefs schema additions.

8. **Justification-gate enums and caveat-banner restated in the implementation brief.** Both rebuttals agreed the implementation plan must restate the closed enums and the never-blocks rule explicitly so an implementer cannot accidentally convert the gate into a hard stop.

No unresolved fork remains. The synthesised plan is ready for user approval before I-draft.

## Decision

Proceed with the five-subroutine preflight design as specified above:

- Five flat files at `subroutines/prep/<name>.md` registered through `meta-update-skill-subroutines` with two-segment IDs.
- Dispatch order: `input-source-select` → `target-resolution` → source-specific doctor (`ahrefs-credentials-doctor` for API, `csv-ingest-doctor` for CSV) → `justification-gate`.
- `manifest.json` is the single handoff surface, carrying `input_source`, `site_slug`, `target_url`, `target_resolved_at`, `preflight_doctor_status`, `preflight_doctor_notes`, `target_site_tokens` (with field-by-field authorship rules), `toxicity_window_days` (default 90), and `disavow_justification`.
- Quota threshold is configuration-driven; doctor HALTs on missing-quota-threshold. `SKILL.md` documents recommended starting value and per-pull cost breakdown.
- CSV doctor validates required-column presence only; checks anchors.csv, referring-domains.csv, backlinks.csv; does not touch competitor folders.
- Justification gate records the analyst's verdict in a closed evidence enum; phase continues regardless of status; downstream renderers ([12]) and disavow files ([11]) carry an explicit caveat banner when status is not `justified`.

## Detailed checklist

**Workstream A — References and pre-work.**
- [ ] Read `meta-update-skill-subroutines/SKILL.md` for registration inputs, the `[partition]/[name]` ID schema, and Step 6 path rules.
- [ ] Inspect `test-audit-technical-seo/subroutines/` for live flat-form precedent (e.g. `prep/compute-audit-batches.md`, `phases/whole-skill-setup.md`).
- [ ] Search the live tree for any existing URL-normalisation helper. If found, reuse it from `prep/target-resolution`. If not, document the normalisation rules directly inside `prep/target-resolution` and verify they align with technical SEO setup behaviour where applicable.
- [ ] Capture the canonical Ahrefs export required-column set from the existing Buffalo run (`.spec/workspaces/seo/deliverables/`).

**Workstream B — Author subroutine specs and files (flat dispatcher-compatible form).**
- [ ] `prep/input-source-select` — orchestrator question with API as default and `[1]/[2]` keystroke options. Idempotent against existing `manifest.json` value; requires explicit reset to switch.
- [ ] `prep/target-resolution` — mode-agnostic. URL normalisation. Writes `target_url`, `site_slug`, `target_resolved_at`, `target_site_tokens` (with field-by-field authorship rules), `toxicity_window_days` (default 90).
- [ ] `prep/ahrefs-credentials-doctor` — API-mode-only. API key validation against env. Quota dry run against cheap endpoint. Threshold read from skill config or blueprint constraints; HALT on missing-quota-threshold.
- [ ] `prep/csv-ingest-doctor` — CSV-mode-only. Reads `site_slug` from manifest. Verifies presence of anchors.csv, referring-domains.csv, backlinks.csv under `seo/<site-slug>/backlink-pulls/<timestamp>/raw/`. Required-column presence validation only.
- [ ] `prep/justification-gate` — non-blocking gate. Three Yes-criteria orchestrator prompt. Records `disavow_justification { status, evidence, notes, recorded_at }`. Closed evidence enum. Phase continues regardless of status.

**Workstream C — Registration.**
- [ ] Run `meta-update-skill-subroutines` once per subroutine spec to register all five under `test-audit-backlink-portfolio`.
- [ ] Verify each subroutine file lands at the dispatcher-compatible path `subroutines/prep/<name>.md`.
- [ ] Verify `SKILL.md`'s subroutine table contains all five entries, sorted lexicographically.

**Workstream D — Verification.**
- [ ] Manifest schema is documented in each subroutine's contract.
- [ ] API mode runs `input-source-select → target-resolution → ahrefs-credentials-doctor → justification-gate`.
- [ ] CSV mode runs `input-source-select → target-resolution → csv-ingest-doctor → justification-gate`.
- [ ] Each doctor's failure mode is documented and emits a structured block reason in `manifest.json`.
- [ ] `prep/target-resolution` writes `domain_tokens` mechanically from `target_url` and surfaces an empty-block HALT only when any of `brand_tokens`, `service_tokens`, or `body_scrape_sentinels` is empty.
- [ ] `toxicity_window_days` defaults to 90 and the per-target manifest override path is documented.
- [ ] `prep/ahrefs-credentials-doctor` HALTs on `missing-quota-threshold` when no configured value is present; threshold is configuration-driven, not hardcoded; recommended starting value and per-pull cost breakdown documented in `SKILL.md`.
- [ ] `prep/csv-ingest-doctor` validates required-column presence only (not column order or full-header equality).
- [ ] `prep/csv-ingest-doctor` does not touch competitor folders.
- [ ] `prep/input-source-select` is idempotent: reads existing `input_source` and confirms; explicit reset required to switch; no silent mode-switching from stale filesystem state.
- [ ] `prep/justification-gate` does NOT block, even when status is `unjustified-with-override`.
- [ ] Caveat-banner contract: when `disavow_justification.status != "justified"`, [12]'s renderers show an explicit banner; [11]'s disavow file headers carry a comment indicating unjustified-with-override status.
- [ ] Implementation brief restates the justification-gate status enum, evidence enum, never-blocks rule, and caveat-banner contract explicitly so the implementer cannot accidentally convert the gate into a hard stop.

## Acceptance criteria

This sub-issue lands when:

1. Five flat dispatcher-compatible files exist at `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/<name>.md`.
2. All five are registered through `meta-update-skill-subroutines` with two-segment `prep/<name>` IDs and appear in `SKILL.md`'s subroutine table.
3. The orchestrator question is API-defaulted, explicitly phrased, and idempotent against an existing `manifest.json` value.
4. `manifest.json` carries `input_source` as a string with two enumerated values (`ahrefs-api`, `user-csv`).
5. `prep/target-resolution` runs second in both modes; the CSV doctor reads `site_slug` from manifest.
6. The credentials doctor blocks on missing key, invalid key, missing-quota-threshold, or quota below threshold; threshold is configuration-driven, not hardcoded; raised to cover anchors + referring-domains + backlinks + competitor-discovery pulls.
7. The CSV doctor blocks on missing target CSVs (anchors, referring-domains, backlinks) or required-column-missing. Does not check competitor folders.
8. `prep/target-resolution` writes a populated `target_site_tokens` block with field-by-field authorship; HALTs on `empty-target-site-tokens` when any of `brand_tokens`, `service_tokens`, or `body_scrape_sentinels` is empty. `toxicity_window_days` defaults to 90.
9. `prep/justification-gate` records `disavow_justification` with closed status and evidence enums; phase continues regardless of status. Caveat-banner contract documented for [11] and [12].
10. The manifest schema is the canonical preflight contract; downstream subroutines bind to it.

## Done means

The blueprint can run preflight from "user invokes blueprint" to "phase clears". On API mode, the credentials doctor either clears or blocks with a structured reason. On CSV mode, the ingest doctor either clears or blocks with a structured reason. In both modes, the target URL is normalised, `target_site_tokens` is populated with the analyst-authored fields, `toxicity_window_days` is recorded, and `disavow_justification` carries the analyst's verdict. Every downstream subroutine reads `input_source` and dispatches accordingly; every downstream renderer or builder reads `disavow_justification.status` and surfaces the caveat banner when not `justified`.

## Addendum log

- 2026-04-29: Imported from parent seed. Initial planning brief drafted.
- 2026-04-29: Cross-reference back-edit from new sub-issue [15] backlink-audit-link-grading. `csv-ingest-doctor` must also validate `raw/backlinks.csv` presence and headers in CSV mode (third file alongside anchors.csv and referring-domains.csv). The credentials doctor's quota minimum must account for the additional Ahrefs Backlinks pull (more expensive endpoint than anchors-by-subdomain). Update the subroutine contracts during this sub-issue's I-draft, not retroactively.
- 2026-04-29: Cross-reference back-edit from new sub-issue [16] backlink-audit-toxicity-tiering and from the user-provided methodology document (`issues/buffaloexterminators.com-toxic-link-methodology_2026-04-29.md`). Three additions: (1) New subroutine `prep/justification-gate` — non-blocking, records `disavow_justification: { status, evidence, notes, recorded_at }` in manifest.json. Status enum: `justified` / `unjustified-with-override` / `unevaluated`. Phase continues either way; downstream renderers and the disavow file surface unjustified status as an explicit caveat banner. (2) Manifest schema gains `toxicity_window_days` (default 90, matches user's quarterly-cadence audit rhythm). Per-target manifest may override. (3) Manifest schema gains `target_site_tokens` block carrying domain_tokens, brand_tokens, location_tokens, service_tokens, competitor_domain_tokens, body_scrape_sentinels, and cluster_taxonomy. `target-resolution` is back-edited to collect and write this block. The block is required for [16]'s toxicity-tiering subroutine; an empty block blocks [16] (the analyst must author per-target vocabulary before the toxicity classifier runs).
- 2026-04-30: Independent planning positions written by Claude and Codex. Both converged on the five-subroutine shape, the string `input_source` flag, separate doctors, mode-agnostic `target-resolution`, and the non-blocking `justification-gate` with closed enums.
- 2026-04-30: Rebuttal round completed. Claude conceded six tactical points to Codex (flat path model, refreshed technical-SEO reference, target-resolution-before-doctor sequencing, explicit-configured-quota-threshold-with-HALT, field-by-field `target_site_tokens` split, justification-gate enum restatement in the implementation brief). Codex confirmed alignment on the behavioural contract and reinforced the path-contract correction as the largest execution blocker.
- 2026-04-30: Synthesis pass. plan.md rewritten as one current brief reflecting the merged decisions. No unresolved forks; awaiting user approval before I-draft. Key changes from the pre-synthesis brief: (1) deliverables list converted from folder-style `SUBROUTINE.md` to flat dispatcher-compatible `subroutines/prep/<name>.md` paths; (2) dispatch order updated to `input-source-select → target-resolution → source-doctor → justification-gate` for both modes; (3) `target_site_tokens` field-by-field authorship rules explicit, with HALT scoped to the three required analyst-authored fields; (4) quota threshold contract tightened to "explicit configured value or HALT", with `SKILL.md` documenting the recommended starting number; (5) CSV header validation scoped to required-column presence; (6) `prep/input-source-select` idempotence rule narrowed (no auto-detection from stale filesystem state); (7) stale `seo-spider-preflight/SUBROUTINE.md` reference replaced with the live flat-form precedent under `test-audit-technical-seo/subroutines/`.
