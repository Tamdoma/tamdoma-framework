# Implementation brief: resume-state-retention

## 1. Goal

Bound the live `resume-state.md` across parks: an `archive` sidecar holds retired register entries, the live artifact pins its sha256 digest, and `evaluateResumeReadiness` verifies the digest without parsing the archive. Plan decisions D1–D8 in `issues/open/workspace-state-parks/resume-state-retention/plan.md`.

## 2. Acceptance criteria

1. Fixture with R register entries of which S are superseded/closed → simulated park leaves live artifact with R−S entries plus `archive` pointer; archive holds exactly the S entries with byte-identical `decision`/`authority`/`evidence`.
2. Live artifact size unchanged after two further parks with no new entries.
3. One-byte archive tamper → `evaluateResumeReadiness` fails with predicate `archive_digest`; no `archive` pointer → passes.
4. 1.2.0 fixture parked once → 1.3.0 live artifact + archive; runbook re-grounding selection on the live artifact finds every `touches_boundary` (true or absent) `judgment` decision the fixture held.
5. Open item surviving ten parks stays live.
6. Unparsable archive with correctly pinned digest → readiness ok; wrong digest → `archive_digest` fail.
7. `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify` exit 0.

## 3. Read-first

- `issues/open/workspace-state-parks/resume-state-retention/plan.md` (D1–D8)
- `.claude/schemas/resume-state.schema.yaml`
- `.claude/hooks/validation/freshness-predicates.ts`
- `.claude/skills/admin-create-resume-state/SKILL.md`
- `.claude/workflow/orchestrator/compact-boundary-resume.md`
- `.claude/hooks/tests/pretool-agent.test.ts` `resume-state-contract` describe
- `ponytail.md` in this skill folder

## 4. Units

- brief-1: schema `archive` field, SKILL.md Steps 1/3/5 + `produces`, runbook step 5 clause (D1, D3–D6).
- brief-2: `predicateArchiveDigest` + wiring + all new tests incl. `simulatePark` helper (D2, D7; criteria 1–6).
- B: `checksums.json` regen, full suite, report (D8, criterion 7).

## 5. Do-not

- No schema version re-bump (empty-park-shape owns 1.3.0).
- No retirement by age or park count.
- No archive parsing in predicates; hashing only.
- No edits to `startup.md`, pretool hooks, or `validate-orchestrator-work.ts`.
- Preserve verbatim-pinned SKILL.md/runbook phrases asserted by existing tests.
- Mismatch → return evidence to B, do not change scope.

## 6. Order

brief-1 → brief-2 → B full suite + checksums.

## 7. Commands

`AKROGON_BASE=684edc6c8d0e596f9cdedcc00133caf312300f56`; workers run `bun test --isolate .claude/hooks/tests/pretool-agent.test.ts` plus `bun run hooks:parity && bun run contracts:verify`.

## 8. Done-when

All seven criteria verified with pasted command output; code committed on the leaf branch.
