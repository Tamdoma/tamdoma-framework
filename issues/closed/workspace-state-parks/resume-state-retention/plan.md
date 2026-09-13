# Plan: resume-state-retention

## Decisions

- **D1 — Schema: one optional `archive` object, no version re-bump.** `.claude/schemas/resume-state.schema.yaml` gains `archive: { type: object, description }` under `fields:`; `version` stays `1.3.0` and the `_schema_version` enum is untouched (empty-park-shape owns the bump). The validator has no nested-object field rules, so `path`/`digest` shape enforcement lives in `predicateArchiveDigest` (D2); the schema entry documents the field and rejects non-object values only.
- **D2 — `predicateArchiveDigest` in `freshness-predicates.ts`.** `ResumeStateFrontmatter` gains `archive?: { path: string; digest: string }`. The predicate returns `ok` when `archive` is absent; otherwise it requires a plain object with `path` matching `^\.spec/workspaces/[a-zA-Z0-9._-]+/orchestrator/resume-state-archive\.md$` and `digest` matching `^sha256:[a-fA-F0-9]{64}$`, then reads the file bytes via `readTextFile` and compares `sha256Digest(content)` to the pinned digest. It never parses the archive body — hashing is the only read. It is appended to the common check list in `evaluateResumeReadiness` (after `predicateLastGreenVerdictsConsistent`), so it runs for every role including `empty`. Predicate name: `archive_digest`.
- **D3 — Archive file shape.** `resume-state-archive.md` is markdown with YAML frontmatter holding `_schema_version: "1.3.0"` and the four registers (`last_green_verdicts`, `open_items_register`, `operator_authorizations_carried_forward`, `decisions_register`) under the same item shapes as the live schema. No timestamp field: archive bytes are a pure function of retired registers, so a park that retires nothing new rewrites identical bytes and the pinned digest stays stable (criterion 2). `mini_blueprints_completed` has no retirement rule and stays live-only.
- **D4 — Retirement rule in `admin-create-resume-state` Step 3.** On every park the skill merges the prior live registers with the prior archive registers (when the pointer exists), classifies each entry, writes the archive with all retired entries, then writes the live artifact with `archive: {path, digest}` pinned to the archive bytes. Retirement: a `last_green_verdicts` entry is superseded when a later `verified_at` verdict for the same `phase` exists; an authorization is superseded when a later `authorized_at` entry with identical `authorization` text exists; an open item retires when the park input marks it closed; a decision retires only when `touches_boundary` is `false` (absent means true, stays live). Never by age or park count. An existing archive pointer whose file is missing, unreadable, or unparseable halts `INVALID_PRIOR_ARTIFACT` — the skill must carry its entries forward, never silently drop them. A 1.2.0 (or earlier) prior artifact reparks into 1.3.0 by the same path: prior registers classify, archive is written, live artifact declares 1.3.0.
- **D5 — SKILL.md edits.** Step 1 gains a migration note (prior artifact of any accepted version is read for its registers; a declared `archive` pointer is resolved and parsed). Step 3 gains the retirement procedure and the `archive` frontmatter field. `produces:` gains `archive_path` with `output_path_pattern: "/.spec/workspaces/[workspace]/orchestrator/resume-state-archive.md"` so the write-lane contract covers the new output. Step 5's `## Verification Notes` reports retired-vs-live counts per register alongside the existing authority counts.
- **D6 — Runbook wording.** `compact-boundary-resume.md` resume step 5 gains one clause: re-grounding reads the live `resume-state.md` only; the archive is never consulted at resume. The pinned phrases the contract test asserts (`touches_boundary` is `true` or absent; report contents; `rejected` verdict halts; legacy exclusions) are preserved verbatim. `startup.md` is not an owned surface — unchanged.
- **D7 — Tests live in `pretool-agent.test.ts` under `describe('resume-state-contract')`.** That is the owner file the merged remaining-module-tests leaf assigned to this contract. A `simulatePark` test helper applies the documented Step-3 contract to fixture registers (classify, write archive, pin digest, write live artifact, bump `prepared_at`), which is how "through the skill contract" is exercised — the skill is a prompt, not executable code, so the test simulates its documented procedure and validates outputs through the real schema validator and `evaluateResumeReadiness`.
- **D8 — Checksums last.** `generate-checksums.ts` hashes every `.ts` under `.claude/hooks/` including tests; `bun .claude/hooks/scripts/generate-checksums.ts` runs after the merge rebase as the final step (checksums-after-rebase lesson).

## Read-first

