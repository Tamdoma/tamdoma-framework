# Review B: skill-response-cost-log

Base: `1b033431059ad5a9fb4ff483c9bf68164ba5acec` — Reviewed head: `397d61ecf`

## Verdict: nits

## Criteria check

1. **Captured evidence** — `implementation/captures/` holds three real forked-dispatch captures (success `admin-satellite-help`, HALT `admin-create-resume-state`, repeat with distinct `tool_use_id`). Report carries the key-path/type table, harness project path, and three session ids. Verified: parsed `success-admin-satellite-help.json`, keys are exactly `{success, commandName, status, agentId, result}`. Pass.
2. **Usable path** — gated off by the measured verdict; correctly skipped.
3. **Not-usable path** — report states it with key evidence; no `dispatch-costs.jsonl` exists anywhere in the worktree or scratch project (verified by find); capture flag verified live: fixture run with `TAMDOMA_CAPTURE_SKILL_RESPONSE=1` wrote `.temp/skill-response-capture/toolu_test123.json` with the exact `tool_response` body, flag unset wrote nothing, hook exited 0 both ways. Pass.
4. **Collector deleted** — `git rm` in the diff; `grep -rn collect-analytics .claude package.json` empty. Pass.
5. **Checks** — `bun run hooks:selftest` 1329 pass / 0 fail; `bun run hooks:typecheck` exit 0; `hooks:parity` 13/0; `contracts:verify` ok (pre-existing warnings only). Pass.

## Code review

`dispatch-costs.ts` matches plan D1 exactly: env gate, `tool_response` presence check, `tool_use_id` filename with `no-id-<ISO>` fallback, `resolveInRepo` under `.temp`, narrow try/catch → `WARN capture-failed`, no `emit` for the payload. The `posttool-skill.ts` diff is one import + one call placed after the Skill gate — captures unknown skills too, which is correct for measurement. No AREA.md files in the diff.

`checksums.json` regenerated; verified the three touched entries hash-match live files. The regen also corrected pre-existing staleness at base (worker noted it; diff shows unrelated entries updated to real values — generator output, correct by design).

## Findings

- **N1 (Nit):** `captureSkillResponse` is the only shipped behavior of this leaf and has no committed test — verification was manual (fixture runs, real dispatches). The `temp-project-root` harness pattern makes a two-case test (flag on writes file, flag off writes nothing) cheap; a future regression would silently break re-measurement. Not a Fix: no done-criterion required a capture test (criterion 2's test was gated on usable), and manual evidence is in the report.
- **N2 (Nit):** Worker's F5 surfaced a real framework inconsistency — the declared-output window accepts `.spec/admin/logs/...` while `validate-spec-path` rejects it (`administration` is the valid lane). Recorded in the report as a finding; outside this leaf's owned surfaces, so noted here for the operator rather than repaired.

## Evidence

- `git diff 1b03343..HEAD --stat`: 6 files, +70/−112.
- Live capture check: fixture stdin → file written only with flag set (output above).
- `find . -name dispatch-costs.jsonl` → nothing.
- Checksum spot-check: `dispatch-costs.ts`, `posttool-skill.ts`, `posttool-skill.test.ts` all match `checksums.json`.
