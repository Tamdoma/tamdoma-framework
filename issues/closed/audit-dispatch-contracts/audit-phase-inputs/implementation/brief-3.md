# Brief U3: blocking contracts-verify rule — refuse `handoff` as a subroutine input key

Worktree: /home/ivan/.akrogon/worktrees/framework/audit-phase-inputs-u3

## 1. Goal

Add a blocking rule to `.claude/workflow/scripts/contracts-verify.ts` (plan D3): any subroutine file under `.claude/skills/*/subroutines/**` declaring `handoff` as an input key (`inputs.required`, `inputs.optional`, or `inputs.variants[].required`) is a hard contract failure naming the file and the key.

## 2. Acceptance criteria

1. `ContractsReport` gains `handoffInputDeclarations: string[]`.
2. A new collector (same walker shape as `collectSubroutineConformanceWarnings`: walk `.claude/skills`, skip `_template`, only `.md` files under a `subroutines` path segment) extracts frontmatter via `extractFrontmatter`, skips missing/error frontmatter, and checks `inputs.required`, `inputs.optional`, `inputs.variants[].required` entries for `key === 'handoff'` (exact match; `handoffs`, `handoff_path` do not match).
3. Each finding message names the repo-relative file and the reason the envelope is not an input. Format: `<relpath> declares 'handoff' in inputs.<section> — the dispatch envelope is not an input`.
4. `verifyContracts` populates the field in BOTH return paths (the early `skill-dependencies.yaml`-missing return and the final return).
5. `toExitCode` returns 1 when `handoffInputDeclarations.length > 0`.
6. `runCli` prints a `contracts: verify failed - subroutines declaring handoff as an input` block listing ` - <finding>` per entry, matching the existing blocks' style.
7. `bun run contracts:verify` on this worktree exits 1 and lists exactly the nine existing declarations (4 test-audit-technical-seo + 4 test-audit-backlink-portfolio + 1 meta-create-skill phase files). `hooks:parity` must pass.

## 3. Read-first

- `.claude/workflow/scripts/contracts-verify.ts` in your worktree: `validateSubroutineInputsShape` (~line 170), `collectSubroutineConformanceWarnings` (~line 250), `ContractsReport` (~line 57), `verifyContracts` (~line 1100), `toExitCode` and `runCli` (end of file).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — shortest working diff.

## 4. Change list

Owned path: `.claude/workflow/scripts/contracts-verify.ts` only.

Interfaces: `extractFrontmatter(content)`, `isFrontmatterError(fm)` imported already; reuse `nativePathForWarning(root, filePath)` for the repo-relative name.

Suggested shape (judge for minimalism): a `collectHandoffInputDeclarations(root: string): string[]` beside `collectSubroutineConformanceWarnings`, an `entry.key === 'handoff'` check over the three sections, and the `ContractsReport`/`verifyContracts`/`toExitCode`/`runCli` wiring. No refactor of existing collectors.

No prerequisites; no shared test resources.

## 5. Do-not

- Do not promote `subroutineWarnings` to blocking — 14 pre-existing `outputs_written` warnings must stay warnings or `contracts` breaks.
- Do not change `validateSubroutineInputsShape`'s warning behavior; the new rule is additive.
- Do not touch any skill file, test file, or the validator (`validate-handoff-schema.ts`).
- Do not match `handoffs` or `handoff_path` — exact key `handoff` only.
- The planned test `.claude/hooks/tests/handoff-input-contract.test.ts` (in HEAD) fails on your worktree until U1/U2 land elsewhere — that is expected and NOT your signal; do not edit it and do not return it as your failure. Your red/green signal is section 7 plus criterion 7.

Restated: scope is the additive blocking rule in contracts-verify.ts only; anything else returns to A as a mismatch.

## 6. Ordered steps

1. Add the field to `ContractsReport` and the collector function.
2. Wire `verifyContracts` (both returns), `toExitCode`, `runCli`.
3. Verify: `bun .claude/workflow/scripts/contracts-verify.ts` exits 1 and the nine findings print. `bun test ./.claude/hooks/tests/handoff-input-contract.test.ts` — the two refusal cases and the clean-tree case should pass already (fixture trees declare their own subroutine). Confirm and paste output.
4. `git diff` sanity: one file touched.

Advisory size: 1 file, under 15 turns.

## 7. Commands

```bash
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile' && akrogon guard own-modules && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

with `AKROGON_BASE=23cd3d8c949af473e4149891b251131ce530754b`. Expected on your worktree: `hooks:parity` exits 0; `contracts:verify` exits 1 with exactly the nine `declares 'handoff'` findings — that failure is the rule working and is your expected result, record its output verbatim in the report.

## 8. Done-when, evidence and report

Rule wired, `contracts:verify` refuses the nine live declarations, `handoff-input-contract.test.ts` green, single commit on the detached HEAD. Report back with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit: <id>
