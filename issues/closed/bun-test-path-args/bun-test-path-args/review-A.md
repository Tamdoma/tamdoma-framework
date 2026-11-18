# Review A: bun-test-path-args

Base: `9797fd04e6`. Reviewed head: `923544e1d9` (code head `61aaeada25` + one trailer-only commit). Verify receipt: green on `61aaeada25`.

## Scope

Diff `9797fd04e6..923544e1d9`: `expandScriptFiles` refuses raw `bun test` args starting `.` but not `./` (3 lines), the committed criterion-1 test (30 lines), and `./` inserted in 6 instruction lines (4 Run: comments, 2 fixture READMEs).

## Evidence

- Criterion 1: `check criterion-1-proof: 0` — 31 pass, 0 fail on `61aaeada25`; planned red recorded at plan (`Received function did not throw; Received value: [".claude/x.test.ts","vis/v.test.ts"]`).
- Criterion 2: `check criterion-2-grep: 0` — exactly the 5 exempt matches at head, each classified in the report.
- Independent bug confirmation on this host (Bun 1.4.4): `bun test .hidden/h.test.ts vis/v.test.ts` skips the hidden file, exit 0, printing Bun's own `To treat the ".hidden/h.test.ts" filter as a path` hint; `./` form runs it. The refusal targets exactly this hole.
- All `expandScriptFiles`/`bunTestInvocations`/`normalizeTestArg` consumers live in `verify-aliases.test.ts`; the throw propagates through `coreCoverage` for base and worktree manifests and through the two ad-hoc `current.scripts` loops — a bare-dot arg anywhere in `package.json` fails the check.
- Refusal sees the raw arg before `normalizeTestArg`, so the `./` distinction survives; `--path-ignore-patterns` values never enter `invocation.paths`; `bun run` segments and filter words unaffected.
- Test-Change trailers: all 6 changed test-matched paths cited, one line each, final trailer block; the trailer-only commit `923544e1d9` covers the two fixture READMEs.
- Docs: no `AREA.md` in the diff; no doc page documents `expandScriptFiles` arg rules or lists the edited instruction lines. No documented behavior changed.

## Findings

### Nits

- **N1** — Criterion-2 grep blind spot (recorded in plan D5): a `bun test .x` segment appearing after `&&`, `|`, `&` or `#` on one line is not matched by `[^&#|;]*?`. Reproduction: write `bun test ./a && bun test .hidden/b` in one `.claude/` doc line — the grep misses it. Deferred: no such line exists at head (verified), the pattern covers every form present, and widening it would match `bun test` text inside quoted multi-command strings for marginal gain. Promote to Fix only if a compound instruction line lands under `.claude/`.

## Verdict: ready

No Fixes. Both criteria proven on the reviewed head; the gate closes the #669 hole with a 3-line change at its single choke point, and all exempt recording text is byte-identical.
