# How is the work split?

## Question
One issue with one leaf that strips everything, or that plus a second issue for any re-homed job.

### Carries
- quality-maintainer-gate and drift-audit decide whether a second issue exists.

## Findings
- (both) The strip is one destination with one acceptance run (`framework:verify:core` and `hooks:selftest` green). A re-home is a different destination and depends on the strip landing first.

## Resolution
Operator 2026-09-13: "3a". One issue. The strip is one leaf; the root linter is a second leaf in the same issue, blocked by the strip. Foreclosed: three-leaf split.
