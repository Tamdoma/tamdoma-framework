---
name: "validation/source-citation-check"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "validation"
description: |
  Blocking report validator that proves rendered team and client reports keep
  citation-bound analytical claims, reject folklore benchmark percentages,
  reject renderer placeholders, and reject invented vendor-signal values.
inputs:
  required:
    - key: "report_team_path"
      type: "path"
      description: "Rendered report-team.md to validate."
    - key: "report_client_path"
      type: "path"
      description: "Rendered report-client.md to validate."
    - key: "run_root"
      type: "path"
      description: "Current run root containing findings.json and link-grade artifacts; result files are written under its analysis/ subtree."
outputs_written:
  - path: "[run_root]/analysis/source-citation-team.json"
    type: "JSON"
  - path: "[run_root]/analysis/source-citation-client.json"
    type: "JSON"
outputs: []
---

# Subroutine: validation/source-citation-check

## Purpose

Hard-fail the analysis phase when `report-team.md` or `report-client.md` contains analytical claims that cannot be bound to the live citation resolver, unsupported percentage targets, renderer placeholder leakage, or rendered Ahrefs spam score values that do not exist in the run's normalized link-grade findings.

The validator reads both reports independently. A pass on one report does not excuse a failure in the other report.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `report_team_path` | path | The rendered team report. |
| `report_client_path` | path | The rendered client report. |
| `run_root` | path | Current run root, used to read `findings.json` and normalized link-grade artifacts when vendor-signal checks are needed. |

## Bound Contracts

Load and follow `libraries/citation-resolver-contract.md`. This validator does not reimplement citation resolution. It calls the resolver for every citation key it checks and surfaces resolver diagnostics verbatim:

```text
MISSING_KEY
DUPLICATE_KEY
INDEX_ROW_MISSING_FILE
CITATION_STRING_MISMATCH
MISSING_CAVEAT_FIELD
```

Resolve kits in this declaration order:

| namespace | index | execution state |
|---|---|---|
| `patent-reference` | `kit/patent-reference/INDEX.md` | live |
| `data-studies` | `kit/data-studies/INDEX.md` | live |
| `ahrefs-signal-reference` | `kit/ahrefs-signal-reference/INDEX.md` or fixture-local mock | live, fixture-local mock allowed for fixtures |
| `toxicity-rules` | `kit/toxicity-rules/INDEX.md` or fixture-local mock | fixture-local mock at implementation time |
| `spam-signals` | `kit/spam-signals/INDEX.md` or fixture-local mock | fixture-local mock at implementation time |
| `disavow-rules` | `kit/disavow-rules/INDEX.md` | live |

Fixture-local mock indexes are allowed only under the fixture being validated. Do not create live kit roots for sibling-owned namespaces in this issue.

## Claim Classes

Only these rendered claim classes are enforced:

| class | enforced rule |
|---|---|
| numeric | Must cite a resolver-backed key unless the value comes from `findings.json`, `link-grade` artifacts, the run manifest, or a rendered table count. |
| comparative | Must cite a resolver-backed key when comparing to a study, patent, rule, benchmark, or competitor population. |
| risk | Must cite a resolver-backed patent, disavow, toxicity, spam-signal, or Ahrefs-signal key. |
| prescription | Must cite a resolver-backed disavow, toxicity, spam-signal, or Ahrefs-signal key. |
| source statement | Must cite a resolver-backed key for source, study, patent, vendor, or rule provenance. |
| table row | Must carry a source citation when the row includes an enforceable rule, vendor-signal explanation, or disavow rationale. |

Narrative connective prose is out of scope unless it enters one of the classes above.

## Hard Rejects

Reject these folklore strings anywhere in either report:

```text
Branded 35-55%
Naked URL 15-25%
Generic 5-15%
Exact Match 5-15%
```

Reject unsupported target or benchmark ranges matching a percentage interval within 12 words of any of:

```text
target
benchmark
recommended
ideal
industry standard
should be
distribution
mix
range
```

The percentage interval pattern is:

```text
\b\d{1,3}\s*[-–]\s*\d{1,3}\s*%\b
```

The renderer contracts do not define a non-halting unresolved-citation placeholder. Still hard-reject these strings if they leak into a report:

