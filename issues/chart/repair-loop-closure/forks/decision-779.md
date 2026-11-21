# Seed decision #779: Render-verify emits write-batch repairs that the phase guard refuses (skill-not-allowed-in-phase), s

## Question

Tamdoma/tamdoma-framework#779, `## Operator decision (Ivan Juras, 2026-11-20)`

## Findings

Account check 2026-11-20, pull start 2026-11-20T18:17:13Z (recorded in issues/chart/verify-red-tests/CHART.md `## Autopilot`):
- author ivanjuras: `permission` admin; no body edits (`lastEditedAt` null, `userContentEdits.totalCount` 0).
- Commands: `gh api graphql -f query='query{repository(owner:"Tamdoma",name:"tamdoma-framework"){issue(number:779){author{login} lastEditedAt userContentEdits(first:50){totalCount nodes{editor{login} editedAt}}}}}'`, then `gh api repos/Tamdoma/tamdoma-framework/collaborators/<login>/permission --jq .permission` per login. Edit times re-read 2026-11-20T19:16Z at folder creation: unchanged.

- Findings 2026-11-20 (map D M4, M5; B F3): Selected-page rewrite never writes a composition map; on a passing gate no reader prints `operator_dispositions`. Fixed by A as dated corrections in forks/lock-corrections.md (Q3, Q4) under the operator's door words; the decision's Taken is unchanged. Recorded-run proof of Done when moves to the browser-gate-cost re-record leaf (forks/rerecord-placement.md).

## Taken

## Operator decision (Ivan Juras, 2026-11-20)

The consulted fix below is the solution (AGY Neon and Claude Fable 5.2 high consulted, both agreed).

- D1. Keep the phase guard strict. `phaseAdmitsSkill` (`.claude/hooks/infrastructure/phase-actor.ts`) admits only the phase skill and its `repairs_with`. Admitting producers named in `repairs.json` is rejected: a `write-batch` or `design-compose-batch` repair writes `.spec` deliverables, and the built page reads them only through extraction, approval and assembly, so the gate would fail the same way forever and skip the content gates.
- D2. In `.claude/skills/test-verify/subroutines/verify/finished-site-review.md`, a `design-compose-batch` or `write-batch` finding resolves its unit as before, then gets `producer: operator`. Its evidence names the original producer, the resolved `unit_id` and `path`, and the phase that admits that producer. It reaches the operator as an `OPERATOR_DISPOSITION` line, the same path finalize-owned status pages already use.
- D3. The operator reruns the page through the selected-page rewrite lane (`.claude/workflow/orchestrator/parallel.md`, Selected-page rewrite: write-batch, review, extraction, finalize, approved save, build) or sanctions the finding.

Verification: render-verify handoff 9733ff29 routed the `/contact` `write-batch` finding to `operator_dispositions`, and emit wrote 0 batch units, so nothing unadmitted was dispatched. The operator chose to delete the duplicate list, applied through direct-mode apply-change on the writer page (write-content, ec136c28) and on the approved page data (dev-build-astro, baa0b6ec). `hooks:verify` exit 0 (5499 pass, 0 fail).

Not in scope: an automatic scoped rewind or replay mode (both consultants: no such rule exists, and it needs per-unit invalidation across content gates, composition, extraction, approval and assembly). Also not in scope: judging copy-shape findings at content review, where `write-batch` is admitted, which Fable proposed as prevention.

Done when: render-verify never emits a `repairs[]` entry whose producer the phase cannot dispatch.

seed decision from Tamdoma/tamdoma-framework#779, taken at import on 2026-11-20, not asked, decided by ivanjuras
