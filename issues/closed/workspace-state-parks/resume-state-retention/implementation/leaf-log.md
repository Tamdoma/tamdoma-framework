# Leaf log: resume-state-retention

## Report

Changed files and reasons:
- `.claude/schemas/resume-state.schema.yaml` — optional `archive` object field; version stays 1.3.0 (D1).
- `.claude/hooks/validation/freshness-predicates.ts` — `archive?: { path; digest }` on `ResumeStateFrontmatter`, `predicateArchiveDigest` (path/digest shape, file read, sha256 compare, no body parse), wired into `evaluateResumeReadiness` for every role (D2).
- `.claude/hooks/validation/validate-spec-path.ts` — allowlist `orchestrator/resume-state-archive.md`; forced by the `orchestrator` framework-owned family rejecting the declared `archive_path` write lane. Outside the design's surface list; noted for review.
- `.claude/skills/admin-create-resume-state/SKILL.md` — `produces.archive_path`, Step 1 archive-pointer resolution (`INVALID_PRIOR_ARTIFACT` on missing/unreadable/unparseable), Step 3 retirement procedure with archive written on every park and digest pinned, Step 5 retired-vs-live counts, halt table wording (D3–D5).
- `.claude/workflow/orchestrator/compact-boundary-resume.md` — step 5 clause: re-grounding reads the live artifact only (D6).
- `.claude/workflow/skill-dependencies.yaml` — regenerated for `archive_path`.
- `.claude/hooks/tests/pretool-agent.test.ts` — `simulatePark` helper + six tests covering criteria 1–6 (D7).
- `.claude/docs/{concepts,framework-overview,llm-context}.md` — one clause each naming the archive sidecar.
- `.claude/hooks/checksums.json` — regenerated post-change (D8).

Tests run:
- `bun test --isolate ./.claude/hooks/tests/pretool-agent.test.ts` — red first (6 new tests failing), then 71 pass / 0 fail.
- `bun run hooks:selftest` — 1475 pass / 0 fail across 92 files.
- `bun run hooks:parity` — 36 pass / 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing warnings on test-audit-backlink-portfolio subroutines only).
- `bun run hooks:typecheck` — clean.

Known limitations:
- Schema cannot express nested `archive.path`/`archive.digest` rules; shape enforced only by `archive_digest` at readiness time (plan open limitation).
- `simulatePark` simulates the documented Step-3 procedure; a skill run deviating from its own Step 3 is not mechanically caught.
- `ponytail.md` referenced in briefs does not exist in the skill folder.

Unverified criteria: none.

## Repair round 1 — merge-conflict resolution onto agent-lane-removal

Reviewed head before repair: `20e5137b0` (plus lesson commit `db241382`). Rebase target: `bc1542c9c` — upstream deleted the Agent lane, `pretool-agent.ts`, the spawn ledger, and `reentry_reference`; `pretool-skill.ts` is the only dispatch path.

Repair:
- Resolved markers in `concepts.md`, `framework-overview.md`, `llm-context.md`, `compact-boundary-resume.md` (upstream text + archive clause only) and `learnings/LESSONS.md` (all four entries kept).
- Deleted `.claude/hooks/tests/pretool-agent.test.ts` (upstream-deleted); ported `simulatePark`, helpers, extended `writeResumeState`, and all six archive tests into `pretool-skill.test.ts` on the `runSkill`/`expectResumeBlock` harness. `reentry_reference` cases dropped with the role.
- Regenerated `checksums.json` (195 entries).

Tests run after repair:
- `bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts` — 15 pass / 0 fail.
- `bun run hooks:selftest` — 1322 pass / 0 fail across 88 files.
- `bun run hooks:parity` — 13 pass / 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing warnings only).
- `bun run hooks:typecheck` — clean.
