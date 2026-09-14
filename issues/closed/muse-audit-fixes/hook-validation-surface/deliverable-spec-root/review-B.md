# Review B: deliverable-spec-root

Base: 1fa86f5f900f36bd397d1558cf7dfac536dab419
Reviewed head: b87f80f58 (route .spec deliverable paths through test spec root)

## Scope reviewed

- `.claude/hooks/infrastructure/deliverable-verification.ts` — `resolveRepoRelativePath` exported, `.spec` first-segment routed via `resolveRepoPathField`, non-`.spec` branch keeps the exact base expression `resolveInRepo(inputPath.replace(/^[/\\]+/, ''))`.
- `.claude/hooks/tests/deliverable-verification.test.ts` — sandbox test through the log's `## Deliverables Created` list, 8-row table test, `TAMDOMA_TEST_SPEC_ROOT` save/restore in `afterAll`.
- `.claude/hooks/checksums.json` — regenerated; verified `infrastructure/deliverable-verification.ts` hash matches committed bytes.

## Criteria check

1. Sandbox test declares `.spec/deliverables/spec-root-probe.md` existing only under `setTestSpecRoot`; red evidence shows pre-change resolution to `<repo>/.spec/...` failing. Met.
2. Table covers all eight required inputs; non-spec expectations are the literal base formula, so byte-for-byte parity is asserted by construction. Met.
3. `hook-runtime-overhead.test.ts` 6 pass. Met.
4. `hooks:parity` + `contracts:verify` exit 0; B's `hooks:selftest` 1375 pass 0 fail. Met.
5. Checksums regenerated last, committed, hash verified against committed bytes. Met.

## Defect hunt

- `.spec` alone → `resolveRepoPathField('.spec')` → specRoot; `.spec/` → specRoot; `.specification/x` → base; `//x` → `resolveInRepo('x')` = base; `"quoted"`/` padded ` → base (check precedes unquote/trim, per brief). Interior backslashes in non-`.spec` inputs keep base bytes since the original `inputPath` is passed, not `normalized`. All correct.
- `resolveRepoPathField`'s rooted-artifact-dir branch is unreachable here (normalized never starts with `/`); no behavior change.
- Export of `resolveRepoRelativePath` is the minimal surface for the table test; same-named functions in `manifest-enforcement.ts`/`freshness-predicates.ts` are unrelated.
- `outputs.*` and `logPath` still resolve via `resolveInRepo` — recorded as the plan's open limitation, locked scope, not a defect.
- No AREA.md in the diff; no doc/index pointers affected.
- Report complete: changed files, tests with red/green evidence, limitation, no unverified criteria.

## Findings

None.

## Verdict

ready
