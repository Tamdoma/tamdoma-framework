# Gate arg binding

## Question
Are gate argument paths resolved when they are bound?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md)

## Findings
- skill-completion.ts:1010-1026 resolveGateArg binds raw paths (A); resolve at binding recommended (B,C) [map-merged](../slots/map-merged.md)
- 2026-10-16 fork notes: [merged](../slots/forks-merged.md) Fork 3 F10-F12, D5 and "After rebuttals", rebuttals [B](../slots/forks-rebuttal-B.md) [C](../slots/forks-rebuttal-C.md). `resolveGateArg` (`.claude/hooks/posttool/skill-completion.ts:1053-1076`, rechecked at d8815709c) returns `log_path`, `deliverable_dir` and every input placeholder raw; nine path placeholders across five `verification-gates.json` files; `verify-analytics-id.js:117` checks the raw value too. Shared resolver `resolveRepoPathField` (`_shared/libraries/repo-paths/index.ts:178`). All slots settle on binding by declared type, with an undeclared key or missing type failing like `GATE_INPUT_UNBOUND` (C's condition).

## Taken
2026-10-17, operator: "1a"

1. 1a: the gate binder resolves each placeholder by its declared type in the receiving procedure's input or output declarations, once, with the shared `resolveRepoPathField` (`_shared/libraries/repo-paths/index.ts:178`) for path-typed values; mis-typed declarations are corrected. An undeclared key or a missing type fails the binding like `GATE_INPUT_UNBOUND` (`skill-completion.ts:991,1068`), never raw substitution. `dist_root` keeps its own resolver, plain values stay unchanged, no leading-slash guessing and no per-script fixes. Suffixed placeholders such as `${deliverable_dir}/tokens.yaml` and literal project-relative filenames in argv are each covered by a case. Deterministic, no model cost, under 0.1 minute (estimate). Reason: a new gate key declared as a path is covered automatically, while a forgotten list entry recreates #181 (A,B,C after rebuttals, C's fail-on-undeclared condition). Open at plan level: whether completion needs the type metadata passed into the binding (B), and whether another binder substitutes handoff paths into argv (C; A found none). Foreclosed: 1b a fixed list of the nine key names (C's first view); per-script resolution.
