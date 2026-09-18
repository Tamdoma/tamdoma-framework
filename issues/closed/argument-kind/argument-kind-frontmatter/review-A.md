# Review A: argument-kind-frontmatter

- Base: `3f7b9b6eab1661b2a842b57060cb9ba8c6fa2b65` (AKROGON_BASE)
- Reviewed head: `efa10b2bbb1e7a464a59e9f58d5aa4255b749a65` (single commit, 117 files, clean worktree)
- Debate artifacts: none (`debate: no`; none expected)

## Verification evidence

- `bun run hooks:parity` — 14 pass, 0 fail (rerun).
- `bun run contracts:verify` — `contracts: ok`, pre-existing warnings only (rerun).
- `bun run hooks:typecheck` — clean (rerun).
- `bun run hooks:selftest` — 1446 pass, 0 fail across 99 files (rerun).
- `bun .claude/hooks/infrastructure/skill-registry.ts selftest` — 4/4, `argument_kind_coverage: 80 skills declare argument-kind` (rerun).
- Checksums: all 212 entries in `checksums.json` hash-match files on disk (rerun via sha256 comparison).
- Grep gates (rerun): zero `ARGUMENTS#/` under `.claude/skills/` except `_shared/scripts/replay-injection.sh` (real bash); all 80 registered skills declare `argument-kind: positional|handoff`; 22 positional files have zero `^!` lines; 58 handoff files each carry exactly one `!` line matching `bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" <dir-name> "$ARGUMENTS"` verbatim; positional set is an exact match for plan D2 including `_shared/test-fork-probe`.
- AREA.md check: `.claude/skills/AREA.md` is the only AREA.md in the diff; every path it names exists from repo root (verified by listing).
- Live matrix evidence under `/tmp/argument-kind-acceptance/evidence/` inspected: s4 stream shows `## Handoff` first in the injected Skill-lane prompt; s2b shows `/admin-activate-workspace website` reaching the body (ACTIVATED); s5 stream shows `handoff file missing: <path>` on `/command`; s6 stream shows `handoff file malformed: <path>` on `/command` and the `handoff-invalid` block on the Skill lane.
- No sweep helper scripts or other stray files in the diff (N6 satisfied); `git status` clean.

## Judgment against plan/design

- D1 — `SkillArgumentKind`, `SkillInfo.argumentKind`, `parseArgumentKind`, `registry-argument-kind-invalid` WARN on missing/invalid, YAML-fallback `null`, `argument_kind_coverage` selftest check: all present; `emit` signature matches `hook-logger.ts:41`.
- D5 — `handoffText` captured at the existing read; `JSON.parse` wrapped so malformed exits via `fail()` (`never`); `sections.unshift('## Handoff\n\n' + ...)` prints the handoff ahead of context.
- D6 — normalize parses the handoff only when `getSkillByName(...)?.argumentKind === 'handoff'`; `handoffPath`/`handoff` stay null for positional; `skillPath` resolution unchanged.
- D7 — handoff-schema: positional early-allow after the `isTamdomaSkill` gate; `argument-kind-invalid` block for missing/invalid kind; existing `handoff-missing`/`handoff-invalid`/schema checks unchanged for handoff kind.
- D8 — posttool-skill: `isHandoffSkill` gates `parseHandoff` and `closeSkillDeclaredOutputWindow`; `handoffPath: isHandoffSkill ? argsPath : null` into `processVerifiedSkillCompletion`; `SkillCompletionInput.handoffPath` widened to `string | null`.
- D9–D11 — schema `required_fields` + enum; `_template` placeholder inert (unregistered, per N3); meta-create-skill templates emit `argument-kind: handoff`; docs rewritten to the single-inject contract.
- D12 — fixture writers gained the field; malformed-YAML fixture untouched; new tests cover registry parse (valid/missing/invalid), positional-allowed, invalid-kind-blocked, `## Handoff`-first ordering, malformed exit, and the `admin-project-init` positional baseline case. No mocks of the unit under test; no wording assertions.
- D13 — checksums regenerated; verified current against disk.
- D14 — live two-lane matrix recorded with evidence files; a helper-script test alone was not relied on.
- Plan D12 named `validate-parallel-execution` and `parallel-execution-mandate` fixture writers; neither writes a registered SKILL.md (the former writes an unregistered `.temp/` file, the latter none), so no change was needed — plan enumeration over-inclusive, not a defect.
- Design foreclosures respected: no `|| true`, no file-existence inference, no extra shell lines, no capability flags.

## Findings

### Fix

None.

### Nits

- N1 — `handoff-schema.ts` `argument-kind-invalid` message interpolates `invocation.skillName`, which prints `Skill null` when the kind resolved via `skillNameFromText` (test-only path; real Skill invocations always carry `toolInput.skill`). Cosmetic.
- N2 — `replay-injection.sh`'s section index (`grep -E '^## (Principles|...)`) excludes the new `## Handoff` header, so the replayed section list omits it while the replayed content still includes it. Cosmetic; plan D11 scoped no change.
- N3 — `admin-bootstrap-operator-ds` bare invocation stays blocked (`handoff-missing`); a static kind cannot express "optional handoff". Recorded open limitation in the plan; accepted, not fixed here.

## Verdict

`nits` — implementation matches the binding design and every acceptance criterion; findings are cosmetic or already-accepted limitations.

## Merge rebase (slot A)

- Rebase target: `origin/main` `3efb589c3eb6cce07f93ece26212312f58993820` (`subagent-stop-completion` repairs).
- Prior reviewed head: `efa10b2bbb1e7a464a59e9f58d5aa4255b749a65`.
- Resolved head: `8284ddabb129923a551c79e477beb897c2d8ad6d`.
- `git range-diff 3f7b9b6e..efa10b2b origin/main..8284ddabb`: `1: efa10b2bb ! 1: 8284ddabb` — same patch; differences confined to the two conflict resolutions below plus the upstream fixture repair.
- Conflicts: `.claude/hooks/posttool/posttool-skill.ts` and `.claude/hooks/checksums.json`. Upstream extracted the terminal path into `skill-completion.ts`; the leaf's D8 gating was reapplied as `skill.argumentKind === 'handoff' ? parseHandoff(argsPath) : null` in `posttool-skill.ts` main, and in `skill-completion.ts` as hoisted `getSkillByName` + `isHandoffSkill` gating `closeSkillDeclaredOutputWindow` and `handoffPath: isHandoffSkill ? argsPath : null` (`SkillCompletionInput.handoffPath` widened to `string | null`). Checksums regenerated after resolution.
- Upstream fixture repair: `subagent-stop-completion.test.ts` SKILL.md writers (`test-stop-worker`, `ensureLiveSkill`) lacked `argument-kind`, so pretool blocked them with `argument-kind-invalid` (18 failures). Added `argument-kind: handoff` to both — the same D12 fixture rule applied to upstream-added writers.
- Post-rebase checks (`AKROGON_BASE=3efb589c3`): `hooks:parity` 14/0, `contracts:verify` ok (pre-existing warns), `hooks:typecheck` clean, `hooks:selftest` 1463/0, registry selftest 4/4.
