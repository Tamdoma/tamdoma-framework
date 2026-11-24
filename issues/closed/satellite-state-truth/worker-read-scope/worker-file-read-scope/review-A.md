# Review A: worker-file-read-scope

- Base: `af547cd217b2434401e6f971076ea2a5c3ac2e14`
- Reviewed head: `b361cb7adb56d2958e60ba4941354e3959d3262f`
- Verdict: **ready**

## Evidence

- `check c1-scope-refuse: 0` (implementation/check-c1-scope-refuse-1795478212986-655263.log): 9/9 on head, with the red baseline `...1795477984862-3920598.log` showing every criterion-1 case allowed before the change.
- `check c1-wiring: 0` (check-c1-wiring-1795478216685-684073.log): matcher covers Read, Grep, Glob; red baseline `...1795477988462-3942438.log`.
- `check c3-regress: 0` (check-c3-regress-1795478222285-690941.log): business-read-guard, write-lane-reachability, pretool-agent green.
- `check typecheck: 0` (check-typecheck-1795478249375-750357.log).
- `akrogon verify` green on `b361cb7a` per implementation/report.md; receipt present.

## Diff judgment

- `runningDispatches` moved verbatim to `infrastructure/running-dispatches.ts`; `pretool-agent.ts` imports it inside `main`, keeping its refusal surface. Same lazy-import failure semantics.
- Scope check order matches design: after `readHookStdinJson` (unparseable still allows), before the empty-path exit, before the Read-only business gate. `toolName` filter keeps non-file tools out.
- Allowed set matches the locked design: session folder `<dirname(transcript_path)>/<session_id>/`, scratch session folder (parent only when basename is `scratchpad`), `/.spec/`→`rootSpecDir()` mapping honoring `TAMDOMA_TEST_SPEC_ROOT`, lexical `<root>/.claude`/`<root>/node_modules` checked before canonicalization, other in-root paths canonicalized via nearest-existing-ancestor realpath and refused when escaping both roots.
- Targets match the brief: Read `file_path`, Grep/Glob `path` else payload `cwd`, Glob `pattern` only when absolute, `~`-leading or carrying a `..` segment (resolved `path.join(base, pattern)`).
- Lookup failure from a bound caller refuses `agent-lookup-failed`, mirroring `pretool-agent.ts`'s fail-closed rule; refusal names the raw target in an untruncated stderr message.
- `pretool-grep.ts` deleted; `settings.json` matcher `Read`→`Read|Grep|Glob`; README line 37 updated. `AREA.md` names no pretool-read behavior, so no stale claim.
- Plan's open-question answers (D5 absent `scratchpad_dir` = no scratch allowance; D6 non-skill subagent bound via unclaimed dispatch, D2 module name/location, D4 pattern resolution) are all implemented and D6's live side has a test.

## AREA.md path listing

`.claude/hooks/AREA.md` is unchanged by the diff; the paths it names were listed from the repo root and all exist (`index.ts`, `infrastructure/enforcement/engine.ts`, `infrastructure/block-ledger.ts`, `infrastructure/hook-state-core.ts`, `infrastructure/context-delivery.ts`, `infrastructure/halt-signal.ts`, `infrastructure/paths.ts`, `infrastructure/path-security.ts`, `pretool/pretool-agent.ts`, `validation/`, `tests/harness/spec-sandbox-preload.ts`). No documented behavior claim was made stale; the hook description in README.md was updated in the same diff.

## Tests vs criteria

- Each criterion-1 refusal case ran red before the product change (recorded baselines in plan.md and report.md) and green on head; the three discarded temp edits prove the allow-side cases fail on violation, satisfying the deliberate-break requirement for the allow set.
- No case mocks the unit under test: the spawned hook runs against a `git init`ed temp root with a seeded `.hook-state.json` and a real fixture SKILL.md.
- `Test-Change:` trailer present on the planning commit for `hook-runtime-overhead.test.ts`.

## Findings

- Fixes: none.
- Nits: none recorded. Traced edge paths (unclaimed-dispatch binding, absent `scratchpad_dir`, spec root outside root, case-insensitive `underDir` precedent shared with `business-write-gate.ts`, `realpath` failure → refuse) are either covered by tests or match existing hook precedent; none has a concrete consequence today.

## Paid sessions

None reserved and none run; nothing to join to `budget.jsonl`.
