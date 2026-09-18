# Review B: argument-kind-frontmatter

Base: `3f7b9b6eab1661b2a842b57060cb9ba8c6fa2b65`
Reviewed head: `efa10b2bbb1e7a464a59e9f58d5aa4255b749a65` (clean worktree, single commit, 117 files)

## Verification evidence

- `bun test ./.claude/hooks/tests/inject-context.test.ts ./.claude/hooks/tests/skill-registry.test.ts ./.claude/hooks/tests/skill-invocation-guard.test.ts` — 21 pass, 0 fail (rerun by reviewer).
- `bun run hooks:parity` — 14 pass, 0 fail (rerun by reviewer).
- `bun .claude/hooks/infrastructure/skill-registry.ts selftest` — 4/4, `argument_kind_coverage: 80 skills declare argument-kind` (rerun by reviewer).
- Report records full suite 1446/0, typecheck, contracts:verify, checksums (212), and the 8-run live two-lane matrix with evidence under `/tmp/argument-kind-acceptance/evidence/`.
- Grep gates verified by reviewer: zero `ARGUMENTS#/` in any SKILL.md (only `_shared/scripts/replay-injection.sh`, real bash); every `!`-bearing SKILL.md has exactly one line whose skill name matches its directory; all 22 positional files have zero `^!` lines and `argument-kind: positional`.

## Judgment against plan/design

- D1 registry parse, WARN, fallback null, selftest coverage — implemented and tested (valid/missing/invalid).
- D2–D4 sweeps — correct shapes; `admin-factory-update` `[ -z "$ARGUMENTS" ] ||` guards removed; `test-fork-probe` carries `argument-kind: positional` as the 80th registered skill.
- D5 inject-context — `## Handoff` unshifted first; malformed JSON exits via `fail()` (`never`); missing-file behavior unchanged.
- D6 normalize — handoff parse gated on `argumentKind === 'handoff'`; `handoffPath`/`handoff` null for positional. Consumers audited: `validateResumeDispatch` ignores the path value, pretool window opens only when `handoff` non-null, `context-embed` reads `invocation.handoff` only. Null-safe.
- D7 handoff-schema — positional early-allow, `argument-kind-invalid` block, existing `handoff-missing`/`handoff-invalid`/schema checks preserved for handoff kind. `skillName || skillNameFromText` resolution mirrors `isTamdomaSkill`.
- D8 posttool — `isHandoffSkill` gates `parseHandoff`/`closeSkillDeclaredOutputWindow`; `handoffPath: null` flows to `posttool-core` which guards `!params.handoffPath`. Null-safe.
- D9–D11 schema/templates/docs — `argument-kind` required enum; `_template` placeholder inert (unregistered); meta-create-skill emits `handoff`; docs rewritten to the single-inject contract; AREA.md paths all exist (checked from repo root).
- D12 tests — fixtures gained the field, malformed-YAML fixture untouched, new coverage matches criteria (no mocks of the unit under test).
- D13 checksums regenerated as last `.claude/hooks/` write.
- D14 live matrix — both lanes, all six inputs, evidence files present.
- Design foreclosures respected: no `|| true`, no file-existence inference, no extra shell lines, no runtime capability flags.

## Findings

### Nits

- N1 — `argument-kind-invalid` message interpolates `invocation.skillName`, which prints `Skill null` when the kind resolved via `skillNameFromText` (test-only path; real Skill invocations always carry `toolInput.skill`). Cosmetic.
- N2 — `replay-injection.sh`'s section index (`grep -E '^## (Principles|...)`) excludes the new `## Handoff` header, so the replayed section list omits it while the replayed content still includes it. Cosmetic; plan D11 scoped no change.
- N3 — `admin-bootstrap-operator-ds` bare invocation stays blocked (`handoff-missing`) — recorded open limitation in the plan; a static kind cannot express "optional handoff". Accepted, not fixed here.

### Fixes

None.

## Verdict

`nits` — implementation matches the binding design and all acceptance criteria; findings are cosmetic or already-accepted limitations.
