# Design: selection-writer-message

## Binding decisions, verbatim

From issues/chart/framework-check-review/forks/named-removals.md `## Taken` (operator 2026-11-13T12:14:55Z, door t3k, verbatim `c2 - all recommended | ...`, accepting `checks 1a 2a 3a 4a 5a 6a 7a`):

- 1: 1a. Repair intent approved; the hook stays as it is until a matching rule keeps every known launch form refused (Findings, B's challenge).
- Lock (B's challenge, accepted): the hook stays until a rule keeps every known launch form refused; no general shell parser; no new permission for a form that cannot be classified.

From issues/chart/framework-check-review/forks/selection-guard.md `## Taken` (operator 2026-11-13T15:10:28Z, door t3k, verbatim "1a | 2b"):

- **1a** Keep the refusal. Its message tells the helper to read the file with the Read or Grep tool, which this hook does not watch. No change to what blocks. Reading recorded with the answer: the hook keeps its match, exit code, code `selection-writer` and ledger row; only the message text (and the ledger diagnostic carrying it) changes, naming the Read and Grep tools and nothing else.
- Foreclosed: 1b no change (helpers keep guessing after a refusal); 1c the launcher-word rule K1 (a wrapper script, an `install -m 755` copy, a run after an earlier `+x`, and `cp`, `cat >`, `tee`, `ln` copies all pass it, breaking the lock); 1d a marker variable rewritten into every helper Bash call (rewrites every helper call for a guard hit 7 times in 27 days, `unset` and `env -i` remove it, and no hook here emits `updatedInput`).
- Message wording (Findings, B and D, A agrees; C dissents): the message names Read and Grep only. It does not say "keep its name out of Bash" (B: reads as advice to dodge the guard) and does not say "ask the main session" (D: a helper cannot ask mid-run, and no helper type here lacks Read and Grep). Standing dissent, C: add both lines.

Exclusions: questions 2 to 7 of named-removals and question 2 of selection-guard belong to other leaves (humanizer-refusals, phase-contract-tables, parity-test-fold, recorder-local-probe).

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: criterion 1 and 2 are new behavior of an existing hook, proven at its real boundary (the hook process fed hook JSON on stdin) inside the existing hook tests that already run it (`selection-fields.test.ts`, `block-ledger.test.ts`), each with one deliberate break turning it red. No model or outside call. No machinery.

## Leaf architecture

Owned surfaces:
- `.claude/hooks/pretool/pretool-bash-lease.ts`: the `message` string in the `agentId && /select-mockup\.ts/` branch. The `exitBlock` call shape, `rule`, `code`, the regex and the `hookData.agentId` test stay.
- The existing tests that run this hook: `.claude/hooks/tests/selection-fields.test.ts` (the selection-writer case) and `.claude/hooks/tests/block-ledger.test.ts` (the selection-writer ledger cases). Today they assert only the code and the prefix, so the message tail needs no test change to stay green; criterion 1's message content needs its own assertion.

Facts checked at charting (HEAD 7f6b9be9a4, 2026-11-13):
- The hook is registered only for the PreToolUse `Bash` matcher in `.claude/settings.json`; no other hook refuses Read or Grep of `select-mockup.ts` (`validate-selection-fields.ts` guards Write and Edit on selection fields only).
- `design-create-mockup/subroutines/targeted/apply-change.md` Post-Edit Obligations already say the selection writer is fork-refused and the orchestrator runs it, so no documented helper step is refused.
- The existing tests pass: 21 of 21 (charting proof P-SW1).

Scope facts the plan keeps: this guard stops accidents, not a helper trying to get around it (an extensionless `bun .../select-mockup select` already passes today, forks/named-removals.md Final-shape check). Not in scope: `block-ledger.test.ts` naming a path where the script does not live (recorded side note, not asked).

Consumers of changed state: the block ledger `.git/tamdoma-blocks.jsonl` rows keep every field; only the `diagnostic` text changes. Outside tests, `.diagnostic` is only written (`pretool-skill.ts`, `block-ledger.ts`). `satellite-trial-ledger.ts` copies `b.diagnostic` into a `Refusal` verbatim and never matches its text, `block-ledger.test.ts` asserts the diagnostic holds `selection-writer` (the kept prefix satisfies it), and `refusal-no-break.test.ts` matches other codes only. (C,D)