```text
{{UNRESOLVED CITATION:
{{MISSING CITATION:
[UNRESOLVED CITATION:
[MISSING CITATION:
TODO:
TBD
<citation needed>
```

## Citation Scan

1. Read both reports.
2. Extract bracketed citation keys that match the six namespace prefixes from `libraries/citation-resolver-contract.md`.
3. Resolve each key through the shared resolver.
4. On resolver failure, emit the resolver diagnostic case verbatim.
5. For enforced claim classes, require a nearby resolved citation key in the same paragraph or table row.
6. On missing support for an enforced claim, emit `UNSUPPORTED_CLAIM`.

Closest-key hints are diagnostic only. Build a run-local cache shaped as `Map<kit_namespace, Set<citation_key>>`, loaded once per validation run from live indexes plus any fixture-local mocks. On `MISSING_KEY`, compute the Levenshtein-nearest citation key across the cache and include it in `detail.closest_key`.

## Vendor-Signal Integrity

Scope is narrow: rendered unsupported Ahrefs spam score claims fail. This validator does not re-run [15], [16], [11], or report rendering.

1. Read normalized link-grade findings from `[run_root]/link-grades.json` when present; otherwise read `link_grade_findings` from fixture `input.json`.
2. Join rendered link rows to `LinkGradeFinding.link.source_url`. Phase 1 found [15] is still a planning issue, so no live `link.normalized_url` contract exists yet.
3. For rendered `spam_score_raw` or explicitly labelled CSV-enrichment values, confirm the same value exists on the joined finding or its source link row.
4. Fail only invented null-source values with `VENDOR_SIGNAL_UNSUPPORTED`.
5. Do not flag `ungraded`, `null`, `n/a`, or explicitly unavailable values when the source finding records no vendor score.

## Disavow-Safety Integrity

Scope is narrow: prove the rendered and manifest-backed disavow surfaces do not turn a single detector into a Google upload line.

1. Read `manifest.disavow_summary` from `[run_root]/manifest.json` when present; otherwise read `disavow_summary` from fixture `input.json`.
2. Read rendered `disavow.txt` lines when present under `[run_root]/disavow.txt`; otherwise read fixture `disavow_outputs.disavow_txt`.
3. Every rendered non-comment `domain:` or URL line must join to one `disavow_summary.rendered_candidates[]` record with the same normalized entry.
4. Each rendered candidate must carry at least two distinct `detector_ids` drawn from `toxicity-tiering`, `ahrefs-spam-signals`, and `patent-source-topicality`.
5. Each rendered candidate must carry provenance entries for the detector IDs it claims.
6. No candidate in `rendered_candidates[]` or `single_detector_candidates[]` may include `source_scope: "competitor"`.
7. A candidate listed under `single_detector_candidates[]` must not appear in rendered `disavow.txt`.
8. For sponsored/UGC [15] candidates where matched signals do not include `is_spam === true`, a rendered line must include either [16] Tier 2/3 provenance or [08] patent-source-topicality provenance.

## Failure Record

Every validator failure uses this shape:

```typescript
interface SourceCitationCheckFailure {
  target_report: "report-team.md" | "report-client.md";
  line: number;
  case:
    | "MISSING_KEY"
    | "DUPLICATE_KEY"
    | "INDEX_ROW_MISSING_FILE"
    | "CITATION_STRING_MISMATCH"
    | "MISSING_CAVEAT_FIELD"
    | "FOLKLORE_PERCENTAGE"
    | "UNSUPPORTED_PERCENTAGE_TARGET"
    | "UNSUPPORTED_CLAIM"
    | "VENDOR_SIGNAL_UNSUPPORTED"
    | "PLACEHOLDER_LEAK"
    | "DISAVOW_SINGLE_DETECTOR"
    | "DISAVOW_MISSING_PROVENANCE"
    | "DISAVOW_COMPETITOR_SCOPE"
    | "DISAVOW_WITHHELD_RENDERED"
    | "DISAVOW_SPONSORED_UGC_UNSUPPORTED";
  matched_text: string;
  detail: Record<string, string>;
}
```

Any failure blocks the phase.

## Procedure

