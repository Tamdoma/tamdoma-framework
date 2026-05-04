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
      description: "Current run root containing findings.json and link-grade artifacts."
outputs_written: []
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
| `ahrefs-signal-reference` | `kit/ahrefs-signal-reference/INDEX.md` or fixture-local mock | fixture-local mock at implementation time |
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

1. Read normalized link-grade findings from `<run_root>/link-grades.json` when present; otherwise read `link_grade_findings` from fixture `input.json`.
2. Join rendered link rows to `LinkGradeFinding.link.source_url`. Phase 1 found [15] is still a planning issue, so no live `link.normalized_url` contract exists yet.
3. For rendered `SS`, `Spam Score`, or `spam_score_raw` values, confirm the same value exists on the joined finding or its source link row.
4. Fail only invented null-source values with `VENDOR_SIGNAL_UNSUPPORTED`.
5. Do not flag `ungraded`, `null`, `n/a`, or explicitly unavailable values when the source finding records no vendor score.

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
    | "PLACEHOLDER_LEAK";
  matched_text: string;
  detail: Record<string, string>;
}
```

Any failure blocks the phase.

## Procedure

1. Validate `report_team_path`, `report_client_path`, and `run_root`; otherwise HALT `MISSING_INPUT: <key>`.
2. Load `libraries/citation-resolver-contract.md`.
3. Load live kit indexes and fixture-local mock indexes for the current fixture when present.
4. Validate `report-team.md` and `report-client.md` independently.
5. Emit all failures found for both reports.
6. HALT `VALIDATION_FAIL: source-citation-check` when any failure exists.
7. Emit `VALIDATION_OK: source-citation-check` when both reports pass.

## Outputs

Returns nothing. Emits no findings on success.

## Implementation Notes

Phase 1 audit, 2026-05-04:

- Citation resolver diagnostics match the implementation brief exactly: `MISSING_KEY`, `DUPLICATE_KEY`, `INDEX_ROW_MISSING_FILE`, `CITATION_STRING_MISMATCH`, and `MISSING_CAVEAT_FIELD`.
- `libraries/caveat-banner-contract.md` binds the disavow caveat key to `disavow-justification-stance` through `kit/disavow-rules/INDEX.md`.
- Live kit roots at execution time are `patent-reference`, `data-studies`, `disavow-rules`, `humanizer-contract`, and `fixtures`. Live roots for `ahrefs-signal-reference`, `toxicity-rules`, and `spam-signals` are absent; fixture-local mocks are used.
- `meta-update-skill-subroutines` exists as a local Claude skill at `.claude/skills/meta-update-skill-subroutines/`, but there is no shell command on PATH. Registration for this implementation is the `SKILL.md` dispatch table edit.
- The implementation brief named a nested `source-citation-check/SUBROUTINE.md` target, but the live dispatcher and `meta-update-skill-subroutines` contract require `subroutines/<partition>/<name>.md`. This subroutine is therefore written at `subroutines/validation/source-citation-check.md`.
- [15] is still a planning issue in this worktree. It defines `LinkGradeFinding.link.source_url` and `link.target_url`, but no live `link.normalized_url` implementation. This validator pins `link.source_url` for fixture joins and documents that future [15] implementation may tighten this to its eventual normalized key.
- The renderer subroutines halt on resolver errors and do not define a successful unresolved-citation placeholder. The hard-reject list above covers likely placeholder leaks from renderer or manual back-edits.
- Existing fixture convention is artifact-driven: `INDEX.md`, `input.json`, expected artifacts, and report markdown. No per-fixture verifier script convention was found.
- No per-fixture sibling-surface metadata convention was found. Cross-cutting sibling provenance is centralized in `kit/fixtures/validation/INDEX.md`.
- No local historical Buffalo run artifact was found; the Buffalo failure class is covered by `04-team-folklore-percentage/` and `05-client-folklore-percentage/`.

## Verification

- [ ] Both reports are validated independently.
- [ ] Resolver failures surface the resolver diagnostic enum verbatim.
- [ ] The four folklore percentage strings are unconditional hard failures.
- [ ] Unsupported target or benchmark percentage ranges fail.
- [ ] Enforced claim classes require nearby resolver-backed support.
- [ ] Placeholder leakage fails.
- [ ] Vendor-signal failures stay limited to invented unsupported spam score values.
- [ ] Fixture-local mocks are used for absent sibling kit namespaces.
- [ ] No live sibling-owned kit directories are created.

## HALT Conditions

- `HALT: MISSING_INPUT: <key>`
- `HALT: VALIDATION_FAIL: source-citation-check`
