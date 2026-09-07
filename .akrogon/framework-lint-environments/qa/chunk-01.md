# Chunk 01 machinery QA certificate

## Verdict

PASS after completion-artifact repair. The implementation is scoped to the packet, preserves the scanner and narrow-selection behavior, and fixes full-project TypeScript membership for nested hidden fixtures.

## Reviewed files

Reviewed the three quality files, all four owned fixtures, the quality discovery and lint consumers, the scanner test and implementation, `issues/config.yaml`, `tsconfig.json`, the chunk contract, brief, and design. The completion record was initially empty and is now filled in the same commit as this certificate.

## Reproduced checks

- V1 PASS: `runEffectiveConfigSelfTest` exited 0. Its TypeScript parser check includes each fixture once, ordinary TS, nested hidden TS, TSX, and excludes dependency, build-check, worktree, and payload paths.
- V2 PASS: `runDiffScopeSelfTest` exited 0. Its narrow `files` selection remains exact, and the full selection is parser-checked rather than string-checked.
- V3 PASS: browser-policy harness reported 7 passed and 0 failed. Positive violations, negative cleanliness, and malformed MCP path failure remain intact.
- V4 PASS: `runDiffGateSelfTest` exited 0. The real cruise caller writes the explicit full-project config and the source-route behavior remains green/red as designed.
- V5 PASS: the original wildcard route was reproduced with TypeScript 5.9.3 and omitted all four nested fixtures.
- V6 PASS: regenerated full and diff full configs each contain all four fixture paths exactly once.
- V7 PASS: targeted ESLint JSON returned four reports, each with zero errors and zero fatal parser-project errors.
- V8 PASS: targeted typed ESLint for `diff-scope.ts`, `quality-effective-config.ts`, and `diff-gate.ts` returned zero findings.
- V9 PASS: targeted fixture TypeScript project exited 0.
- V10 PASS: `git diff --check` exited 0.

## Findings

- F1, blocking, resolved: completion headings, QA certificate, and commit were missing at review start. This certificate and the completed chunk record are included in the final commit with the nine packet-owned paths.

## Inherited verification debt

`bun issues/.scripts/quality.ts typecheck` was run against the regenerated full config and failed on pre-existing repository errors outside the four nested fixture paths, including existing `.claude/hooks` test typing errors and the direct `.claude/skills/dev-build-astro/kit/pattern-playwright.config.template.ts` missing package error. The changed nested fixture paths produced no typecheck errors. This is not a full-gate pass claim.

## QA conclusion

No code findings remain. The packet is ready for independent check-issue review.
