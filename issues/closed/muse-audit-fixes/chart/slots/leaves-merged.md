# Leaf drafts merge record (2026-09-14)

A drafted 20 briefs and designs; B (codex) reviewed as implementer (leaves-review-B.md). All ten findings accepted, no held disagreement.

- (B) locked-state-mutations: criterion 1 scoped to production callers, legacy-write tests preserved; shouldEmitNotice added to the writer list, readHookState recovery write named; count-threshold baseline tests and a renewed-key regression case replace the prescribed read placement; pending-log-read.ts and its test added to owned surfaces.
- (B) gate-surface-prune, safe-require-removal: zero-reference criteria exclude immutable records (chart, intake, issue files, muse-audit.md).
- (B) rule-path-helper: helper lives at infrastructure/enforcement/rule-path.ts, not inside rules/, because engine.ts rejects unregistered rule files; parity added to criteria.
- (B) typed-parallel-validation: the run guard does not prove skillName non-null; params type widened to the real caller contract, options parsing preserves no-override behavior, new rule-level regression test owned.
- (B) deliverable-spec-root: exact first-segment `.spec` marker after current normalization, table test with `.specification`, quoted, padded and `//` inputs.
- (B) blueprint-package-snapshot: resolveBlueprintInPackage is private, no new export; criteria count directory listings and per-manifest reads including buildResolvedBlueprint's.
- (B) parallel-readonly-checks: evidence through the outer guard (`framework:verify`), disposable fixture proving children are reaped before nonzero exit.
- (B) regex-slug-escape: test exercises the production check via CLI or an exported assertion behind a main guard.
- (A) ISSUE.md purpose lines rewritten as one-line outcomes with finding ids.
- (both) everything else unchanged from A's draft.
