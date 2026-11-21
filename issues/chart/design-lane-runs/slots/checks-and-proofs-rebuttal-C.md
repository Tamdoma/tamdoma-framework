# Rebuttal: checks-and-proofs — Slot C

Disagreements only:

1. **Q1 (`1a` vs `1b`) — `extractObserverContract` must be updated under either pick, and `1b` prevents the same bug for minimal code.**
   - Even if `1a` is taken, `.claude/skills/_shared/libraries/motion-vocabulary/index.js` calls `unwrapQuery` in a second AST pass (`extractObserverContract`) that currently destructures only `{ referenceBindings }` from `collectBindingContext(ast)`, dropping `constantBindings`. Updating only the first pass leaves `extractObserverContract` rejecting aliases.
   - Adding `window.document` and `globalThis.document` (`1b`) is ~10 lines on the same helper and removes an identical false-negative across all three callers (mockup, Astro, pitch).
   - Evidence: *practitioner*, `.claude/skills/_shared/libraries/motion-vocabulary/index.js` (`unwrapQuery`, `collectBindingContext`, `extractObserverContract`), 2026-11-19.

2. **Q4 (`4d`) — Do not make a framework test depend on an external consumer repo path or commit real client logs.**
   - Using Buffalo's observed run `66cd8352` as operator-recorded provenance in the fork/design is sound, but a `framework` deterministic test must pass on a standalone checkout of `framework` without reading `Tamdoma/buffalo-exterminators`, and must not copy real client/project content into `framework` fixtures (signpost hard limit).
   - Keep `4d`'s completion-hook deterministic test on a committed synthetic zero-screenshot design-system log inside `framework`, citing Buffalo `66cd8352` only as recorded provenance.
   - Evidence: *practitioner*, `issues/chart/design-lane-runs/forks/signposts.md` (Taken, Hard limits), `issues/chart/design-lane-runs/forks/seed-decision-736.md`, 2026-11-19.

3. **Q5 (`effort-guard.ts` `modelFamily`) — Meets Fix bar regardless of this host's current `settings.json`.**
   - `.claude/hooks/infrastructure/effort-guard.ts` (`modelFamily` `/^claude-(opus|sonnet|haiku)-/`, `modelPermitted`) explicitly supports family-alias entries in `availableModels`, and `.claude/hooks/tests/effort-guard.test.ts` explicitly tests alias allow/block behavior (e.g., `user: ['haiku']`).
   - That *this* machine's `~/.claude/settings.json` omits `availableModels` does not eliminate the concrete consequence: shipping `claude-fable-5-2` in `batch-slot-pool.json`, `contracts-verify.ts`, and two core skills while `modelFamily('claude-fable-5-2')` returns `null` causes deterministic `model-not-available` blocks on any consumer/managed host using family aliases (`["opus","sonnet","fable"]`). One-token regex addition (`fable` or `/^claude-([a-z]+)-/`) + 1 test closes a shipped contract defect in the same leaf.
   - Evidence: *practitioner*, `.claude/hooks/infrastructure/effort-guard.ts` (`modelFamily`, `modelPermitted`, `evaluateDispatch`), `.claude/hooks/tests/effort-guard.test.ts`, 2026-11-19.
