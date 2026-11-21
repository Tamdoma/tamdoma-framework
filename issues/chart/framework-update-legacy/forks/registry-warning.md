# Registry warning on every scan

## Question

Q1: Where, if anywhere, should the registry say that a skill folder has no valid `argument-kind` (#783: 23 `registry-argument-kind-invalid` WARN lines on every Skill dispatch and `handoff-resolver.ts draft`)?

- O1 remove the scan-time emit in `skill-registry.ts` `skillInfoFromFrontmatter`; keep the null kind, registry membership, the `enforcement/rules/handoff-schema.ts` dispatch refusal and the `--self-test` `argument_kind_coverage` check.
- O2 move the WARN to `pretool/pretool-skill.ts` for the dispatched skill only.
- O3 skip such folders at discovery. O4 updater preview of unowned skill folders. O5 nothing.

### Carries

- Signpost 4a (fix the producer of the wrong state or the false check itself; no new acceptance path), signpost 6a (consumers are evidence only).
- Related: forks/dead-folders.md, forks/crossover-route.md.

## Findings

slots/map-merged.md M7, M8 and Fork 2; slots/map-rebuttal-B.md R5; slots/map-rebuttal-D.md attention point 2 and D3.

- Tier better-than-training, framework main ea587806d7, 2026-11-21: `skillInfoFromFrontmatter` emits the WARN for every folder lacking a valid kind on every registry build (5 s in-process cache, one build per hook process) and still registers it with `argumentKind: null`. No test or other code reads the code `registry-argument-kind-invalid` (grep). `handoff-schema.ts` `run` refuses a Skill dispatch whose kind is not `handoff`/`positional` with `argument-kind-invalid` naming the skill. `validate-yaml-frontmatter.ts` maps `SKILL.md` to `skill.schema.yaml`, which requires `argument-kind`, so a hooked write of a framework skill without it is refused. `runSelfTest` `argument_kind_coverage` reports the whole catalog on request.
- Limits (B R5, D D3): a SKILL.md changed outside a hooked session is caught only at dispatch; a typed `/name` passes `userprompt/typed-entry.ts`, so the legacy `admin-fetchmerge` (`disable-model-invocation: true`) stays typeable. No registry rule ends host slash listing; only deleting the file does.

## Taken

A's pick under full autopilot, 2026-11-21, not operator words: O1 (A,B,D; D withdrew O2 in its rebuttal).

- Reason: removing over adding (signpost 4a). The scan-time line repeats on unrelated dispatches; the point-of-use refusal already names the selected skill, and the explicit self-test still audits the catalog.
- Rejected: O2 repeats the `handoff-schema.ts` refusal. O3 would let `pretool-skill.ts` treat the folder as an unknown skill and allow it. O4 cannot tell a dead folder from a consumer's own skill and removes nothing. O5 keeps 23 lines per hook process.
- Binding: keep `argumentKind: null` registration, the `handoff-schema.ts` refusal and `argument_kind_coverage` unchanged; the two other scan WARNs (`registry-docs-invalid`, `registry-batch-reads-invalid`) are out of scope.
- Standing dissent: none.

Correction 2026-11-21, A (leaf review, slots/leaf-review-B.md F1, F3; slots/leaf-review-D.md V1): the self-test is the positional `bun .claude/hooks/infrastructure/skill-registry.ts selftest`, not `--self-test`. Withdrawn from Findings: "`validate-yaml-frontmatter.ts` ... a hooked write of a framework skill without it is refused". A SKILL.md with no `_schema_version` is validated in compatibility mode, which returns before required fields are checked (`validateFrontmatter`, `isLegacy` branch), so the scan-time WARN is not proof that a folder is unshipped. The pick stands on the dispatch refusal and the on-request self-test alone.

Key-part observations, 2026-11-21, A, framework main ea587806d7, local user, no outside call, nothing created so no cleanup:
- K1 (criterion 2 rests on the existing dispatch refusal): `bun test --timeout=30000 ./.claude/hooks/tests/skill-invocation-guard.test.ts -t "invalid argument-kind"` → 1 pass, 0 fail. Limits: covers an invalid value (`bogus`), not a missing key; the missing-key case is the leaf's own criterion.
- K2 (criterion 3 rests on the existing self-test): `bun .claude/hooks/infrastructure/skill-registry.ts selftest` → `argument_kind_coverage: 99 skills declare argument-kind`, 4 passed, 0 failed. Limits: shows the PASS form on the real tree only; the FAIL form over added folders is the leaf's own criterion.
