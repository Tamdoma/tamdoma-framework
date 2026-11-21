# Review A: scan-kind-warning

Base `3c82a850ed`, reviewed head `244ab00aa` (test commit `5403515f` + fix commit). Diff: 5 files, +118/-2.

## Judged against

- Criterion 1: `pretool-skill.test.ts` T1a spawns a fresh `pretool-skill.ts` over a copied skills tree + `test-kind-missing` + `test-kind-invalid`, asserts exit 0 and no `registry-argument-kind-invalid` on stderr; `handoff-resolver.test.ts` T1b spawns `handoff-resolver.ts draft write-content --mode direct`, asserts exit 0, draft JSON, no WARN code. Both red before (WARN lines recorded in plan.md), green after.
- Criterion 2: `skill-invocation-guard.test.ts` case extended with the missing-key folder per design `(A,D)`; refusal asserts `argument-kind-invalid` and the block message names `test-kind-missing`. Deliberate break (`argumentKind` forced `'handoff'`) shown red: block degrades to `handoff-missing`.
- Criterion 3: `skill-registry.test.ts` T3 spawns `selftest` over the same tree shape, asserts exit 1 and `argument_kind_coverage` FAIL naming both folders; same break shown red (exit 0).
- Exclusions: `registry-docs-invalid`, `registry-batch-reads-invalid`, `registry-path-outside-root` emits untouched; `findSkillFiles`, `validate-yaml-frontmatter.ts`, `skill.schema.yaml` not in diff; no new refusal or warning added.
- `argumentKind` still `null` for both folders: `parseArgumentKind` unchanged; consumers (`handoff-schema.ts`, `argument_kind_coverage`) unchanged and proven.

## Docs

`.claude/hooks/AREA.md` names no per-folder scan WARN; grep finds no doc claiming the WARN exists. No documented behavior changed.

## Verification

All four proof commands green on reviewed head (implementation logs `check-scan-kind-t*`); `akrogon verify` green on `244ab00aa`. Test-first commit with four single-line `Test-Change:` trailers, emitted correctly by `%(trailers)`.

## Verdict: ready

No fixes, no nits worth recording.
