# Sub-brief 3: post-build-gate.md LIGHTHOUSE_ENVIRONMENT doc (unit U3)

## 1. Goal

Document the new `LIGHTHOUSE_ENVIRONMENT:<route>` verdict in
`post-build-gate.md` (plan decision D9): it is a measurement result, not a site
defect.

## 2. Acceptance criteria

Done-criterion 3 (from the leaf brief): `post-build-gate.md` names
`LIGHTHOUSE_ENVIRONMENT` with its one-rerun-then-operator remedy and the per-run
evidence fields.

## 3. Read-first list

- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` — the only file you edit.
- `.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js` — read-only, for the exact verdict lines and run-line fields.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Owns: `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md`.
No prerequisite units. Shared test resource: none.

Gate behavior to document (from the script and plan):

- Each page runs once; a below-floor page reruns up to two more times, stopping
  when one run reaches the floor, and its best score governs.
- Every run line is
  `lighthouse-floor: route=<route> version=<v> chrome="<ua>" throttling=simulate score=<n|missing> benchmarkIndex=<n|missing> load1=<n>`.
- `LIGHTHOUSE_ENVIRONMENT:<route>` means a below-floor run measured
  `benchmarkIndex <= 1000` (an underpowered or contended host per Lighthouse's
  own signal); it is a measurement result, not a site defect, printed at that
  run with earlier run lines still printed, and the gate exits non-zero without
  running remaining pages.
- `LIGHTHOUSE_FLOOR:<route>` now requires three below-floor runs all with
  `benchmarkIndex > 1000` (or absent).

Edits:

1. The `lighthouse-floor` bullet under Content Safety: extend it to state the
   best-of-three run policy, the per-run `score`/`benchmarkIndex`/`load1`
   fields, and `LIGHTHOUSE_ENVIRONMENT:<route>` as a measurement result (not a
   site defect) with its remedy.
2. The Failure Recovery table: add a row
   `| Post-build | LIGHTHOUSE_ENVIRONMENT:<route> | <measurement result, not a site defect: rerun the gate once on a quiet machine; a second environment result goes to the operator> |`.
3. The `lighthouse-floor` line in the Output report template: extend it to
   include `LIGHTHOUSE_ENVIRONMENT` among the acceptable outcomes.

## 5. Do-not, reasons and exceptions

- Do not weaken `LIGHTHOUSE_FLOOR` wording: a real below-floor page on a healthy host still blocks; `LIGHTHOUSE_ENVIRONMENT` is only the loaded-host measurement result.
- Do not describe environment handling as "retry until it passes": the remedy is exactly one quiet-machine rerun, then the operator.
- Do not edit any other file, and make no checklist/schema edits beyond the three named.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

Advisory size: 1 file, under 6 turns.

1. Edit `post-build-gate.md` per section 4.
2. Run the section-7 command and confirm the three edits are present.
3. Commit on the detached HEAD; no `Test-Change` trailer.

## 7. Commands

```
akrogon run-check --name u3-doc -- grep -n "LIGHTHOUSE_ENVIRONMENT" .claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md
```

## 8. Done-when, evidence and report

`LIGHTHOUSE_ENVIRONMENT` appears in the bullet, the report template and the
Failure Recovery row with the exact remedy; the diff touches only
`post-build-gate.md`. Report the commit ID and cite the `check u3-doc:` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
