# Brief 1 — U1: Write/Edit entry ledger codes and refusal prefixes

## 1. Goal

Implement plan decisions D1, D2, D3, D4, D10 of leaf `block-ledger-codes` (plan at `issues/open/lean-scoreboard/block-ledger-codes/plan.md` in the registered checkout): every Write/Edit refusal at the `.claude/hooks/index.ts` entry writes one block-ledger row whose `code` is the bracket code of its own refusal message (validator hook name when the message carries none), and every refusal message begins `[tamdoma][BLOCK][<that code>]`. No allow/block decision changes.

## 2. Numbered acceptance criteria

1. In both the stdin path and `runManualInvocation` of `.claude/hooks/index.ts`, the `exitBlock` record's `code` is parsed from the refusal message with `/^\[tamdoma\]\[BLOCK\]\[([a-z0-9-]+)\]/`, falling back to `failedHook?.hook ?? 'write-validation'` when the match is absent.
2. When the refusal message does not begin `[tamdoma][BLOCK][`, the message passed to `exitBlock` (printed on stderr and stored as the ledger diagnostic) becomes `[tamdoma][BLOCK][<hook name>] <original message>`; messages already carrying the prefix pass through byte-identical. The manual-invocation fallback literal becomes `[tamdoma][BLOCK][write-validation] Write/Edit blocked by validation` in its source.
3. `validate-spec-path.ts` refusal messages carry exactly these codes (locked list, criterion 2): `spec-path-traversal` for the `..` segment check; `spec-path-cross-workspace` for `Cross-workspace write targets`; `spec-path-no-active-workspace` for `Workspace runtime path targets ... while no workspace is active`; `spec-path-framework-owned` for `Malformed framework-owned <family> path`; `spec-path-malformed` for `Malformed workspace runtime namespace path`, `Malformed structured <family> path`, `Known structured-path typo` and `Category-first workspace runtime layout`; `spec-path-unregistered-category` for `Unregistered category`. Message shape: `[tamdoma][BLOCK][<code>] BLOCKED: <existing violation text>` — the existing `BLOCKED:` body text stays verbatim after the prefix.
4. Refusal messages of `validate-state-transition.ts`, `validate-batch.ts` and `validate-partner-identity.ts` begin `[tamdoma][BLOCK][state-transition] `, `[tamdoma][BLOCK][batch] ` and `[tamdoma][BLOCK][partner-identity] ` respectively, the existing `BLOCKED:` text verbatim after the prefix.
5. The planned test file `.claude/hooks/tests/write-ledger-codes.test.ts` (already committed on the leaf branch) passes green at the end of your work: 27 tests.
6. No allow/block decision, exit code, or validator result shape changes; no new exported or returned fields (`code` is never added to result objects — the message parse is the only derivation).

## 3. Read-first list

- `ponytail.md` in this skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).
- `.claude/hooks/index.ts` — the two refusal sites: stdin path (search `exitBlock({` with `rule: 'write-validation'`) and `runManualInvocation`.
- `.claude/hooks/infrastructure/hook-logger.ts` — `exitBlock`, `blockLine` shapes.
- `.claude/hooks/validation/validate-spec-path.ts` — `decideSpecPath`, `protectedCoreViolation`, `workspaceNamespaceViolation`; the violation producers.
- `.claude/hooks/validation/validate-state-transition.ts`, `validate-batch.ts`, `validate-partner-identity.ts` — the `BLOCKED:` message literals.
- `.claude/hooks/tests/write-ledger-codes.test.ts` — the committed red-first proof; read it to know exactly what shape is asserted.

## 4. Change list and needed interfaces

Owned paths (yours alone): `.claude/hooks/index.ts`, `.claude/hooks/validation/validate-spec-path.ts`, `.claude/hooks/validation/validate-state-transition.ts`, `.claude/hooks/validation/validate-batch.ts`, `.claude/hooks/validation/validate-partner-identity.ts`.

Changes:

1. `index.ts`: one shared helper deriving `{ code, message }` from a failed-hook entry (`{ hook, message }`); apply it at both refusal sites before calling `exitBlock`. Parse regex `/^\[tamdoma\]\[BLOCK\]\[([a-z0-9-]+)\]/` anchored at the message start. Normalization prepends `[tamdoma][BLOCK][<hook>] ` only when the regex misses.
2. `validate-spec-path.ts`: have the violation producers carry their code. Simplest correct shape: `workspaceNamespaceViolation` and `protectedCoreViolation` return `{ code, text }` instead of a bare string (adjust the few internal callers), and the traversal check carries `spec-path-traversal` inline; `decideSpecPath` renders `message: \`[tamdoma][BLOCK][${code}] BLOCKED: ${violation}: ${normalized}\n${guidance}\`` for the violation path and `[tamdoma][BLOCK][spec-path-traversal] BLOCKED: Path traversal segment ...` / `[tamdoma][BLOCK][spec-path-unregistered-category] BLOCKED: Unregistered category ...` for the two other refusal branches. Do not change what is allowed or refused, the guidance text, or the advisory path. The exact existing violation sentences must survive verbatim after `BLOCKED: ` — the test asserts fragments like `Cross-workspace write targets`, `Malformed structured context path`, `Known structured-path typo`, `Category-first workspace runtime layout`, `Unregistered category`.
3. `validate-state-transition.ts`: refusal message becomes `` `[tamdoma][BLOCK][state-transition] BLOCKED: Invalid transition ...` `` (prefix prepended, rest verbatim).
4. `validate-batch.ts`: every `BLOCKED:` refusal message (lines around 158, 170, 208, 220, 232, 293) gains the `[tamdoma][BLOCK][batch] ` prefix, rest verbatim.
5. `validate-partner-identity.ts`: its three `BLOCKED:` messages gain the `[tamdoma][BLOCK][partner-identity] ` prefix, rest verbatim.

