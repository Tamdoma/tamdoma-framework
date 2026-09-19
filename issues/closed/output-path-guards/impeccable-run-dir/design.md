# Design: impeccable-run-dir

## Binding decisions, verbatim

### Impeccable placement (issues/chart/output-path-guards/forks/impeccable-placement.md)
Q7 · Who mints the audit run id under `deliverables/testing/test-audit-design-impeccable/<run-id>/`: the skill from phase name, date and attempt, or the dispatching orchestrator in the handoff?
2026-09-18 operator: `7a`. The skill derives the run id `<phase>-<date>-<attempt>` from its handoff; outputs.deliverable_dir and inputs.run_root resolve to that directory; readers resolve the current phase run. Foreclosed: orchestrator-minted ids.

Locks: placement is the deliverables lane (`validate-spec-path.ts:155`, root twin 267), no lane change; the declared-output window grants only `log_path` and `outputs.deliverable_dir` (`declared-output-window.ts:22-27`); a blocked pair is a failed delivery.

### Leaf review resolutions (issues/chart/output-path-guards/slots/leaf-merged.md)
- `deliverable_dir` is the skill parent directory; the window's `directory_roots` covers descendants, so the skill mints the run directory itself and nothing in the blueprint carries an id. `inputs.run_root` is dropped rather than made to resolve to the run directory, because the orchestrator cannot know the attempt before the skill runs; the 7a intent (skill-derived id, no orchestrator minting) is kept. `handoff.phase` is top level (R15).
- Lowest unused attempt reserved with exclusive mkdir, not count plus one (R16).
- Consumers resolve the run directory the gate recorded (R17).
- Deterministic tests cover the helper and hook fixtures; the agent procedure is verified on the real harness (R18).

### Excluded here
Q5 and Q6 belong to content-quality-report-dir and bash-output-allowlist.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: no auth or server path; the user-visible flow is gate dispatch then consumption, exercised by the helper tests, hook fixtures and the harness runs in criterion 5; the blocked-write, missing-pair and occupied-attempt cases are mandatory negative tests; no secrets; agent-owned, no `.env` key.

## Leaf architecture
- Owned: `test-audit-design-impeccable/SKILL.md`, `kit/quickref.md`, a canonical handoff example under `kit/`, a new `scripts/allocate-run-dir.ts` (list, pick lowest unused, exclusive mkdir, print path) and `scripts/resolve-run-dir.ts` (given a recorded run directory, require both artifacts), their tests wired into `test/run-fixtures.ts`; `design-create-mockup/subroutines/validation/visual-validation.md` and `design-create-components/subroutines/validation/visual-validation.md` steps that describe the gate; the two hook test files in criterion 3 (tests only).
- Interface: handoff `outputs.deliverable_dir = /.spec/workspaces/<ws>/deliverables/testing/test-audit-design-impeccable/`; run directory `<deliverable_dir>/<handoff.phase>-<YYYY-MM-DD>-<attempt>/`; the gate log carries a `Run directory:` line and the DONE footer prints it.
- Exclusions: no audit rule changes, no waiver changes, no qa-lane change, no validator or window code change, no audit runner.
- Dependencies: none.
