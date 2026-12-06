# hook-guard-test-audit: hand off its successor without waiting on lean-check-classes

## Question

1. `hook-guard-test-audit` (77 hook files, old audit template: second agent per delete, plant per delete) has been stopped since 2026-12-05 under cut-rule 2026-12-05 item 2 (hold, then supersede in the smaller shape). Its successor waits on the lean-check-classes handoff (CHART.md pending step, classes 4a: "skips tests of deleted checks"). That handoff is not near: no leaf drafts exist, and classes 2a needs a member table plus one operator yes. The operator, via watch t1xw: "hook guard test audit needs to pass, it's been too long. ... Working more than 30 hours on it. That's a shame." How does the area move now?
   - (a) A's reading: hand off `hook-guard-trim-area` now, in the same template as merged `hook-cli-trim-area` (brief and design binding sections, P1-P11, keep rule, no time cap, inline implement), owning the 77 files (all still on main). The plan cherry-picks b8c13cabc9 (git-ops R1 cause fix) and c765fb1975 (case deletes in git-ops, handoff-inputs-checked, path-security, scan-section-shape-alignment) first. The coupling with lean-check-classes becomes an exclusion, not a wait: files whose subject check a lean-check-classes Taken already names for deletion or a branch split stay untouched here and go with their checks to those leaves (classes 1a "deleted with their tests"). The list is fixed in the design now. Retire `hook-guard-test-audit`, and `verify-area-collapse` `blocked-by` swaps it for `hook-guard-trim-area`.
   - (b) The same, but judge all 77 files with no exclusion. lean-check-classes leaves later delete what their checks leave behind. Some work is done twice.
   - (c) Unstop `hook-guard-test-audit` as it is, in the old template.
   - (d) Keep waiting on the lean-check-classes handoff.

### Carries

- Old leaf: issues/open/lean-tests/test-cuts/hook-guard-test-audit/ (brief.md, design.md:155-235 file list and flags; branch commits b8c13cabc9, c765fb1975, not on main).
- Template: issues/open/lean-tests/test-trim/hook-cli-trim-area/ (merged).
- lean-check-classes: CHART.md, forks/classes.md 1a, 2a, 4a, forks/admission.md, forks/named-checks.md, forks/wrong-stops.md, forks/split.md Taken (for example admission: "context-embed goes"; split: "`validate-handoff-fixtures` deleted here").
- forks/cut-rule.md 2026-12-05 items 1a, 2. CHART.md pending step on hook-guard successors.
- Locks: contracts not edited after handoff. Classes 2a: no repeated-type member is deleted before the operator's yes on the member table.

## Findings

## Taken
