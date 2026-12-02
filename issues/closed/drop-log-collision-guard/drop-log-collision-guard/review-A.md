# Review A: drop-log-collision-guard (check.review, initial round)

- Base: `650ef456267dd88c9f4ff160bf20ce7f11358bc0`
- Reviewed head: `2f64facc29` (test commit `ed3020ec38` → feat commit `7faaa08145` → trailer-only empty commit `2f64facc29`)

## Verification evidence

- `akrogon run-check --name review-selftest -- bun run hooks:selftest` → `check review-selftest: 0` — 6208 tests, 6200 pass / 8 skip / 0 fail across 402 files in 80 s (`implementation/check-review-selftest-1796208153878-2451568.log`). Justification: the deletion changes admission behavior for every dispatch over a DONE log, so tests outside the five edited test files could carry hidden reliance on the refusal; the full suite is the only check that covers that, and the merge gate would otherwise be the first place it runs.
- Implementation proofs re-verified in the kept run-check logs: `crit1-final: 0` (48/48), `crit2-final: 0` (30/30), `crit3-final: 0` (9/9), `crit4-final: 0` (grep empty + tsc), `akrogon verify` green on `7faaa08145` (receipt logs in `implementation/`).
- `.claude/hooks/AREA.md` — exists in the diff tree unchanged; all paths it names verified present from the repository root (no missing entries); the file carries no collision/DONE-log claims. No `AREA.md` is in the diff.
- Grep survey for indirect reliance: `session-lease-replay.test.ts`, `slot-dispatch.test.ts`, `validate-handoff-schema.test.ts` matches are unrelated refusal classes (lease ownership, slot occupancy, schema validation). No `.js`/`.mjs` implementation of pretool-skill exists — TypeScript only, so no dual-implementation drift. `grep -rni "collision" .claude/` survivors are all unrelated (patch archives, recipe pack ids, slot claims, output paths).

## Judgment against plan, brief, design

- The deletion matches D2 exactly: guard block, `DONE_LOG_RESULTS`/`DONE_LOG_STATUSES`, the three frontmatter/log-facts imports, and the `replayCommand` import all gone; `replayCommand` itself and `retired_completion_notices` correctly survive for their live readers.
- Test deletions match D3: the six refusal/carve-out tests are false expectations post-deletion; the three allow-tests (failed log, FAILED sidecar, malformed sidecar) exercise nothing once no admission decision reads log content — deleted as vacuous with the reason recorded in a comment at the deletion site. The cited brief outcome (admission over DONE logs) covers the change.
- T1 covers criterion 1 at the real boundary (spawned hook, exit 0, output directory created — behavioral, not the absence-of-block alone).
- T-C2a/T-C2b cover criterion 2 including the "(C)" advance-once condition through the stale-phase refusal; the red evidence (natural red + violation red) is recorded in plan.md and the implementation logs.
- Criterion 3's move to `resume-dispatch` (D1) is sound: the ledger append in `exitBlock` is keyed on block outcome, not rule, so any surviving PreToolUse block proves the ledger survives; `workflowState` parameterization keeps C6's fixture behavior unchanged (default `'ready'`).
- Criterion 4: no `log-collision` string survives under `.claude/`; comments citing the guard as a reason were reworded to the truthful staleness mechanism in every file, including the `client-voice-spine` site found during implementation (proof rerun after the edit — regression-design-prep2 covers design-prep; the capture scripts are comment-only).
- Each comment correction was verified truthful against the live mechanism: overwrite-destroy evidence (design-prep, cadence-capture), never-creditable predating log (preflight-inputs, finished-site capture), own-numbered-path rationale (blueprint-run re-eval, session log names).
- Docs: no `.md` file is in the diff and no doc names the guard — no documented behavior changed beyond the comment corrections.
- `learnings/` untouched per criterion 4.

## Findings

### Fixes

None.

### Nits

- **N1** — `.claude/hooks/tests/unit-verdict-blocks.test.ts` header, line 11: the sentence deletion left `advance-phase.  *` glued to the comment-closing marker, so the block comment now terminates mid-line with a stray double space and the `*` on the same line. Reproduction: read the file header. Deferred because it is cosmetic only — the comment still parses, no test or reader is affected, and touching the file again churns an otherwise minimal diff. Would promote only if a lint or format gate ever flags it (none does today — `lint` is green in `cheap`).

## Verdict

`nits` — no Fix; all four done-criteria are proven by green run-check receipts on the reviewed head, the full hook suite passes, and the diff matches plan decisions D1–D7 with no undocumented behavior change.
