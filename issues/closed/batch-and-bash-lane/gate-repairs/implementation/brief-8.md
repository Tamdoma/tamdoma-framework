# Brief 8: real invocation per route

## 1. Goal

Prove each route's envelope is published and consumed for real (plan D12): six runs on seeded-fault fixtures with kept `repairs.json` artifacts, one script run plus five subscription dispatches.

## 2. Numbered acceptance criteria

1. `content-quality-check` runs the real `run-test-content-quality.ts` CLI on a fixture deliverable with one seeded violation; the produced `repairs.json` names exactly the seeded unit, and `batch-lane.ts repair` consumes it with the run's gate handoff.
2. Each of `content-writing-verify`, `development-foundation-verify`, `development-render-verify`, `mockups-impeccable-audit` (rendered-variants), and `composition-maps-impeccable-audit` runs once as a real `claude --print` subscription dispatch on a fixture with one seeded fault; each produced `repairs.json` is kept and each is consumed by `batch-lane.ts repair` with its gate handoff.
3. Fixtures live under `.temp/gate-repairs/<route>/` with the gate handoff JSON, seeded deliverables, findings, and `repairs.json` kept on disk; the report lists every command verbatim with its artifact path.
4. No adapter test claims model judgment: this unit's report states the judgment limitation explicitly.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- The six gate subroutine docs from briefs 3-5 (exact agent procedures to invoke)
- `.claude/skills/_shared/scripts/gate-repairs.ts` and `batch-lane.ts repair` usage (exact CLI forms)
- `.claude/hooks/tests/batch-lane-fixtures.test.ts` setup (for `TAMDOMA_TEST_SPEC_ROOT` plus `/.spec/...` log paths on the repair-consumption probes)
- Pattern to copy: one seeded fault per fixture, everything else clean, so "exactly the failed unit" is checkable by eye.

## 4. Change list and needed interfaces

- No repo files change in this unit. All work lands under `.temp/gate-repairs/<route>/` (gitignored): handoff JSON (with stable `id`, `blueprint`, `phase`, `outputs.log_path`), fixture deliverables with one seeded fault, agent-written findings, `repairs.json`, and repair-consumption handoffs.
- Dispatch form: first probe auth with `claude --print "Reply with exactly: AUTH_OK"`. On success, dispatch per route with a prompt that names the gate handoff path, the skill plus subroutine to execute, and scopes reads and writes to that route's fixture dir (plus the repo's skill docs and scripts for reading). Record each full command verbatim.
- Repair consumption: `batch-lane.ts repair <repairs.json> <handoff-dir> <id-prefix> 1 <objective-file> <log-dir> <phase> <skill> <gate-handoff>` with the run's own gate handoff; expect handoffs for the seeded unit.
- Log paths in dispatch handoffs must exist after the run (the agent writes its log there); repair probes then read them for the gate check.

## 5. Do-not, reasons and exceptions

- Do not edit any repo file; reason: evidence-only unit. Exception: none.
- Do not paste secrets or print env values; reason: subscription auth only, and `.env` files are never opened. Exception: none.
- Do not retry a dispatch that judges wrongly more than once per route, and never edit a produced `repairs.json` by hand; reason: the artifact must be the run's own output. Exception: a second attempt with a corrected prompt is allowed once; both attempts are reported.
- If auth probing fails, stop and return a mismatch naming the blocker; reason: only the operator can log in the subscription. Exception: none.
- Restated: no repo edits, no secrets, at most two attempts per route with unedited artifacts, auth failure is a mismatch; conflicts return as mismatches.

## 6. Ordered steps

1. Probe `claude --print` auth; on failure return the mismatch immediately.
2. Build the six fixtures (one seeded fault each) and run the script route for criterion 1, then consume via repair.
3. Dispatch the five agent/browser routes for criterion 2, consuming each result via repair.
4. Verify each `repairs.json` names exactly its seeded unit; assemble the §8 report with every command and artifact path; run the §7 command.

Advisory size: 0 repo files, about 12 turns plus dispatch latency.

## 7. Commands

From `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-repairs` only:

```bash
export AKROGON_BASE=c537b316dc603a61bf259a506c3009df3b5bb916
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with six kept artifact sets and every command pasted verbatim.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
