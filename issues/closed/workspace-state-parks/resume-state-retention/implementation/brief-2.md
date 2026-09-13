# Sub-brief 2: archive_digest predicate and tests

## 1. Goal

`predicateArchiveDigest` in `freshness-predicates.ts` plus the full retention test suite in `pretool-agent.test.ts` (plan D2, D7; leaf criteria 1–6).

## 2. Acceptance criteria

1. `ResumeStateFrontmatter` gains `archive?: { path: string; digest: string }`.
2. `predicateArchiveDigest(resumeState)` returns ok when `archive` is absent; fails `archive_digest` when `archive` is not a plain object, `path` fails `^\.spec/workspaces/[a-zA-Z0-9._-]+/orchestrator/resume-state-archive\.md$`, `digest` fails `^sha256:[a-fA-F0-9]{64}$`, the file is unreadable, or `sha256Digest(content)` mismatches. It never parses the archive body — hashing is the only read.
3. `evaluateResumeReadiness` runs `archive_digest` in the common check list after `predicateLastGreenVerdictsConsistent`, for every role including `empty`.
4. New tests in `describe('resume-state-contract')` (`.claude/hooks/tests/pretool-agent.test.ts`):
   a. `simulatePark` helper applying the documented Step-3 contract to fixture registers: classify (verdict superseded by later `verified_at` same `phase`; authorization superseded by later `authorized_at` identical text; open item retired when marked closed; decision retired only when `touches_boundary === false`), merge prior archive registers forward, write archive (`_schema_version: "1.3.0"` + four registers, no timestamps), pin `archive: {path, digest}` in the live artifact, bump `prepared_at`.
   b. Fixture with R entries, S superseded/closed → park → live has R−S + pointer; archive has exactly S with byte-identical `decision`/`authority`/`evidence`; `dispatchResult()` allows.
   c. Two further parks, no new entries → live artifact size unchanged.
   d. One-byte archive tamper → `dispatchResult()` blocks naming `archive_digest`; no `archive` pointer → allows.
   e. 1.2.0 fixture → one park → 1.3.0 live + archive; the runbook re-grounding selection (judgment decisions with `touches_boundary` true or absent) on the live artifact finds every such decision the fixture held.
   f. Open item surviving ten parks stays live.
   g. Unparsable archive bytes with correctly pinned digest → readiness ok; wrong digest → `archive_digest` block.
5. All new tests fail before the predicate exists (red), pass after (green); existing tests stay green.

## 3. Read-first

- `issues/open/workspace-state-parks/resume-state-retention/plan.md` D2, D7
- `.claude/hooks/validation/freshness-predicates.ts` (full file; reuse `readTextFile`, `sha256Digest`, `resolveRepoRelativePath`, `ok`/`fail`)
- `.claude/hooks/tests/pretool-agent.test.ts` `resume-state-contract` describe — fixture writers (`writeResumeState`, `writeWorkspaceState`, `writeHandoff`), `dispatchResult`, `assertContains`; copy these patterns.
- `.claude/skills/admin-create-resume-state/SKILL.md` Step 3 (post-brief-1 retirement wording is the contract `simulatePark` mirrors)
- `ponytail.md` in this skill folder

## 4. Change list and needed interfaces

- `.claude/hooks/validation/freshness-predicates.ts`: add `archive` to `ResumeStateFrontmatter`; add exported `predicateArchiveDigest(resumeState: ResumeStateFrontmatter): FreshnessPredicateResult`; insert `() => predicateArchiveDigest(resumeState)` into the common check array in `evaluateResumeReadiness`.
- `.claude/hooks/tests/pretool-agent.test.ts`: `simulatePark` helper + tests 4b–4g inside `describe('resume-state-contract')`. Archive path helper: `.spec/workspaces/website/orchestrator/resume-state-archive.md` under `tempRoot`. `writeResumeState` may need an `archiveYaml`/`archive` option — extend it minimally, do not break existing callers.

## 5. Do-not, reasons and exceptions

- Do not parse the archive body in the predicate — criterion 6 requires digest-only verification.
- Do not run `archive_digest` inside the parked-handoff block — it must apply to `empty` too.
- Do not edit `validate-orchestrator-work.ts`, pretool hooks, `startup.md`, or the schema — unowned here.
- Do not add retirement by age or park count in `simulatePark` — foreclosed.
- Do not weaken existing tests to make new ones pass.
- Return a mismatch with evidence instead of changing scope; exception is a revised brief from B.

Restated: no archive parsing, no role-gating the predicate, no unowned files, no age/count retirement, no weakening; conflicts come back to B with evidence.

## 6. Ordered steps

1. Write tests 4b–4g + `simulatePark` (criteria 1–6). Run the changed-test command — new tests red (no predicate yet).
2. Implement `predicateArchiveDigest` + wiring (criteria 1–3). Re-run — green.
3. Run the full changed-test command; all green.

Advisory size: 2 files, under 20 turns.

## 7. Commands

```bash
bun test --isolate .claude/hooks/tests/pretool-agent.test.ts
AKROGON_BASE=684edc6c8d0e596f9cdedcc00133caf312300f56 bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Predicate exported and wired; tests 4b–4g green with red evidence noted; commands exit 0.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
