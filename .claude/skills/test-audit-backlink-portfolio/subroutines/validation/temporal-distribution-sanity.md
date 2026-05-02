---
name: "validation/temporal-distribution-sanity"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "validation"
description: |
  Postcondition validator that proves the patent surge detector ran with required
  temporal metrics on first_seen input.
inputs:
  required:
    - key: "patent_findings"
      type: "PatentFinding[]"
      description: "All PatentFinding values produced earlier in the analysis phase."
outputs_written: []
outputs: []
---

# Subroutine: validation/temporal-distribution-sanity

## Purpose

Hard-fail the analysis phase when `analysis/patent-surge-detection` was skipped or emitted findings without the required first-seen temporal metrics. This validator emits no findings.

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `patent_findings` | `PatentFinding[]` | All patent findings produced earlier in the analysis phase. |

## Validator Contract

1. Filter `patent_findings` to `detector_id == "patent-surge-detection"`.
2. If the filtered list is empty, HALT `SANITY_FAIL: temporal-distribution-sanity: missing-surge-output: <detail>`.
3. For each filtered finding, assert `evidence.metrics` contains:
   - `window_start` (string, ISO date)
   - `window_end` (string, ISO date)
   - `daily_counts` (`number[]`, length > 0)
   - `input_row_count` (number, `>= 0`)
   - `first_seen_row_count` (number, `>= 0`)
4. On any missing field, HALT `SANITY_FAIL: temporal-distribution-sanity: missing-temporal-metrics: <finding_index>:<field_name>`.
5. On empty `daily_counts`, HALT `SANITY_FAIL: temporal-distribution-sanity: empty-daily-counts: <finding_index>`.
6. If `first_seen_row_count > 0 && sum(daily_counts) === 0`, HALT `SANITY_FAIL: temporal-distribution-sanity: first-seen-not-counted: <finding_index>`.
7. On full success, emit one log line `SANITY_OK: temporal-distribution-sanity` and return silently.

The HALT format is:

```text
HALT: SANITY_FAIL: temporal-distribution-sanity: <reason-label>: <detail>
```

`<reason-label>` is one of `missing-surge-output`, `missing-temporal-metrics`, `empty-daily-counts`, or `first-seen-not-counted`.

## Procedure

1. Validate `patent_findings`; otherwise HALT `MISSING_INPUT: patent_findings`.
2. Apply the filter and assertions in the order listed in the validator contract.
3. Halt the phase on the first hard fail with the structured HALT message.
4. On full success, emit `SANITY_OK: temporal-distribution-sanity` and return.

## Outputs

Returns nothing. Emits no findings.

## Verification

After completion, verify:

- [ ] All four hard-fail reasons are listed and distinguishable.
- [ ] HALT format matches `HALT: SANITY_FAIL: temporal-distribution-sanity: <reason-label>: <detail>`.
- [ ] Validator emits no findings on success.
- [ ] Validator does not modify `patent_findings`.
- [ ] HALT messages include the failing finding's index and, where applicable, the offending field name.

## HALT Conditions

- `HALT: MISSING_INPUT: patent_findings` - Required input missing.
- `HALT: SANITY_FAIL: temporal-distribution-sanity: missing-surge-output: <detail>` - No surge detector finding was emitted.
- `HALT: SANITY_FAIL: temporal-distribution-sanity: missing-temporal-metrics: <finding_index>:<field_name>` - A required temporal metric is missing.
- `HALT: SANITY_FAIL: temporal-distribution-sanity: empty-daily-counts: <finding_index>` - `daily_counts` is empty.
- `HALT: SANITY_FAIL: temporal-distribution-sanity: first-seen-not-counted: <finding_index>` - First-seen rows exist but daily counts sum to zero.
