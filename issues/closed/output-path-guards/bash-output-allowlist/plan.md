# Plan: bash-output-allowlist

Debate off (`debate: "no"`); synthesized directly from brief + locked design.

## Decisions

- **D1 — Guarded set.** A path is guarded when its normalized repo-relative form matches the skill-output families: `.spec/<category>/{deliverables,logs,qa}/`, `.spec/workspaces/<ws>/{deliverables,logs,qa}/<category>/`, `.spec/workspaces/<ws>/<category>/{deliverables,logs,qa}/`, and `.spec/workspaces/<ws>/browser-automation/` — the same set `decideSkillOutputPath` guards today. The brief enumerates three families; `browser-automation/` is included because it is an existing output family and excluding it would reopen a currently-blocked Bash write path. Flagged for review.
- **D2 — Guarded detection.** A command is guarded when (a) the hook-input `cwd` resolves inside a guarded tree, (b) any unquoted shell token in any segment resolves inside a guarded tree, or (c) a `cd` segment's target resolves inside a guarded tree. Token resolution: `normalizePath(token)` first; on null, resolve relative tokens against the effective cwd then `normalizePath`. Effective cwd starts at the hook `cwd` and each `cd` segment updates it for later segments.
- **D3 — Allow-list rule.** A guarded command passes only when every segment is one of: (a) a command word in exported `READ_ONLY_COMMANDS` (`cat ls head tail wc stat file diff grep rg jq echo printf test [ true`), (b) `cd` — positioning only, updates effective cwd, or (c) a trusted runner — `bun` or `node` whose first argument resolves to a path under `.claude/` (exported `TRUSTED_RUNNERS` data; `bun run`, `bun test`, `bun -e`, `node -e` fail this and block). Command word extracted via `simpleCommandFromTokens(interpreterOwnerTokens(segment))` so assignments, `env`/`command` prefixes, and `(`/`{` grouping are stripped — this is what blocks the seed's `( cp … )` case. Any failing segment blocks with code `spec-bash-write` and message `use the Write tool or dispatch a Skill`; `SpecBashMutationResult.code` gains `'spec-bash-write'`.
- **D4 — Guarded-command bans.** In a guarded command: any `$(…)`, backtick, or `<(`/`>(` process substitution anywhere blocks (existing `commandSubstitutions` covers the first two; add an unquoted `<(`/`>(` scan); any output redirection whose target resolves inside a guarded tree blocks; an unresolvable redirection target or `cd` target fails closed and blocks. `grep <guarded> > /tmp/out` stays allowed because `/tmp/out` resolves outside the guarded set.
- **D5 — Non-output enforcement unchanged.** `decideSpecPath` and `validateSchemaMutation` keep running on extracted mutation targets (redirection targets plus `cp`/`mv`/`tee` operand targets) for every command, guarded or not. The `decideSkillOutputPath` call leaves `decideTarget`; the unresolved-mutation backstop (`hasRecognizedMutation` + zero-target check) is removed; the `MUTATION_COMMANDS` identifier is removed — the same three commands keep target extraction under a renamed constant (e.g. `TARGETED_WRITE_COMMANDS`) because criterion 3's `cp`/`mv`/`tee` non-output fixtures depend on it. The brief's "MUTATION_COMMANDS is gone" is read as the identifier and its output-decision role; deleting the extraction would break criterion 3. Design wins; noted for review.
- **D6 — Signature.** `classifySpecBashMutation(command: string, workspace: string | null, cwd: string | null)` — required third parameter so every call site states its cwd explicitly; `null` disables only the cwd leg (mention-based guardedness still applies). Existing test call sites pass `null` where they do not exercise cwd.
- **D7 — Hook plumbing.** `HookStdinData` gains `cwd: string | null`; `hookStdinData` in `hook-logger.ts` populates it from `data.cwd` (string else `null`). `pretool-bash-astro-init.ts:154` calls `classifySpecBashMutation(command, activeWorkspace(), stdinResult.data.cwd)` — the workspace default moves to the call site since the parameter order puts `cwd` after `workspace`.
- **D8 — Fixture changes in `write-lane-reachability.test.ts`.**
  - Move to blocked: the six log-write commands in `allows canonical resume, state, and log writes` (three `printf > …/logs/…`, three `tee …/logs/…`) and the two spawned `tee … .spec/administration/logs/…` fixtures at :916/:925. Retitle the allow test (e.g. `allows canonical resume, state, and handoff writes`). The brief names only the two spawned tee fixtures, but the same rule (`>` to a guarded path; `tee` not read-only) blocks the classifier-level log writes — design rule wins over the brief's enumeration; noted for review.
  - Twins preserving path-qualification purpose (R13): `/usr/bin/tee .spec/workspaces/website/orchestrator/handoffs/2026-07-15-qualified-tee.md <<< done` and `FOO=1 /usr/bin/tee .spec/workspaces/website/orchestrator/handoffs/2026-07-15-assigned-tee.md <<< done` stay allowed.
  - New blocked fixtures (classifier-level and spawned): the seed's four (`cp /tmp/x <guarded>`, `sed -i 's/a/a/' <guarded>`, `( cp /tmp/x <guarded> )`, `cd <guarded> && cat > file`), `perl -pi`, `truncate`, `install`, `find <guarded> -delete`, `sed 'w <guarded>'`, `sort -o <guarded>`, `awk 'BEGIN{print "x" > "<guarded>"}'`, `echo "$(cp /tmp/x <guarded>)"`, `python -c` writing under a guarded tree, `>` and `>>` to a guarded path, and a relative write with `cwd` inside a guarded tree.
  - New allowed fixtures: `cat`/`grep`/`jq` on guarded paths, `grep <guarded> > /tmp/out`, `bun .claude/skills/<skill>/scripts/<script>.ts <guarded-arg>` runner, and commands with no guarded mention and non-guarded cwd.
  - New spawned test: hook payload carrying `cwd` inside a guarded tree blocks `printf x > page.md` (criterion 4).
  - All other current ALLOW fixtures unchanged; the non-output BLOCK fixtures at :767-789 pass unchanged (criterion 3).
