# Repair brief 1: merge-conflict resolution onto agent-lane-removal

## 1. Goal

Resolve the staged rebase conflicts onto `bc1542c9c` (upstream deleted the Agent lane, `pretool-agent.ts`, the spawn ledger, and `reentry_reference`; Skill lane via `pretool-skill.ts` is the only dispatch path). Port the archive test suite to the surviving harness. Review-A.md "Merge rebase — conflict" section is authoritative context.

## 2. Acceptance criteria

1. No `<<<<<<<`/`=======`/`>>>>>>>` markers remain anywhere; `git status` clean after commit.
2. `.claude/hooks/tests/pretool-agent.test.ts` is deleted (upstream deleted it; do not resurrect). Its archive coverage is ported, not dropped.
3. `.claude/hooks/tests/pretool-skill.test.ts` gains, inside `describe('pretool-skill-resume-gate')`: the `simulatePark` helper, `frontmatterOf`/`registerOf`/`entryTimestamp`/`archivePath` helpers, `ARCHIVE_RELATIVE_PATH`, the `js-yaml`/`extractFrontmatter` requires, an extended `writeResumeState(digest, options)` supporting `schemaVersion`, `parkedHandoffRole` (`armed_gate`|`empty` only), `lastGreenVerdictsYaml`, `openItemsYaml`, `operatorAuthorizationsYaml`, `decisionsRegisterYaml`, `emptyShape`, `archive` — and the six archive tests adapted so `dispatchResult()` becomes `runSkill('test-resume-gate', HANDOFF_REL)` with `expectResumeBlock(result, 'archive_digest')` for blocks and `status === 0` for allows. Default `writeResumeState(digest)` behavior unchanged for existing callers.
4. Doc conflicts: take upstream text verbatim, re-apply only the archive-sidecar clause:
   - `concepts.md`: upstream row + "Registers retire superseded or closed entries into a digest-pinned `resume-state-archive.md` sidecar so the live artifact stays bounded." before "Unlike Handoff".
   - `framework-overview.md`: upstream paragraph + "retires superseded or closed register entries into a digest-pinned `resume-state-archive.md` sidecar," before "then sets workspace" and the sentence "The readiness gate verifies the pinned archive digest without parsing the archive." after it.
   - `llm-context.md`: upstream bullet + ", and an `archive` pointer pinning the sha256 digest of `resume-state-archive.md`, which holds retired register entries and is never parsed at resume" before "Before authorization".
   - `compact-boundary-resume.md`: upstream step 4 verbatim; step 5 = upstream text + appended "Re-grounding reads the live `resume-state.md` only; the archive is never consulted at resume."
   - `learnings/LESSONS.md`: keep all four entries (three upstream + our orchestrator-allowlist line).
5. `checksums.json` regenerated via `bun .claude/hooks/scripts/generate-checksums.ts` after all resolutions.
6. `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify`, `bun run hooks:typecheck` all exit 0.

## 3. Read-first

- `issues/open/workspace-state-parks/resume-state-retention/review-A.md` (merge-rebase section) — in the registered checkout at `/home/ivan/Work/infra/tamdoma/framework/issues/open/workspace-state-parks/resume-state-retention/review-A.md`
- `.claude/hooks/tests/pretool-agent.test.ts` — the staged ours copy; `simulatePark` and the six tests live at its end (search `simulatePark`). Read them before deleting the file.
- `.claude/hooks/tests/pretool-skill.test.ts` — target harness: `runSkill`, `expectResumeBlock`, `writeResumeState`, `writeFile`, `tempRoot`, `RESUME_STATE_REL`, `HANDOFF_REL`.
- `.claude/hooks/validation/freshness-predicates.ts` — merged `predicateArchiveDigest` (already correct upstream-merged).
- `.claude/skills/admin-create-resume-state/SKILL.md` Step 3 — the contract `simulatePark` mirrors.
- `ponytail.md` in this skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).

## 4. Change list and needed interfaces

- Delete `.claude/hooks/tests/pretool-agent.test.ts` (`git rm`).
- Edit `.claude/hooks/tests/pretool-skill.test.ts` per criterion 3.
- Resolve markers in the five files per criterion 4.
- Regenerate `.claude/hooks/checksums.json`.
- `simulatePark` port notes: paths via `path.join(tempRoot, RESUME_STATE_REL)` and `path.join(tempRoot, ARCHIVE_RELATIVE_PATH)`; the helper writes files only — `runSkill` spawns the real hook against `tempRoot`. `yaml.dump(fm, { lineWidth: -1 })` for written frontmatter. `prepared_at` bumps +1000ms per park. Live frontmatter spreads prior fields and overrides `_schema_version`, `prepared_at`, the four registers, `archive`.

## 5. Do-not, reasons and exceptions

- Do not keep or resurrect `pretool-agent.test.ts` — upstream deleted the Agent lane; keeping it tests dead code.
- Do not reintroduce `reentry_reference` anywhere — upstream removed the role.
- Do not modify `freshness-predicates.ts`, the schema, SKILL.md, or `validate-spec-path.ts` — they merged cleanly and are already correct.
- Do not weaken test assertions to pass — port them faithfully.
- Return a mismatch with evidence instead of changing scope; exception is a revised brief from B.

Restated: no resurrection, no `reentry_reference`, no clean-merged file edits, no weakened assertions; conflicts come back to B with evidence.

## 6. Ordered steps

1. Resolve the five marker files per criterion 4.
2. Port helpers + extended `writeResumeState` + six tests into `pretool-skill.test.ts`; `git rm pretool-agent.test.ts`.
3. Regenerate `checksums.json`.
4. Run all commands in section 7; all green.

Advisory size: 6 files, under 25 turns.

## 7. Commands

```bash
bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts
bun run hooks:selftest
bun run hooks:parity
bun run contracts:verify
bun run hooks:typecheck
```

## 8. Done-when, evidence and report

Zero conflict markers, `pretool-agent.test.ts` deleted, six archive tests green in `pretool-skill.test.ts`, all commands exit 0.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
