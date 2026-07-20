# Subroutine: prep/check-cooldown

## Purpose

Compute whether stage 2 may begin and enforce fixture-clock isolation.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `tear_down_initiated_at` | string | Stage-1 start timestamp. |
| `cooldown_days` | number | Cooldown length. |
| `now` | string | Current or fixture time. |

## Procedure

1. Parse initiation time.
2. Parse cooldown days.
3. If a fixture `now` is supplied, require fixture mode.
4. Reject malformed timestamps.
5. Add cooldown days in UTC.
6. Compare current time to ready time.
7. Return elapsed when current time is equal or later.
8. Return remaining duration when early.
9. Do not sleep or schedule future work.
10. Keep advancement operator-triggered.
11. Use the same calculation for retries.
12. Halt on missing initiation evidence.

## Outputs

| Output | Location | Description |
|---|---|---|
| cooldown_decision | runtime | Ready or remaining time. |

## Verification

- [ ] Production fixture clocks are refused.
- [ ] Early stage 2 gets remaining time.
- [ ] No scheduler path exists.

