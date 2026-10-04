# Brief U4: update verify-script-graph tests + doc wording audit (plan U4)

## 1. Goal

Bring `.claude/hooks/tests/run-with-root-state-guard.test.ts` assertions in line with the new `framework:verify*` alias shape, and fix doc wording that describes the old `&&`-chain gate. Plan D1–D3:

- `framework:verify` = `bun .claude/hooks/scripts/run-with-root-state-guard.ts -- -- bun run --sequential --no-exit-on-error framework:verify:fast framework:verify:core`
- `framework:verify:fast` = `bun run --sequential --no-exit-on-error` + 10 baseline scripts (hooks:parity hooks:selftest contracts:verify hooks:typecheck hooks:typecheck:state-fixtures skills:typecheck fingerprint:typecheck lint validators:verify-secret-env validators:verify-secret-env-index)
- `framework:verify:core` = `bun run --sequential --no-exit-on-error` + remaining steps; `hooks:verify:core` no longer appears in it (its non-baseline members `hooks:verify-libraries hooks:verify-mojibake test:image-prop-wiring` are inlined); no `--parallel` group and no `&&` remain in `framework:verify*`.

## 2. Acceptance criteria

- Every `verify-script-graph` assertion passes against the live `package.json`: existence list gains `framework:verify:fast`; the `framework:verify` wrapper test expects the new string; `framework:verify:core` tests assert the sequential runner, the absence of `bun run hooks:verify:core`, `--parallel`, `&&`, `framework:verify:fast`, `framework:verify`, and the guard.
- The destructive-fixture script map near the end uses `framework:verify` = guard `-- -- bun run --sequential --no-exit-on-error framework:verify:fast framework:verify:core`, `framework:verify:fast` = a `true`-ish step, `framework:verify:core` = `bun destructive.ts`.
- The `parallel --no-exit-on-error waits for slow child` test is untouched.
- `bun test ./.claude/hooks/tests/run-with-root-state-guard.test.ts` green.
- Docs: grep `.claude/docs/` and `.claude/browser-packs/README.md` for `framework:verify` mentions; rewrite only sentences that describe the `&&` chain or `framework:verify:core` content as one command — name `framework:verify:fast` + sequential reporting where a description exists. Do not add new doc sections.

## 3. Read-first

- `.claude/hooks/tests/run-with-root-state-guard.test.ts` — `verify-script-graph` describe ~L9–90 and fixture map ~L325–335.
- `package.json` — new script shapes.
- `ponytail.md` in this skill folder.

## 4. Change list and interfaces

Owns: `.claude/hooks/tests/run-with-root-state-guard.test.ts` and individual doc sentences the grep surfaces (`.claude/docs/*.md`, `.claude/browser-packs/README.md` only if stale).

## 5. Do-not

- Do not edit `package.json`, `contracts-verify.ts`, or any other test file — owned by other units.
- Do not weaken assertions to vague `toContain` where the old tests used exact strings — keep the same strictness on the new shape.
- Do not document anything beyond fixing stale claims (YAGNI).
- Return a mismatch with evidence instead of editing files outside this list.

## 6. Ordered steps (~2 files, <15 turns)

1. `bun install` in the worktree.
2. Update the test file; run it green.
3. Grep docs: `grep -rn "framework:verify" .claude/docs/ .claude/browser-packs/README.md`; fix stale sentences.
4. Run §7 commands; green.

## 7. Commands

- `export AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c`
- `bun test ./.claude/hooks/tests/run-with-root-state-guard.test.ts`
- `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence, report

Commit the test file and any doc edits in one commit; return the commit ID plus:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
