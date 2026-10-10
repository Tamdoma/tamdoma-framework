# Brief U2 — post-extraction check CLI + fixtures

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/agent-content-extraction-u2` (all paths below are relative to it).

## 1. Goal

New `check-extracted-entries.js` CLI invoking the merged candidate-binding contract on extracted entries, plus fixtures proving brief criteria 3, 4, 5 (check half), and 6 (plan D3, D4, D6 proof).

## 2. Numbered acceptance criteria

- AC1: CLI arg shape `--data <page-data.json|dir> --writer <dir> --writer-manifest <yaml> --composition <composition.json> --component-map <json> --manifest <yaml> --log <md> [--asset-root <dir>] [--ia <md>]`; exit 0 silent-ish on pass, nonzero listing named findings `{unit_id, consumer_id, kind, source_ref, producer}` on fail.
- AC2: per-prop ref synthesis: each entry value matched against inventory unit texts (normalized exact match, numbers as rendered, greedy in document order); synthesized refs + `{literal}` scalar props fed to `checkBinding` with producer `dev-extract-batch`; `shown`/`component`/`sources` from composition binding + authority; siblings by shared-source rule (Gate 12 parity).
- AC3: fixtures prove all eight criterion-3 kinds fail named (dropped block, detached price, reordered steps, lost link target, crossed caption, N:1 missing/overlap/ambiguous, Props mismatch, blank shown) and that comments + `METADATA` tail never count.
- AC4: `missing-unit` fixture: a manifest unit absent from log-frontmatter `units[]` yields a named finding (log body ignored).
- AC5: four #165 before/after pairs (H2-kept, anchor-comment, hero-by-role, H1-not-subheadline): same writer input, "before" entry fails, "after" entry passes.
- AC6: one criterion-5 fixture: a form-mismatched input completes (no halt concept in the CLI) and its form question appears as a finding.
- AC7: `bun run test:check-extracted-entries` (new script, wired into `framework:verify:rest`) passes; one deliberate break (drop a unit from a passing entry) turns the suite red, then reverted.

## 3. Read-first list

- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` (`buildInventory`, `checkBinding`, `loadComponentProps`, finding `{page, consumerId, target, rule, producer}`)
- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` (CLI to mirror: sibling derivation, authority passing, exit shape)
- `.claude/hooks/infrastructure/log-facts.ts` (frontmatter `units[]` reader; body ignored)
- `.claude/skills/dev-build-astro/scripts/lib/composition/content-authority.js` (`normalizeContentAuthority`, `consumerId`)
- Copy this pattern: `verify-extract-template-family-fixtures.ts` + `test/extract-template-family-fixtures/` layout for the new verifier + fixture root.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

Must land first: nothing (imports merged sibling code). Owned paths: `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` (new), `.claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts` (new, same runner pattern as the extractor verifier), `.claude/skills/dev-build-astro/test/check-extracted-entries/` (new fixture root), `package.json` (`test:check-extracted-entries` script + `framework:verify:rest` token). Shared test resource: none.
Binding facts: writer sources split on `<!-- section: id -->` markers, `METADATA` tail excluded (spine `writerPageSections` helper shows the rule). Finding map: `{unit_id: page, consumer_id: consumerId, kind: rule, source_ref: target, producer}`. U5 later appends a different token to the same `framework:verify:rest` line from the landed HEAD — keep this unit's edit to one token insertion.

## 5. Do-not, reasons and exceptions

- Do not modify `candidate-binding.js`, `log-facts.ts`, or `content-authority.js` — merged sibling surfaces; import them. Exception: none.
- Do not add finding kinds beyond the mapped rules plus `missing-unit` — new taxonomy needs a design decision. Exception: a revised brief from A.
- Do not hand-roll inventory parsing — call `buildInventory`. Reason: one inventory implementation. Exception: none.
- Do not write byte-identical golden agent outputs — fixtures assert named findings / pass-fail, not full text equality. Reason: no identical-regeneration promise. Exception: none.
- Return a mismatch with evidence to A instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Reasons restated: sibling surfaces stay untouched to avoid conflicts and drift; taxonomy and golden-output bans come from the locked design; the only exception path is a revised brief from A.

## 6. Ordered steps

1. Fixture root skeleton + verifier (AC3–AC6 scaffolding): copy the extractor-verifier shape; one passing + one failing smoke case first; run direct `bun <verifier>` → red/green as expected.
2. `check-extracted-entries.js` (AC1–AC2): arg parse → per-unit inventory → synthesis → `checkBinding` → finding map → exit code. Prove AC2 against the smoke cases.
3. Criterion-3 fixtures (AC3): eight fail cases + comments-ignored pass case.
4. `missing-unit` + #165 pairs + criterion-5 case (AC4–AC6).
5. `package.json` wiring + `bun run test:check-extracted-entries` green (AC7); deliberate-break red check, revert.
6. Run section-7 commands.
- Advisory size: 4 files/dirs, under 20 turns.

## 7. Commands

Run from the worktree, in order:
- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`
- `export AKROGON_BASE=1d0f1c422d82de316c2ecaaf64b7ed20d33ce416` then `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`
- Targeted: `bun run test:check-extracted-entries`
- A runs criterion proof and every `checks` command separately; run only the above.

## 8. Done-when, evidence and report

Done when AC1–AC7 hold with pasted command results. A commit changing an existing test file matched by `src/test-files.ts` ends its message with a `Test-Change: <exact path> <source and reason>` trailer per changed old test file. Commit only this chunk in the worktree; return the commit ID, changed-test output, and the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
