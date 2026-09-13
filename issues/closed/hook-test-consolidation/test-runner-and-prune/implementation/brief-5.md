# Brief 5: orphan dispositions — 3 deletions, 5 folds, disposition lines

## 1. Goal

Execute the remaining orphan dispositions (plan D6): delete 3 dead/destructive files, fold 5 files' unique cases into owner files, and produce the one-line disposition record for all 15 orphans.

## 2. Acceptance criteria

1. `test-clause-splitting.ts`, `test-checkpoint-gate-integration.ts`, `test-hooks-selftest-sandbox-wiring.ts` deleted (git rm).
2. Each of `test-paragraph-rhythm.ts`, `test-handoff-schema-blueprint-variant.ts`, `test-satellite-token-edge-registration.ts`, `test-satellite-token-location-gate.ts`, `test-satellite-token-output-contract.ts` is audited: unique cases folded into the converted owner `*.test.ts` file, duplicates dropped, orphan file deleted.
3. Every folded case passes inside its owner file under `bun test --isolate <owner>.test.ts` from repo root.
4. A disposition list of 15 one-liners is produced (the 8 above + `buildAgentCommitMessage` cases handled in brief-4 + the 4 fix-and-wire + 4 git files) for the leaf log.
5. `bun run hooks:parity` and `bun run contracts:verify` exit 0.

## 3. Read-first list

- `issues/open/hook-test-consolidation/test-runner-and-prune/plan.md` (registered checkout), D6
- The 5 orphan files and their candidate owners: `test-paragraph-rhythm.ts` (module `validation/validate-paragraph-rhythm.ts` — if it is sole coverage, rename to `paragraph-rhythm.test.ts` instead of folding; audit decides), `test-handoff-schema-blueprint-variant.ts` (owner: `handoff-schema-conformance.test.ts` or the closest handoff-schema file), the 3 `test-satellite-token-*.ts` (owners: `satellite-network-*.test.ts` files or `satellite-approve-trust-boundary.test.ts`)
- `learnings/history/2026-09-12-checkpoint-gate-worktree-destruction.md` (why checkpoint-gate-integration dies)
- Skill `ponytail.md`

## 4. Change list and needed interfaces

- Delete: `test-clause-splitting.ts` (its require targets `splitIntentClauses`/`generateQueryVariants` are gone from `infrastructure/skill-registry.ts` — verify with grep before deleting); `test-checkpoint-gate-integration.ts` (spawns the real posttool-agent hook with cwd = checkout — destructive, design-locked deletion); `test-hooks-selftest-sandbox-wiring.ts` (asserts "no repository bunfig preloads the hook spec sandbox" — the exact opposite of the landed design).
- Fold: for each of the 5, read the orphan's cases, check the owner file's existing coverage, move only cases the owner lacks, converted to `bun:test` style. If an orphan turns out to be sole coverage of a source module, rename it to `<module>.test.ts` and convert instead of folding — record which path was taken in the disposition line.
- The 15 disposition lines, verbatim format: `<file>: deleted | folded into <owner> | fixed and kept as <name>.test.ts` — covering test-clause-splitting, test-checkpoint-gate-integration, test-hooks-selftest-sandbox-wiring, test-paragraph-rhythm, test-handoff-schema-blueprint-variant, test-satellite-token-edge-registration, test-satellite-token-location-gate, test-satellite-token-output-contract, test-lock-ownership, test-parallel-tracker, test-gates-integration, test-checkpoint-gate, test-git-ops, test-git-messages (incl. 2 dead cases), test-git-signal-queue, test-git-executor. (That is 16 lines for 15 files because git-messages carries the extra case note — one line per file is fine.)

## 5. Do-not, reasons and exceptions

- Do not fold per-module beyond these 5 — sibling leaves own module consolidation.
- Do not delete a file whose unique cases have no owner — fold first, delete second.
- Do not touch `package.json` scripts — brief-6 owns.
- Do not weaken folded assertions — a case that cannot pass in its owner returns a mismatch with evidence; exception is a revised brief from B.

## 6. Ordered steps

1. Grep-verify the 3 deletions' premises, then `git rm`.
2. Audit each of the 5 fold candidates against its owner; fold unique cases or rename-as-sole-coverage; `git rm` the orphan.
3. Run each touched owner file isolated.
4. Write the 15 disposition lines into this brief's report.
5. Run the section-7 command.

Advisory size: ~8 files touched, under 35 turns.

## 7. Commands

`AKROGON_BASE=89113b053b92e7cd62b27e17f4d340370c56c9bc bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Criteria 1–5 with pasted outputs and the full disposition list. Fill in below and return the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
