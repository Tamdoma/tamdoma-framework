# Implementation brief 3: frontmatter check and fallout

## 1. Goal

Plan D5 + D6 + D7: add the blocking skill-frontmatter check to `contracts-verify.ts`, fix the tests and docs that reference the removed flag, and regenerate `checksums.json`.

## 2. Numbered acceptance criteria

1. `bun run contracts:verify` exits 1 naming the file when a `.claude/skills/**/SKILL.md` (excluding `_template`) has: unparseable frontmatter, `disable-model-invocation` present, `lane` outside `script|fork`, `lane: script` outside the audited set, `libraries.required` non-empty without `context_loading.mode: conditional`, or `model` present without `effort`. Exits 0 on the current tree.
2. `bun run test:satellite-network-blueprint` exits 0 (flag assertion removed).
3. `bun run hooks:selftest` exits 0.
4. `grep -rn 'disable-model-invocation' .claude/` returns only: `.claude/hooks/tests/fixtures/` hits if any, `orchestrator.md`/`invoke-contract.md`/`delegation.md` (sibling-leaf owned, leave), and `skill-invocation-non-canonical.ts` only if the word survives in reworded comment context — aim for zero hits outside orchestrator docs.
5. `.claude/hooks/checksums.json` regenerated after hook-file edits.

## 3. Read-first

- `.claude/workflow/scripts/contracts-verify.ts` (`ContractsReport` line ~54, `verifyContracts` ~563, `toExitCode`/`runCli` ~597-640)
- `.claude/hooks/tests/scan-context-loading.ts` (`walkSkillFiles`, `extractFrontmatter` usage — copy this pattern)
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` (lines 270-281)
- `.claude/hooks/tests/test-library-injection.ts` (line ~73) and `test-rule-pipeline-order.ts` (line ~119)
- `.claude/skills/design-bootstrap-image-slots/test/scaffold.test.js` (line 10)
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `contracts-verify.ts`: add `skillFrontmatter: string[]` to `ContractsReport`; add `collectSkillFrontmatterFindings(root)` walking `.claude/skills/**/SKILL.md` (skip `_template` dir — its bracketed placeholders cannot parse, same convention as `scan-context-loading.ts`); wire into `verifyContracts`, `toExitCode` (non-empty → 1), and `runCli` (print each finding). Audited script-lane set is one constant: the 8 admin skills + dev-build-redirects.
- `test-satellite-network-blueprint.ts`: drop `|| frontmatter['disable-model-invocation'] !== true` from `badFrontmatter`.
- `scaffold.test.js`: drop the `assert.match(skill, /disable-model-invocation: true/)` line.
- `test-library-injection.ts`, `test-rule-pipeline-order.ts`: delete the `disable-model-invocation: true` line from each fixture frontmatter block.
- `skill-invocation-non-canonical.ts` line ~6: reword the comment — the harness no longer rejects flagged skills; this rule is the rejection point for registered skills.
- `two-pass-audit.md` (~line 15), `anti-ai-design-smell.md` (~line 61), `anti-ai-smell.md` (lines ~85, ~205): re-anchor pass-2 HALT on "no runtime path can enforce the structured-output schema" — delete the flag reference, keep the HALT contract text.
- `handoff-fieldmap.md`: delete the `disable_model_invocation` table row.
- `r1-r7-execution-method.md` (~line 535): drop `disable-model-invocation` from the field list.
- Regenerate `.claude/hooks/checksums.json`: `bun .claude/hooks/scripts/generate-checksums.ts`.

## 5. Do-not, reasons and exceptions

- Do not change `scan-context-loading.ts` — its `library-mode-missing` check stays; the new check duplicates the invariant inside contracts:verify deliberately (criterion names contracts:verify).
- Do not touch orchestrator docs — sibling leaf `orchestrator-docs-skill-lane` owns them.
- Do not weaken the audited lane set or add config knobs — the set is a constant by design.
- Do not edit anything under `issues/`.
- Fixture roots in `test-contracts-verify.ts` have no SKILL.md; if the new check breaks a fixture test, that is a mismatch — return it with evidence.

## 6. Ordered steps

1. Write the check in `contracts-verify.ts` → red probe: temporarily add `lane: script` to `test-verify` and a flag line to any SKILL.md, confirm exit 1 naming both, revert → criterion 1.
2. Test fixes (satellite blueprint, scaffold, two fixture frontmatters) → criteria 2-3.
3. Doc/comment edits → criterion 4 grep.
4. `generate-checksums.ts` → criterion 5.
5. Run section 7 commands; paste output.

Advisory size: ~10 files, under 15 turns.

## 7. Commands

```text
export AKROGON_BASE=d9116efc8f2dc75cb71a3548e7c003942f24685f
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun run test:satellite-network-blueprint
bun run hooks:selftest
bun run hooks:typecheck
```

## 8. Done-when, evidence and report

Check blocks on violations and passes clean; fallout tests green; checksums regenerated; report filled below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
