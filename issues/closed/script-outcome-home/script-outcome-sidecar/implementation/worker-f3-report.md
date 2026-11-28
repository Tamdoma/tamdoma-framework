# Worker F3 repair report — script-outcome-sidecar

## What changed

F3: `.claude/hooks/infrastructure/log-facts.ts` `parseSidecarFacts` ran `validateFactsMapping` before the handoff-id comparison. A retry under a different gate (different skill AND different handoff id) hit the skill contradiction inside validation first, so the refusal named only the two skills and neither handoff id. The handoff-id comparison now runs right after the stamped-id presence check and before `validateFactsMapping`. The comparison block (including its `context.handoff_id !== undefined` guard and the byte-identical message `handoff_id is "<sidecar>" but the dispatch is "<context>"`) moved unchanged; the old post-validation copy was removed and the function now returns the validation result directly. No error message changed. No test file was touched.

Brief wording note: the brief mentions an `errors.length` throw and a `validation.ok` branch; this codebase version uses direct throws instead. The natural reading — comparison after the schema/presence checks and before `validateFactsMapping` — was applied. This is an interpretation detail, not a deviation in behavior.

## Exact diff

```diff
diff --git i/.claude/hooks/infrastructure/log-facts.ts w/.claude/hooks/infrastructure/log-facts.ts
index 7b2824bf09..2e07735916 100644
--- i/.claude/hooks/infrastructure/log-facts.ts
+++ w/.claude/hooks/infrastructure/log-facts.ts
@@ -433,11 +433,10 @@ function parseSidecarFacts(yamlContent: string, context: LogFactsContext | null)
   if (typeof stamped !== 'string' || stamped.trim() === '') {
     unresolved('handoff_id', 'is missing; the sidecar must stamp the handoff id of the dispatch whose outcome it records');
   }
-  const facts = validateFactsMapping(mapping as Frontmatter, context);
   if (context !== null && context.handoff_id !== undefined && context.handoff_id !== stamped) {
     unresolved('handoff_id', 'is "' + stamped + '" but the dispatch is "' + context.handoff_id + '"');
   }
-  return facts;
+  return validateFactsMapping(mapping as Frontmatter, context);
 }
```

## Test results

1. Reproduction: `timeout 100 bun test --isolate ./.claude/hooks/tests/log-facts.test.ts -t "even when the dispatch skill differs"` — 1 pass, 0 fail. Before the fix it failed with the skill-only refusal exactly as the brief's red proof describes.
2. Full file: `timeout 100 bun test --isolate ./.claude/hooks/tests/log-facts.test.ts` — 49 pass, 0 fail (132 expect() calls).
3. `bun run hooks:typecheck` — exit 0.
4. `timeout 100 bun test --isolate ./.claude/hooks/tests/gate-repairs-adapter.test.ts` — 56 pass, 0 fail.
5. `timeout 100 bun test --isolate ./.claude/hooks/tests/validate-log-route.test.ts` — 24 pass, 0 fail.

## Commit

`2ba4137e3bb867f835b2f1336bcfda3eed27dc0c` — `fix(log-facts): the sidecar id comparison runs before validation` with the F3 body and the `Test-Change` trailer.

## Deviations

- None in behavior. Environment note: this worktree had no `node_modules`; ran `bun install --frozen-lockfile` (804 packages, lockfile unchanged, not committed) so tests could execute.
- The `context.handoff_id !== undefined` guard was moved with the comparison rather than dropped: the writer tests seed dispatches whose handoffs carry no `id`, so their contexts have no `handoff_id`; dropping the guard would refuse every writer round-trip. The brief's criterion ("when the context is non-null and it differs") is satisfied — with an undefined context id there is nothing to compare, and every test including the reproduction passes.
