# Brief: block-ledger-codes

## What

Every hook refusal writes one row to the block ledger (`<git common dir>/tamdoma-blocks.jsonl`, `.claude/hooks/infrastructure/block-ledger.ts`) whose `code` is the refusal's own code, and its message carries the standard `[tamdoma][BLOCK][<code>]` prefix. Today three gaps hide what fired: Write/Edit refusals in `.claude/hooks/index.ts` are recorded under the validator's hook name (`code: failedHook?.hook`), so `user-phase-write`, a protection refusal, and `orchestrator-write` both land as `orchestrator-work`, and several validators (`validate-spec-path.ts`, `validate-state-transition.ts`, `validate-batch.ts`, `validate-partner-identity.ts`) print `BLOCKED:` without the prefix (B L4); `pretool/pretool-personal-browser.ts` and `userprompt/typed-entry.ts` refuse without writing a ledger row. Log lines only: no allow or block decision changes.

## Why

The session's client scoreboard counts stops by code and class (issues/chart/lean-scoreboard/forks/false-stop.md). The census and the bench read this ledger; with these gaps a protection stop is counted as a mixed one, spec-path stops are missed in transcripts, and two refusals are never counted.

## Done-criteria

1. A Write or Edit refused by any validator `index.ts` runs writes one ledger row whose `code` is the bracket code its refusal message carries (for example `orchestrator-write`, `user-phase-write`, `unconfirmed-termination`, `worker-binary-write`), or the validator's hook name when the message carries none (`deploy-accounts`, `partner-identity`, `state-transition`, `batch`, `selection-fields`), and every such refusal message begins with `[tamdoma][BLOCK][<that code>]` (B L3 L4, C 4).
2. A `.spec` path refused by `validateSpecPath` prints a message beginning `[tamdoma][BLOCK][<code>]` that still holds the existing `BLOCKED:` text, and writes one ledger row with that code, where the code is exactly one of: `spec-path-traversal` (".." segment; protection), `spec-path-cross-workspace` ("Cross-workspace write targets"; protection), `spec-path-no-active-workspace` ("Workspace runtime path targets ... while no workspace is active"; protection), `spec-path-framework-owned` ("Malformed framework-owned <family> path"; protection), `spec-path-malformed` ("Malformed workspace runtime namespace path", "Malformed structured <family> path", "Known structured-path typo", "Category-first workspace runtime layout"; form), `spec-path-unregistered-category` ("Unregistered category"; form) (B L2 L6, C 2).
3. A refusal by `pretool-personal-browser.ts` and a refusal by `userprompt/typed-entry.ts` each write one ledger row with their code, and each hook keeps its exit code and JSON answer protocol (C 4).
4. For every input these hooks already allow or refuse, the decision is unchanged; proven by each hook's own tests at its entry (B L1, C 1).
