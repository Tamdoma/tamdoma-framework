# Review B: resume-gate-skill-lane

Base: 247b6640fd6f451674a077d95c322cecfb74ac40
Reviewed head: beb6425a9 (feat: validateResumeDispatch on Skill lane + owner test file)

## Verdict: ready

## Criteria check

1. Blocked dispatch asserts message text — `expectResumeBlock` checks exit 2, `[tamdoma][BLOCK][resume-dispatch]`, and `predicate=<name>` for missing, schema-invalid, and digest-mismatched artifacts. Met.
2. Fresh valid artifact → exit 0 through full enforcement. Met (verified in report and full suite).
3. `admin-create-resume-state` allowed with artifact removed; handoff carries all required inputs so the schema rule does not block downstream. Met.
4. `workflow_state: ready` + missing artifact → exit 0. Met.
5. `git diff` on `pretool-agent.ts` and `validate-orchestrator-work.ts` empty — confirmed.
6. Tests in `pretool-skill.test.ts` (correct owner per remaining-module-tests D2), bun:test, all spawns `cwd: tempRoot`. Met.
7. `hooks:selftest` 1461/0 fail, `hooks:parity` 36/0, `contracts:verify` ok. Met.

## Inspection notes

- Call site matches the design: after `normalizeInvocation`, before declared-output-dir creation; the missing-artifact test also proves no output dirs are created on block.
- `skillName` (toolInput.skill) is passed, so the in-validator `admin-create-resume-state` exemption applies; no duplicated exemption logic.
- Fixture deviation from brief (`proceed: false` on the parked handoff) is correct: `predicateParkedHandoffRole` requires `false` for the armed_gate shape; `true` would make criterion 2 unreachable.
- `checksums.json` diff is larger than the two touched files because regeneration also pins test files the previous generated file lacked; generator output is authoritative and all checks pass.
- AREA.md check: all 13 paths named in `.claude/hooks/AREA.md` exist.
- Plan's open limitation stands: unregistered skill names exit before the gate (registry check precedes normalization). Consistent with the design's placement; not a defect.

## Findings

None.
