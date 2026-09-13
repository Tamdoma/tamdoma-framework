# Review A: resume-state-retention

Base: `684edc6c8d0e596f9cdedcc00133caf312300f56`
Reviewed head: `20e5137b0` (diff: 11 files, +365/−19)
Debate: `no` — no positions/rebuttal artifacts expected or present.

## Verification evidence

- `bun run hooks:selftest` — 1475 pass, 0 fail (includes the six new `resume-state-contract` archive tests).
- `AKROGON_BASE=684edc6c8d0e596f9cdedcc00133caf312300f56 bun run hooks:parity` — 36 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing test-audit-backlink-portfolio warnings only).
- Worktree clean at review time; `checksums.json` regenerated post-rebase per D8.

## Criteria check

- C1: `simulatePark` test retires superseded verdict/authorization, closed open item, `touches_boundary: false` decision; asserts byte-identical `decision`/`authority`/`evidence` in archive and pinned `archive` pointer in live artifact. Pass.
- C2: live artifact size asserted unchanged after two further parks. Pass.
- C3: one-byte tamper blocks with `archive_digest`; no-pointer artifact dispatches. Pass.
- C4: 1.2.0 fixture reparks to 1.3.0 + archive; re-grounding selection (`judgment` + `touches_boundary !== false`) finds both boundary decisions. Pass.
- C5: open item survives ten `simulatePark` runs. Pass.
- C6: unparsable archive bytes with correct digest allow; wrong digest blocks. Pass.
- C7: all three commands exit 0 (above).

## Plan conformance

- D1: schema gains `archive` object field; version stays 1.3.0. Top-level fields are optional unless in `required_fields`, so no `required: false` needed.
- D2: `predicateArchiveDigest` matches spec — absent → ok; non-object/bad path/bad digest shape → fail; `readTextFile` + `sha256Digest` compare, no body parse. Wired after `predicateLastGreenVerdictsConsistent`, runs for `empty` role (verified by the unparsable-archive test).
- D3/D4/D5/D6: SKILL.md and runbook edits match plan wording; verbatim-pinned phrases preserved (runbook contract test passes).
- D7: tests inside `describe('resume-state-contract')` in the owner file; `simulatePark` mirrors documented Step 3.
- D8: checksums regenerated.
- `validate-spec-path.ts` and `skill-dependencies.yaml` diffs are required consequences of `produces.archive_path` (write-lane whitelist + generated deps file); in-scope per D5's write-lane intent.
- No `AREA.md` files in the diff; area check not applicable.

## Findings

Fix: none.

Nits:
- N1: `report-1.md` claims `ponytail.md` "does not exist in the skill folder." It exists in both `~/.pi/agent/skills/implement-issue/` and `~/.agents/skills/implement-issue/`. Report inaccuracy only; no code impact.
- N2: `ARCHIVE_DIGEST_PATTERN` accepts uppercase hex (`[a-fA-F0-9]`) but the digest comparison is case-sensitive, so an uppercase-but-correct digest fails with "does not match" rather than a shape error. Fails closed; matches plan D2 verbatim.

## Verdict

`nits` — all seven acceptance criteria verified, no defects.

## Merge rebase — conflict (check.fix requested)

Rebase target: `origin/main` = `bc1542c9c` (`agent-lane-removal`: deleted the Agent lane, pretool-agent hooks, spawn ledger, and the `reentry_reference` park role; Skill lane is now the only dispatch path).

Rebase completed onto `bc1542c9c` with conflict markers staged in place (`akrogon phase` requires a clean worktree). Files still containing `<<<<<<<` markers for B to resolve: `.claude/docs/concepts.md`, `framework-overview.md`, `llm-context.md`, `.claude/hooks/checksums.json` (regenerate instead), `.claude/workflow/orchestrator/compact-boundary-resume.md`, `learnings/LESSONS.md` (same-line index conflict — keep both entries). `.claude/hooks/tests/pretool-agent.test.ts` was staged as kept (ours) over the upstream deletion and needs porting, not resurrection. New head: `8232d7d68`.

Conflicting files:

- `.claude/hooks/tests/pretool-agent.test.ts` — **DU: deleted upstream, modified by leaf.** The `resume-state-contract` describe, `simulatePark`, and the six archive tests were written against the deleted Agent-lane harness. Upstream moved resume-gate coverage to `.claude/hooks/tests/pretool-skill.test.ts` (`describe('pretool-skill-resume-gate')`) with a different harness: `runSkill(skill, handoffPath)` spawns `pretool-skill.ts`, `expectResumeBlock(result, predicate)` asserts exit 2 + `predicate=`, `writeResumeState(digest)` takes only a digest, and there is no `dispatchResult`, `finalizeProvisionalSpawnAdmission`, or ledger. Port the archive tests there: extend its `writeResumeState` (or add a sibling writer) with `schemaVersion`, `parkedHandoffRole` (`armed_gate`/`empty` only — `reentry_reference` is gone upstream), register YAML options, and `archive`; replace `dispatchResult()` with `runSkill` + `expectResumeBlock`/`status === 0`; drop `reentry_reference` cases.
- `.claude/workflow/orchestrator/compact-boundary-resume.md` — take upstream step 4 verbatim (no `reentry_reference`), keep our appended step-5 clause "Re-grounding reads the live `resume-state.md` only; the archive is never consulted at resume."
- `.claude/docs/concepts.md`, `framework-overview.md`, `llm-context.md` — upstream removed `reentry_reference` phrasing; take upstream text and re-apply only the archive-sidecar clause from our side.
- `.claude/hooks/checksums.json` — regenerate with `bun .claude/hooks/scripts/generate-checksums.ts` after all resolutions.

Clean-merged but verify against upstream: `freshness-predicates.ts` (upstream `parked_handoff_role` is now `'armed_gate' | 'empty'` and `predicateParkedHandoffRole` no longer checks the ledger — our `archive` field + `predicateArchiveDigest` merged cleanly), `validate-spec-path.ts`, `resume-state.schema.yaml` (upstream enum is `["armed_gate", "empty"]`), `SKILL.md` (auto-merge kept no `reentry` text — confirmed), `skill-dependencies.yaml`.

After resolution: refresh `AKROGON_BASE` from `akrogon config`, run all `checks` commands, then push.

## Re-check after check.fix (round 1)

Repair diff reviewed: `bc1542c9c..aef88ce9b` (baseline = rebase target `bc1542c9c`).

- Conflicts resolved correctly: docs/runbook take upstream text (no `reentry_reference`) plus the archive clause; `learnings/LESSONS.md` keeps both entries; `checksums.json` regenerated; no `<<<<<<<` markers remain.
- `pretool-agent.test.ts` deleted per upstream; all six archive tests + `simulatePark` ported to `pretool-skill.test.ts` under `pretool-skill-resume-gate`, adapted to `runSkill`/`expectResumeBlock`, `reentry_reference` cases dropped. Port is faithful to the original assertions.
- `predicateArchiveDigest` intact, wired after `predicateLastGreenVerdictsConsistent` (line 334).
- `issues/` diff vs base is empty (`requireCodeOnly` clean).
- Evidence: `bun test ./.claude/hooks/tests/pretool-skill.test.ts` 15/0; `bun run hooks:selftest` 1322/0; `AKROGON_BASE=bc1542c9c… bun run hooks:parity` 13/0; `bun run contracts:verify` ok.
- Earlier findings confirmed: N1/N2 stand. No defect introduced by the repair.

Verdict: `nits`.
