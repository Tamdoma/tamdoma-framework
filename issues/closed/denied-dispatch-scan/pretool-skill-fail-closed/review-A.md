# Review A: pretool-skill-fail-closed

- Base: `70541b90a287e78ab4197943eab49f2ab910e5d6`
- Reviewed head: `f335ed68b1c35d1a9668cba5461c8b8e8dbd6e40`
- Verdict: **ready**

## Diff inspected (`70541b90a..HEAD`)

- `f335ed68b` `.claude/settings.json`: `"onFailure": "block"` added under `"timeout": 8` on the `hooks.PreToolUse` entry with `"matcher": "Skill"` whose command runs `pretool-skill.ts`. Two-line hunk; no other entry touched. `python3 -m json.tool` on the file: valid.
- `682e413f7` `.claude/hooks/tests/hook-runtime-overhead.test.ts`: one appended case parsing the real `.claude/settings.json`, locating the PreToolUse `Skill`/`pretool-skill.ts` hook, asserting `onFailure === 'block'` and `timeout === 8`. `Test-Change:` trailer present and accurate (case added, no existing expectation changed).

## Criteria

1. **Key present, timeout 8, blocks on hook timeout (2.1.306).** Config side: `check onfailure-key: 0` on `f335ed68b` (6 pass). Intended red observed at `682e413f7` before product code (`Expected: "block", Received: undefined`, `check onfailure-key: 1`) — correct test-first order. Host side: charting proof in `readiness.yaml` `proofs` (control launched, `onFailure: "block"` rejected with `permission_decision` reject on 2.1.306); leaf has no model-call allowance, so non-replay is correct.
2. **Everything else unchanged.** `git diff 70541b90a..HEAD` touches exactly the two files above; `HOST_VERSION_FLOOR` (`effort-guard.ts:10`, `2.1.280`), `classifyEvidence`, `mismatchReason`, `effort-preflight.ts` and all `.claude/hooks/{infrastructure,pretool,posttool}/` TypeScript untouched, matching design exclusions (`hook-state-tracking.ts` belongs to `denied-scan-single-pass`).

## Checks evidence

- `akrogon verify` receipt on `f335ed68b`: `verify leaf f335ed68b...: green`, `verify cheap: 0` (log `implementation/check-cheap-1792590332572-4032404.log`).
- `check onfailure-key: 0` log `implementation/check-onfailure-key-1792590294778-4029326.log`.
- `git status` clean at review time.

## Consumer surface

- `effort-settings.ts` reads only `maxEffortLevel` from settings files; never `hooks`, never writes `.claude/settings.json`.
- `hook-syntax.test.ts` `testConfiguredHookScripts` types hooks narrowly (`type`/`command`/`args`); the extra key is ignored — still green under `verify cheap`.
- `admin-factory-update` `replay-consumer.ts` copies the file verbatim (D4 in plan confirmed against live source).
- No strict/zod parser of the `hooks` section exists under `.claude/hooks/{validation,pretool,posttool}/`.

## Docs

No `AREA.md` in the diff. Doc check: `.claude/hooks/AREA.md`, `docs/reference-index.md`, `.claude/hooks/README.md` describe hook mechanics, not per-entry `timeout`/`onFailure` keys — no documented claim changed. One line: no documented behavior changed.

## Findings

None. Uncertainty noted and weighed: the test's `includes('pretool-skill.ts')` match could in principle hit another future entry naming that file, but only one such entry exists and the design specifies this exact lookup — not a defect today. Verdict `ready`: both done-criteria proven, checks green, exclusions held.