- `issues/open/workspace-state-parks/resume-state-retention/{brief,design}.md`
- `.claude/schemas/resume-state.schema.yaml` (1.3.0 shape, `required_unless`/`forbidden_when` precedent)
- `.claude/hooks/validation/freshness-predicates.ts` (`evaluateResumeReadiness`, `readTextFile`, `sha256Digest`, `resolveRepoRelativePath`)
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` (object-type check only; no nested rules)
- `.claude/skills/admin-create-resume-state/SKILL.md` (Steps 1–5, halt table, `produces`)
- `.claude/workflow/orchestrator/compact-boundary-resume.md` (resume step 5)
- `.claude/hooks/tests/pretool-agent.test.ts` `resume-state-contract` describe (fixture writers, `dispatchResult`, runbook contract tests)
- `issues/open/hook-test-consolidation/remaining-module-tests/plan.md` (owner-file map)
- `learnings/LESSONS.md` (checksums-after-rebase; verbatim-assertion lesson)

## Interfaces

- `ResumeStateFrontmatter.archive?: { path: string; digest: string }` — optional; absent means no archive.
- `predicateArchiveDigest(resumeState: ResumeStateFrontmatter): FreshnessPredicateResult` — new export, predicate name `archive_digest`.
- Archive path pattern: `^\.spec/workspaces/[a-zA-Z0-9._-]+/orchestrator/resume-state-archive\.md$`; digest pattern: `^sha256:[a-fA-F0-9]{64}$`.
- Archive frontmatter: `_schema_version: "1.3.0"` plus the four registers with live-schema item shapes; no timestamps.
- `evaluateResumeReadiness` order: artifact → parse → `prepared_at_fresh` → `last_green_verdicts_consistent` → `archive_digest` → (non-empty roles) parked-handoff predicates.

## Ordered checklist

1. `.claude/schemas/resume-state.schema.yaml`: add `archive` object field per D1. (criteria 1, 3)
2. `.claude/hooks/validation/freshness-predicates.ts`: `archive` on `ResumeStateFrontmatter`, `predicateArchiveDigest`, wire into `evaluateResumeReadiness` per D2. (criteria 3, 6)
3. `.claude/skills/admin-create-resume-state/SKILL.md`: Step 1 migration note, Step 3 retirement procedure + `archive` field, `produces.archive_path`, Step 5 counts per D4–D5. (criteria 1, 4, 5)
4. `.claude/workflow/orchestrator/compact-boundary-resume.md`: step 5 live-artifact-only clause per D6. (criterion 4)
5. `.claude/hooks/tests/pretool-agent.test.ts`: `simulatePark` helper and new tests per D7 covering criteria 1–6 (see Verification). (all criteria)
6. Regenerate `.claude/hooks/checksums.json` after rebase per D8; run `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify`. (criterion 7)

## Verification

- Criterion 1: fixture with R register entries, S superseded/closed → `simulatePark` → live artifact holds R−S entries plus `archive` pointer; archive holds exactly the S entries with byte-identical `decision`/`authority`/`evidence`; both artifacts pass `validateYamlFrontmatter` (live) and `evaluateResumeReadiness` returns ok.
- Criterion 2: two further `simulatePark` runs with no new entries → live artifact size unchanged.
- Criterion 3: flip one archive byte → `evaluateResumeReadiness` fails with predicate `archive_digest`; artifact with no `archive` passes.
- Criterion 4: 1.2.0 fixture → one `simulatePark` → 1.3.0 live artifact + archive; applying the runbook re-grounding selection to the live artifact finds every `touches_boundary` (true or absent) `judgment` decision the fixture held.
- Criterion 5: open item surviving ten `simulatePark` runs remains live.
- Criterion 6: archive file containing unparsable bytes with a correctly pinned digest → `evaluateResumeReadiness` ok (digest-only verdict); same bytes with wrong digest → `archive_digest` fail.
- `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify` exit 0; `checksums.json` regenerated post-rebase.

## Open limitation

The schema validator cannot express `archive.path`/`archive.digest` shape (no nested-object rules), so a malformed `archive` object passes `validateYamlFrontmatter` and is caught only by `archive_digest` at readiness time. Retirement classification itself is a documented skill procedure; tests simulate it rather than execute it, so a skill run that deviates from its own Step 3 is not mechanically caught.

## Dependencies

- `empty-park-shape` — merged; owns the 1.3.0 bump and `empty` role this leaf builds on.
- `remaining-module-tests` — merged; owns the test-file layout (`pretool-agent.test.ts` as the resume-state-contract owner).
