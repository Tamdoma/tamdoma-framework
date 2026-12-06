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

- B, C, D (slots/slow-guard-B.md part 2, -C.md part 2, -D.md "Guard Q1") pick (a). All 77 paths are on main. b8c13cabc9 and c765fb1975 exist, are not on main, and touch none of the excluded files. B and C list the same 8 files to exclude (B E1-E8, C 1-8). D also reserves `validate-handoff-schema-*`, which C shows test kept objective rules (admission.md:19). Corrections: the old leaf was first stopped 2026-12-04 under classes 4a, restarted, then stopped 2026-12-05 (C); the leaf must carry the old brief's area clauses (C); classes.md:26 gives counts, and members are in slots/map-B.md:126-127 (B W4).

## Taken

- Taken 2026-12-06 by A (semi-autopilot; operator via watch t1xw: "hook guard test audit needs to pass, it's been too long. ... Working more than 30 hours on it. That's a shame.", which A reads as releasing the classes 4a hold), after B, C, D: (a). `hook-guard-trim-area` is handed off now in the `hook-cli-trim-area` template. It owns 69 files (77 minus B E1-E8: `validate-handoff-fixtures`, `context-embed`, `validate-body-blocks`, `validate-yaml-frontmatter`, `frontmatter-fence-closure`, `content-path-matching`, `scan-skill-shape`, `rule-pipeline-order`, each `.test.ts` under `.claude/hooks/tests/`, left byte-unchanged for lean-check-classes). It cherry-picks b8c13cabc9 and c765fb1975 first and carries the old brief's area clauses (`unit-verdict-blocks` cause fix only, the four scans stay, fixture folders `context-delivery/` and `video-intake/`). `hook-guard-test-audit` is retired, and `verify-area-collapse` `blocked-by` swaps it for `hook-guard-trim-area`. lean-check-classes' pending step now hands its deleted-check list to the leaves that own those 8 files' checks, not to this leaf. Rejected: (b) edits 8 files twice; (c) is the template that took 30 hours; (d) has no date.
