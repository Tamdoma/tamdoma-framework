# Fork notes merged, override-guard, 2026-10-19

Sources: [A](override-guard-A.md), [B](override-guard-B.md).

## Options
- 1a scan legacy only when the resolved destination equals the default `~/.blepsis/runtime` (explicit or normalized-equal override included); `.migrating` check first for every destination (A,B). Reason: follows destination identity; a custom dir never uses the legacy profile. Cost: narrows the operator's 2026-10-04 "4b override bypass" foreclosure; a custom destination starts an empty profile while the legacy profile stays, and the contract must say so (A,B).
- 1b any set override skips: rejected, presence is not identity; explicit-default or empty/whitespace override would lose protection (A,B).
- 1c remove scan: rejected, abandons a default-runtime legacy profile with no new evidence about the default path (A,B).
- 1d pre-create spine dir: rejected, hides the defect in one caller (A,B).

## Evidence
- better-than-training · blepsis bab86d5 `cdp-core.mjs` `resolveRuntimeDir`, `assertRuntimeSettled`, `ensureRuntimeDir` (A,B).
- better-than-training · `migrate.mjs` `runMigrate` uses the override as destination and stages under `<dest>.migrating`, so the custom marker check must stay (A,B).
- better-than-training · current tests: 24 pass; unit fixture uses a custom destination even for refusal cases, integration matrix uses the default destination; nothing proves fresh-custom independence with blockers present (B).
- operator · #299 intake and 2026-10-04 Q4 lock (A,B).

## Pitfalls and removal
- Explicit or normalized-equal default override bypasses protection: compare resolved paths; cases for unset, empty, whitespace, explicit default, trailing-slash/normalized default (A,B).
- Interrupted migration bypassed: `.migrating` stays first; cases for default and custom destination with a marker and blockers present; guard creates nothing (A,B).
- Setup pre-creates the dir and hides the bug (`tests/helpers/test-env.mjs`): fresh missing destination in each case (A,B).
- Helper-only fix misses command paths: real-CLI cases with fresh custom destination for `launch`, render and `--port`, each asserting its deterministic downstream error, with legacy snapshot unchanged (B; A had launch only).
- Docs drift: README and SKILL.md runtime paragraphs change in the leaf (A,B).

## Differ
- B adds proof of successful custom migration and failed final rename into a custom `.migrating`. A: migrate code is unchanged and calls the guard only for `.migrating`, so the guard-side custom `.migrating` refusal case covers what this change can break; a migrate success test would prove unchanged code.
- B notes `spine.test.ts` uses a fixed short path (`bc-sp`), not a unique per-run dir; per-run isolation is separate scope (B; A agrees, no framework change).

## Open questions
None material (A,B).
