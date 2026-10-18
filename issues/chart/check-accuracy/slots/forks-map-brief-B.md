# Slot B blind map: check-accuracy forks

Autopilot mode. A maps the same material independently, then merges with attribution and asks you for one disagreement-only rebuttal. Read-only on code. Exclude `.env*` from every search and do not read `.spec/orchestrator`.

Chart: `issues/chart/check-accuracy/CHART.md`. Intake with verbatim seed text: `issues/chart/check-accuracy/INTAKE.md` (seeds #270, #271, #272, #276, #278, #286, #287, #288, #289 at lines 193-478, older sources above). Open forks: `forks/coverage-metadata.md` (#242) and `forks/font-variables.md` (#265). The settled fixes for #243, #252 and #253 are in INTAKE `## Agent findings`. Cross-chart rules: `issues/chart/framework-update-clean/slots/sysmap-merged.md` `## Cross-chart rules`. Repo is at HEAD of main.

The chart's target: every named check passes correct producer output and fails a planted defect. Think in sensors and targets: for each check, what does it measure, what should it measure, and which input makes it read wrong.

For each of #242, #265, #270, #271, #272, #276, #278, #286, #287, #288 and #289:
1. Root cause with file:line on current main.
2. The simplest fix that removes the wrong reading for the whole class, not the reported case.
3. Whether a second sound option exists. If it does, name both options, what each could break or invite later, and your pick. If not, say "no fork".
4. The correct-output case and the planted-defect case that prove it, and whether a real producer output exists to use (path) or it must be labelled synthetic.
5. Any dependency on another seed or chart.

Also flag any seed whose fix overlaps another seed's surface, and any check outside this list with the same wrong-sensor pattern (name only, do not widen scope).

Write your return to `issues/chart/check-accuracy/slots/forks-map-B.md`, one section per seed, file:line for every claim.