- **D9 — Docs.** `orchestrator.md` gains one sentence under Runtime Model; `.claude/docs/architecture.md` Hooks section gains the guarantee: skill output trees accept only listed read-only commands and trusted `.claude/` runners through Bash; all other writes go through Write or a Skill.
- **D10 — Checksums last.** `bun .claude/hooks/scripts/generate-checksums.ts` runs after all `.claude/hooks/` edits and before the final commit (lesson: checksum regeneration must be the last write to the hook tree).

## Read-first

- `.claude/hooks/validation/classify-spec-bash-mutation.ts` — the file being rewritten; `commandSegments`, `simpleCommandFromTokens`, `interpreterOwnerTokens`, `commandSubstitutions`, `redirectionTargets`, `decideTarget`, `resolveMutationPath` are the pieces to reuse
- `.claude/hooks/validation/validate-orchestrator-work.ts:181-238` — `decideSkillOutputPath` family patterns the guarded set mirrors; the function itself stays for the Write lane
- `.claude/hooks/validation/validate-spec-path.ts:394,597` — `normalizePath` (repo-root stripping, `.spec/` slicing) and `decideSpecPath` (non-output enforcement, `..` rejection)
- `.claude/hooks/pretool/pretool-bash-astro-init.ts:154` — the call site gaining `cwd`
- `.claude/hooks/infrastructure/hook-logger.ts:136-160` — `hookStdinData` where `cwd` is parsed; `.claude/hooks/types/index.ts:15` — `HookStdinData`
- `.claude/hooks/tests/write-lane-reachability.test.ts` — fixture conventions (`heredoc()`, `spawnSync` with `CLAUDE_PROJECT_DIR=tempRoot`), the moved fixtures at :736-765 and :900-930, the preserved non-output blocks at :767-789
- `issues/seeds/31-bash-writes-reach-skill-output-paths-via.md` — the four reproduction commands that must block
- `issues/chart/output-path-guards/slots/leaf-merged.md` — R10-R13 resolutions
- `learnings/LESSONS.md` — leaf artifacts live in the authoritative checkout; `bun test` needs `./` prefix; checksums regenerate last

