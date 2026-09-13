# Review A: nested-substitution-scan

Base: 786aead6e0516fe5179605fb257bfde36dfab394
Reviewed head: 9b0039e0c
Debate: no (no positions/rebuttal artifacts expected)

## Diff summary

- `.claude/hooks/infrastructure/browser-policy.ts` (+11): `splitShellSegments` gains a local `substitutionDepth` counter. Unquoted `$(` opens depth and skips the paren; while depth > 0, unquoted `(`/`)` adjust it and all characters are consumed without separator checks; separators split only at depth 0. `scanShellCharacter`/`shellSeparatorLength` unchanged.
- `.claude/hooks/tests/write-lane-reachability.test.ts` (+30): one test block with 4 `classifySpecBashMutation` shapes (pipe, `&&`, outer separator, each with spec-folder path) plus 2 spawned-hook assertions (allow exit 0, block exit 2 with `spec-bash-write-`).

## Verification evidence

- `splitShellSegments('x=$(ls .spec/foo | wc -l); echo $x')` → `["x=$(ls .spec/foo | wc -l)"," echo $x"]` — plan checklist criterion 1 confirmed by direct call.
- Edge shapes probed: nested `$(a $(b | c) d)` splits only at outer `;`; quoted `)` inside `$(...)` does not decrement; `case $x in a)` depth-0 `)` never goes negative; `\$(` and quoted `$(` do not open depth; plain `a | b` still splits.
- `bun test ./.claude/hooks/tests/write-lane-reachability.test.ts` — 34 pass, 0 fail.
- Blocking command `bun run hooks:parity && bun run contracts:verify` (AKROGON_BASE set) — exit 0, `contracts: ok`.
- `bun run hooks:selftest` — 1317 pass, 0 fail. `bun run hooks:typecheck` — exit 0.
- Manual hook run: `x=$(ls .spec/workspaces/website | head -5); echo $x` → exit 0. `echo $(printf bad > .spec/workspaces/website/orchestrator/state.md)` → exit 2, `spec-bash-write-blocked`.
- No AREA.md files in the diff; no missing-path check applicable.

## Findings

None.

Crash mechanism confirmed closed: fragments stay complete through `splitAdditionalSegments` (no `inputExpansionEnd` drop), so `shellSeparators` offset reconstruction cannot hit a null match for `$(...)` shapes. Depth semantics mirror `commandSubstitutionEnd` (all unquoted parens counted), matching D2. Residual unclosed-`${`/backtick drops are the recorded open limitation / brief exclusions, and unclosed `$(` now swallows to end-of-command so it can only drop the final segment, which cannot misalign middle offsets.

No coverage regression in other `splitShellSegments` consumers: `hasBlockedChromeLaunch`, `hasUaSpoofFetch`, and `classifyLensWrite` all anchor on segment-start executables, and a `$(`-prefixed segment never matched those anchors before or after.

Tests assert behavior (allowed flag, exit codes, fixed `spec-bash-write-` code prefix), not prose; no mocks of the unit under test.

## Merge evidence

- Rebased onto `origin/main` 68b0e2cb7 (new head 7211f6c07), no conflicts.
- `AKROGON_BASE=68b0e2cb793e5af07085c6e8e596a04bf5f1f416` + `bun run hooks:parity && bun run contracts:verify` — exit 0, `contracts: ok` (pre-existing warns on test-audit-backlink-portfolio unrelated).
- `bun run hooks:selftest` — 1328 pass / 0 fail.

## Verdict

ready
