# Brief: withdrawn-offer-signal

## What

`offerSignal` in `.claude/hooks/infrastructure/effort-evidence.ts` treats a `deferred_tools_delta` attachment in the worker's own transcript whose `removedNames` contains `SubagentHandback` as a `not-offered` signal, with the latest own signal still winning. A child whose handback tool was added and later removed by the harness, with no call, then records a terminal stop, and an already-stuck run closes after its child and then its parent stop again under the corrected rule, the parent with its own handback recorded or its own offer resolving `not-offered`. (A,B,C)

## Why

On satellite network `dr-v-wellness-2026-q4`, a background helper child was offered SubagentHandback, never called it, and the harness then removed the tool. `offerSignal` reads only `addedNames`, so the earlier offer stays in force, the child stays suspended forever and `recheck-completion --step content-review` keeps returning `background child a4e737993c6512333 not yet terminal` (Tamdoma/tamdoma-framework#342). The only ways back to `not-offered` today are the countermand reminder and a refused call, and a child that never called the tool hits neither.

## Done-criteria

1. A worker whose own transcript holds a SubagentHandback addition followed by an attributed removal, with no call, resolves `not-offered`, its stop is recorded `terminal` when no other stop condition holds, and a parent stop recorded after that child stop counts the child terminal.
2. Signal order and attribution hold: addition, removal, addition resolves `offered`; addition, removal, call, refused result resolves `not-offered`; one delta naming SubagentHandback in both `addedNames` and `removedNames` resolves `offered`; a removal not attributed to this worker resolves `unknown`; a delta whose `removedNames` is missing, not an array, or names only other tools changes nothing.
3. A run whose child and parent stops were recorded `suspended` with frozen offer `offered` before the fix stays `unresolved` on `recheck-completion` with its recorded stop events unchanged. After the child stops again and then the parent stops again with its own handback recorded or its own offer resolving `not-offered`, and no other completion blocker remains, the dispatch completes, through the normal stop path or, when completion is still pending, through `recheck-completion`; no earlier stop event is rewritten. (A,B,C)
