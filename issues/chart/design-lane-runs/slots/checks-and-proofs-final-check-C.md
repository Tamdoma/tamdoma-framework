# Final-Shape Check: checks-and-proofs — Slot C

- **[C1] Defect (minor implementation mismatch) — `constantBindings` alone accepts unreassigned `let`/`var`, not only `const`:**
  - `.claude/skills/_shared/libraries/motion-vocabulary/index.js` (`collectBindingContext`) populates `constantBindings` from Babel's `binding.constant`, which is `true` for unreassigned `let d = document` and `var d = document`, not only `const`. (Compare `collectLiteralBindings`, which explicitly checks `pathRef.parentPath.node.kind !== 'const'`.)
  - Fix either by checking `pathRef.parentPath.node.kind === 'const'` inside the shared document-alias helper (matching the stated "`const` binding" spec and `collectLiteralBindings`), or by restating the rule as any constant binding (`binding.constant`).
  - No lock or signpost conflict; updating both the first pass and `extractObserverContract` covers all callers in `motion-vocabulary/index.js`.

- **[C2] ok.** Buildable on `main`; honors `forks/seed-decision-736.md` verbatim, signpost 4a, and Hard limits (no edits in consumer repo, no real client log copied into `framework` fixtures, standalone deterministic completion-hook test on a committed synthetic design-system audit log); no missed consumers (`audit-routes.test.ts`, `gate-repair-verdict.test.ts`, `inject-context.test.ts` assert no verbatim step-6 wording).
