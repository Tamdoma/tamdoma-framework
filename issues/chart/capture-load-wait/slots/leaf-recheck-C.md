# Leaf re-check, slot C: capture-settle-signal

Tiers: T2 code or draft inspection 2026-10-28, T3 inference.

## Per finding

1. F1 (undefined "nothing new" window): resolved. Settlement is now defined as nothing pending and nothing started since the previous check, with one page task between checks, and the coverage contract is bounded to what that sees. Criterion 1's page now starts requests every 400 ms in the example, far longer than one request or check round-trip takes, and asserts finish and assets rather than a count. No implementer guess remains. (T2, forks/settle-signal.md Correction after leaf review; brief.md What and criterion 1.)
2. F2 (criterion 3 proof cost): resolved. `CaptureSource` gains a settle bound defaulting to 30 s, the failure case runs at about 1 s, and production callers pass nothing, so production keeps 30 s. (T2, design.md Correction after leaf review and Leaf architecture owned surface; brief.md criterion 3.)

## New defects from the corrections

1. F3, the settle bound's scope over the `load` wait is undefined, and a load-blocking hung request escapes both the short bound and the naming promise. Settlement starts "after load", so the post-commit wait is now two stages, but nothing states whether the new bound applies to the load wait, to settlement only, or to both combined. A never-answered script, stylesheet or in-document image prevents `load` from firing, so capture would fail in the load wait with Playwright's generic timeout, at Playwright's default duration rather than a caller-set 1 s, and naming no unfinished URL, against criterion 3 as written ("a request that never finishes"). Criterion 3's case can pass narrowly with a non-load-blocking fetch while this case stays unproven and unnamed. The design must state one of: the bound covers the whole post-commit wait and a load-stage timeout also throws the route, width and pending-URL error, or criterion 3 is scoped to requests that do not block `load`. (T3 from T2: current code is one post-commit networkidle wait with its own 30 s timeout after `goto(waitUntil: "commit")`, unchanged-output.ts navigate loop, inspected 2026-10-28; T2, brief.md criterion 3 and design.md Correction after leaf review, which name no load-stage bound or error.)