Interfaces you rely on: `exitBlock(record, message?)` writes the ledger row and prints `message` on stderr before exiting 2 — you do not touch it. The ledger row's `diagnostic` field is the same message string passed in.

The leaf branch commit your worktree was created at: filled by A at wave start (see spawn cwd); base of your work is that detached HEAD, which already contains the test commit.

## 5. Do-not, reasons and exceptions

- Do not edit any test file: a planned test that is wrong or red once your code is correct is a mismatch returned to A with evidence; the exception is a revised brief from A.
- Do not change any allow/block decision, any pattern list, or the lane catalog content — the leaf is log lines only; there is no exception.
- Do not add a `code` field to any validator result or change exported shapes — D1 chose message parsing as the single derivation; there is no exception.
- Do not touch `validate-orchestrator-work.ts`, `validate-deploy-accounts.ts`, `validate-yaml-frontmatter.ts`, `validate-log-route.ts` or any other validator — orchestrator-work already carries brackets and the index normalization covers the rest centrally; editing them widens the diff for zero behavior change. Exception: none.
- Do not touch `pretool-personal-browser.ts` or `typed-entry.ts` — other units own them.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behavior on the base use a second worktree of the base instead. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- Run commands unattended: write no command that waits on a human, no poll or sleep loop; run a slow command once in the foreground with the tool timeout set above its expected run time and wait on its exit. Re-express a harness denial inside the same grant and identity (a simpler single command, the configured runner, your own read or edit tool); when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line; a value you need that is not declared is a mismatch, not a formulation to work around. No human answers your commands; there is no exception.
- Stop no process by command-line pattern (`pkill -f`, `killall`): the pattern matches other workers' and leaves' runs; stop a run with `akrogon stop-run <run-id>` or return it as stuck.

## 6. Ordered steps

1. Read the test file `.claude/hooks/tests/write-ledger-codes.test.ts` fully — it is the exact contract (entry cases, prefixes, codes).
2. Edit `validate-spec-path.ts` (step 2 of section 4). Run `akrogon run-check --name u1-spec-unit -- bun test --isolate ./.claude/hooks/tests/write-ledger-codes.test.ts -t 'criterion 2'` from the worktree root and confirm the criterion-2 surface cases improve/pass.
3. Edit the three small validators (steps 3-5 of section 4).
4. Edit `index.ts` (step 1 of section 4).
5. Run the full targeted proof: `akrogon run-check --name u1-entry -- bun test --isolate ./.claude/hooks/tests/write-ledger-codes.test.ts` — all 27 tests green. Iterate on your own code only.
6. Run the decision-preservation probes your changes can reach: `akrogon run-check --name u1-decisions -- bun test --isolate ./.claude/hooks/tests/validate-spec-path.test.ts ./.claude/hooks/tests/validate-deploy-accounts.test.ts ./.claude/hooks/tests/validate-partner-identity.test.ts ./.claude/hooks/tests/validate-orchestrator-work.test.ts ./.claude/hooks/tests/write-lane-reachability.test.ts` — all green.
7. Commit your chunk as ONE commit on the detached HEAD with message `fix(block-ledger-codes): Write/Edit refusals ledger their own bracket code and print the prefix` (your own wording fine; no Test-Change trailer needed — you edited no test file).

Advisory size: 5 files, under 60 turns.

## 7. Commands

- `akrogon run-check --name u1-entry -- bun test --isolate ./.claude/hooks/tests/write-ledger-codes.test.ts` (the unit's targeted proof)
- `akrogon run-check --name u1-decisions -- bun test --isolate ./.claude/hooks/tests/validate-spec-path.test.ts ./.claude/hooks/tests/validate-deploy-accounts.test.ts ./.claude/hooks/tests/validate-partner-identity.test.ts ./.claude/hooks/tests/validate-orchestrator-work.test.ts ./.claude/hooks/tests/write-lane-reachability.test.ts`

Run them from your worktree root. `bun install` first if `node_modules` is absent in your worktree (the fixture copies needed subtrees from the source checkout at test runtime, but the spawned hooks run from the worktree itself).

## 8. Done-when, evidence and report

Done when: both section-7 commands exit 0 with green output, the commit exists on your detached HEAD, and your worktree is clean apart from untracked `node_modules`/install residue. Keep command output through `akrogon run-check` and cite the `check <label>: <exit> <path>` lines in your report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