1. Validate `report_team_path`, `report_client_path`, and `run_root`; otherwise HALT `MISSING_INPUT: [key]`.
2. Load `libraries/citation-resolver-contract.md`.
3. Load live kit indexes and fixture-local mock indexes for the current fixture when present.
4. Validate `report-team.md` and `report-client.md` independently.
5. Validate disavow-safety integrity when disavow fixture data exists.
6. Emit all failures found for both reports and disavow outputs.
7. Write `[run_root]/analysis/source-citation-team.json` and `[run_root]/analysis/source-citation-client.json`, each with shape `{"report": "report-<side>.md", "status": "pass"|"fail", "findings": [<SourceCitationCheckFailure>...], "report_sha256": "<64-hex of report-<side>.md>"}`. `status` is `"pass"` only when `findings` is empty.
8. HALT `VALIDATION_FAIL: source-citation-check` when any failure exists.
9. Emit `VALIDATION_OK: source-citation-check` when both reports and disavow outputs pass.

## Outputs

Returns nothing. Writes the per-report result files under `[run_root]/analysis/`; they record `status` and `findings` so the analysis completion gate can verify a clean run.

## Implementation Notes

Phase 1 audit, 2026-05-04:

- Citation resolver diagnostics match the implementation brief exactly: `MISSING_KEY`, `DUPLICATE_KEY`, `INDEX_ROW_MISSING_FILE`, `CITATION_STRING_MISMATCH`, and `MISSING_CAVEAT_FIELD`.
- `libraries/caveat-banner-contract.md` binds the disavow caveat key to `disavow-justification-stance` through `kit/disavow-rules/INDEX.md`.
- Live kit roots at execution time are `patent-reference`, `data-studies`, `ahrefs-signal-reference`, `disavow-rules`, `humanizer-contract`, and `fixtures`. Live roots for `toxicity-rules` and `spam-signals` are absent; fixture-local mocks are used.
- `meta-update-skill-subroutines` exists as a local Claude skill at `.claude/skills/meta-update-skill-subroutines/`, but there is no shell command on PATH. Registration for this implementation is the `SKILL.md` dispatch table edit.
- The implementation brief named a nested `source-citation-check/SUBROUTINE.md` target, but the live dispatcher and `meta-update-skill-subroutines` contract require `subroutines/[partition]/[name].md`. This subroutine is therefore written at `subroutines/validation/source-citation-check.md`.
- [15] is still a planning issue in this worktree. It defines `LinkGradeFinding.link.source_url` and `link.target_url`, but no live `link.normalized_url` implementation. This validator pins `link.source_url` for fixture joins and documents that future [15] implementation may tighten this to its eventual normalized key.
- The renderer subroutines halt on resolver errors and do not define a successful unresolved-citation placeholder. The hard-reject list above covers likely placeholder leaks from renderer or manual back-edits.
- Existing fixture convention is artifact-driven: `INDEX.md`, `input.json`, expected artifacts, and report markdown. No per-fixture verifier script convention was found.
- No per-fixture sibling-surface metadata convention was found. Cross-cutting sibling provenance is centralized in `kit/fixtures/validation/INDEX.md`.
- No local historical sample run artifact was found; the folklore-percentage failure class is covered by `04-team-folklore-percentage/` and `05-client-folklore-percentage/`.

## Verification

- [ ] Both reports are validated independently.
- [ ] Resolver failures surface the resolver diagnostic enum verbatim.
- [ ] The four folklore percentage strings are unconditional hard failures.
- [ ] Unsupported target or benchmark percentage ranges fail.
- [ ] Enforced claim classes require nearby resolver-backed support.
- [ ] Placeholder leakage fails.
- [ ] Vendor-signal failures stay limited to invented unsupported spam score values.
- [ ] Target-scope-only disavow candidate pooling is enforced when fixture data is present.
- [ ] Every rendered disavow line has multi-detector provenance.
- [ ] Single-detector candidates are not written to `disavow.txt`.
- [ ] Sponsored/UGC disavow candidates without `is_spam === true` require [16] Tier 2/3 or [08] topicality corroboration.
- [ ] Fixture-local mocks are used for absent sibling kit namespaces.
- [ ] No live sibling-owned kit directories are created.

## HALT Conditions

- `HALT: MISSING_INPUT: [key]`
- `HALT: VALIDATION_FAIL: source-citation-check`