## Interfaces

- `classifySpecBashMutation(command: string, workspace: string | null, cwd: string | null): SpecBashMutationResult`
- `SpecBashMutationResult.code`: `'spec-bash-write' | 'spec-bash-write-blocked' | 'spec-bash-write-unresolved'`
- `READ_ONLY_COMMANDS: readonly string[]` and the trusted-runner rule (`TRUSTED_RUNNERS` + `.claude/` root) exported as data from `classify-spec-bash-mutation.ts`
- `HookStdinData.cwd: string | null`

## Ordered checklist

1. `.claude/hooks/types/index.ts` + `.claude/hooks/infrastructure/hook-logger.ts` — add and populate `cwd` (D7) → criterion 4
2. `.claude/hooks/validation/classify-spec-bash-mutation.ts` — guarded detection (D1, D2), allow-list decision (D3, D4), removals (D5), signature (D6) → criteria 1, 2
3. `.claude/hooks/pretool/pretool-bash-astro-init.ts` — pass `stdinResult.data.cwd` (D7) → criterion 4
4. `.claude/hooks/tests/write-lane-reachability.test.ts` — fixture moves, twins, new blocked/allowed cases, `cwd` payload test, call-site signature updates (D8) → criteria 2, 3, 4
5. `.claude/workflow/orchestrator.md` + `.claude/docs/architecture.md` — guarantee sentence (D9) → criterion 5
6. `bun .claude/hooks/scripts/generate-checksums.ts` (D10)
7. `bun run hooks:parity && bun run hooks:selftest && bun run contracts:verify` → criterion 6

## Verification

- `bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts` green; the new blocked fixtures fail on the unfixed code (seed's `sed -i`, `( cp … )`, and `cd … && cat >` currently return `allowed: true`), proving coverage.
- `grep -n "MUTATION_COMMANDS\|hasRecognizedMutation\|decideSkillOutputPath" .claude/hooks/validation/classify-spec-bash-mutation.ts` → no hits.
- `bun run hooks:parity`, `bun run hooks:selftest`, `bun run contracts:verify` green.
- `git status` in the worktree shows only the five owned files plus `checksums.json` modified.

## Open limitations

- `cd` into a non-guarded spec path (e.g. `orchestrator/`) followed by a relative write still bypasses non-output enforcement — the same hole class as the seed's case 3, outside the locked scope (design limits `cd` tracking to guarded trees). Pre-existing, not a regression.
- `sed -i` and other unlisted writers on non-guarded spec paths remain unclassified, as before; the allow-list governs only guarded trees.

## Implementation notes

- 2026-09-18 — D8 tee twins target `orchestrator/handoffs/*.json`, not `*.md`: `decideSpecPath` only matches `orchestrator/handoffs/.+\\.json` (`validate-spec-path.ts:250`), so `.md` twins would block instead of staying allowed. Refines D8's fixture text; no locked decision changed.
- 2026-09-18 — Repair round 1 (review-B F1/F2): shared per-segment checks (missing redirection target, guarded/dynamic redirection target) run for `cd` segments too — the `cd` branch validates its target but no longer skips the shared checks. `isTrustedRunner` resolves the script argument against the effective cwd (or repo root) and requires the resolved path under the repo's `.claude/` directory — substring matching rejected `.claude/../x.ts`, `sub/.claude/x.ts`, `/tmp/evil/.claude/s.ts`. Nits: drop dead `lower` in `isGuardedPath`; import `escapeRegex` from `validate-spec-path.ts` instead of the private copy.
- 2026-09-18 — Repair round 2 (review-A F1/F3): `path.posix.normalize` collapses `..`/`.` in `resolveTokenToNormalized` and on the `cwd` normalization in `detectGuarded`, so `.spec/a/../a/deliverables/x` is guarded. `effectiveCwdChain` updates the effective cwd only when the resolved `cd` target exists as a directory at classification time — a `cd` that would fail leaves the prior (possibly guarded) cwd, so a following relative write blocks. `cd` to an existing non-repo dir stays allowed; the write lands outside the guarded tree.

## Operator actions

None — no credentials or `.env` keys (design: agent-owned, no secrets).
