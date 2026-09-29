# Brief-3: real pretool proof for the 5 handoffs

## 1. Goal

Cover plan D5, D6, D8: a new sibling `describe` in the pretool suite spawning the real `pretool-skill.ts` gatekeeper on each of the 5 fresh-workspace handoffs plus one refusal, saving machine-readable output to a surviving artifact file. Prerequisite unit 1 (vocabulary, routing, labels) has landed before this worktree was cut. Independent of unit 2 (different file).

## 2. Numbered acceptance criteria

1. Each of the 5 handoffs from brief-2's matrix (same routes, inputs, predecessor setup) dispatched through a real `bun .claude/hooks/pretool/pretool-skill.ts` spawn exits 0.
2. One handoff with a missing ordinary required input is refused (nonzero exit with a BLOCK marker naming the key).
3. Per-handoff `{handoff, exit, stdout, stderr}` JSON is written to `<tempRoot>/write-destination-pretool-results.json`, and no `afterAll` in the new `describe` deletes it.
4. Red evidence: with labels stripped from the temp subroutine copies (pre-unit-1 content), a fresh handoff spawn is refused; with labels, it exits 0.

## 3. Read-first list

- `.claude/hooks/tests/pretool-skill.test.ts` lines 1-60, 330-360, 470-500, 860-875 (temp root, `runSkill` spawn, allow-precedent assertions, scoped cleanup)
- `.claude/extensions/redirect-continuity/extension.yaml` (phase order and exact per-handoff input keys)
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/redirect-crawl-input/write-destination-inputs/implementation/brief-2.md` (the handoff matrix to mirror)
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/redirect-crawl-input/write-destination-inputs/plan.md` (D5, D6, D8)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: `runSkill` (`spawnSync('bun', [pretoolSkillPath], {cwd: tempRoot, env: {CLAUDE_PROJECT_DIR: tempRoot, TAMDOMA_TEST_SPEC_ROOT, TAMDOMA_TEST_MODE: 'true'}})`). Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

Prerequisite: unit 1 landed. Owned paths: the appended sibling `describe` at the end of `.claude/hooks/tests/pretool-skill.test.ts` only. Shared resource: none (own `mkdtempSync` root; never touch the existing describe's root or its `afterAll`).

- Setup: own temp root; `cpSync` live `.claude/skills`, `.claude/schemas`, `.claude/workflow` into it; append the same fixture routes as brief-2 to the temp copies' `SKILL.md` frontmatter (dev-build-redirects `propose-only`/`review-only`/`emit-only`, audit `inventory-only`; test-verify uses live `redirect-continuity`); temp subroutine files stay byte-identical to live. Add further fixture files only when a spawn's stderr names a missing one, and report each addition.
- Handoffs: same 5 as brief-2 section 4 (direct mode, fixture routes, predecessor files created in order, destinations absent, `verified_inputs` complete, `user_confirmation: {proceed: true}`, `outputs.log_path` under `.spec/`), written as JSON under temp `.spec/` and dispatched as `args` handoff paths. Negative: propose handoff minus `pages_root`.
- Spawn envelope mirrors the nearest allow-precedent (`tool_name: 'Skill'`, `tool_input: {skill, args: handoffPath}`); assert exit 0 and no BLOCK marker for the 5, refusal for the negative.
- After all spawns, write the results JSON artifact (criterion 3).

Interfaces: `spawnSync('bun', [pretoolSkillPath], opts)` per `runSkill`; handoff JSON shape from brief-2.

## 5. Do-not, reasons and exceptions

- No edits outside the appended `describe` (never the existing describe, its helpers, or its `afterAll`). Reason: the existing suite's fixtures and cleanup are not this unit's. Exception: none.
- No hook sources, subroutines, live skills, routes, or `extension.yaml` edits. Reason: units 1 and 4 own those surfaces; locked scope. Exception: a revised brief from B.
- No `checksums.json` edit. Reason: unit 4 owns it. Exception: none.
- No weakening of the negative (it must stay a genuinely missing ordinary input, not an empty string or wrong type). Reason: criterion 2 needs the real refusal path. Exception: none.
- No deleting or moving the artifact file after writing it. Reason: the implementation report must name a live path. Exception: none.
- On any conflict between this brief and the live code, return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from B authorizing the change.

Restated: append-only in one test file with a surviving artifact, because sibling units and locked scope depend on it; the only way out of scope is a revised brief from B.

## 6. Ordered steps

0. `bun install` in the worktree root.
1. Read every section-3 path (criteria 1-4).
2. Write setup + one spawn for the verify handoff first (criteria 1, 3); iterate on stderr predicates until exit 0, adding only stderr-demanded fixtures.
3. Extend to all 5 handoffs in order plus the negative (criteria 1-2).
4. Write the artifact file and assert its presence and shape in-test (criterion 3).
5. Red run for criterion 4: overwrite the 5 temp subroutine copies with `git show 67f9c6f64ecdaa0ff577e7197f82fee6f063df53:<repo-relative path>` content in a scratch temp root (or re-run setup there), spawn one fresh handoff expecting refusal, paste output, then confirm the committed suite green.
6. Section-7 command (criteria 1-3).
7. `git add` only the owned test file and commit with message `write-destination-inputs: pretool dispatch proof (U3)`.

Advisory size: about 1 file, under 12 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

The changed-test command only, from the worktree root:

```bash
export AKROGON_BASE=67f9c6f64ecdaa0ff577e7197f82fee6f063df53; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted authoring runs use `bun test ./.claude/hooks/tests/pretool-skill.test.ts` (the `./` prefix is required).

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted red and green outputs, the artifact path is live and pasted, the section-7 command is pasted green, and exactly one commit holds only the owned file. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

## Repair note 2026-09-29 (check.fix round 1, review-B F1)

This brief was correct ("destinations absent"); the worker's `createPredecessors` deviated by writing `approved-redirect-map.json` for the review iteration. Correction: decisions/proposed are created for review/emit/verify, but approved only for emit/verify, plus a per-handoff destination-absent assertion guard in the dispatch loop. No criterion weakened.
