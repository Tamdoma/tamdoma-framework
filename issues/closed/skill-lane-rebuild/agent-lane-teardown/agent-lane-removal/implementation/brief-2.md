# Sub-brief 2: test dispositions + scan-skill-shape flip (plan D10 scanner/test, D13)

## 1. Goal

Apply plan D13 test dispositions and the D10 scanner-side sentence flip so the hook test suite is green after brief-1's deletions. Skill/doc carrier files belong to brief-3 — do not touch them.

## 2. Acceptance criteria

1. Deleted test files absent: `.claude/hooks/tests/{agent-lane-scope-tripwires,pretool-agent,spawn-gate,library-injection,subagentstart-libraries,spawn-authorization-controls,validate-mode-source,normalize-agent-canonicalization}.test.ts` and the 7 fixtures `.claude/hooks/tests/harness/fixtures/{pretool,posttool}-agent-*.json`.
2. Rewritten tests pass and assert the new Skill-lane behavior (list in section 4).
3. `scan-skill-shape.ts` `CROSS_SKILL_LANE_SENTENCE` matches the contract-doc Skill-lane form and `scan-skill-shape.test.ts` `laneSentence` matches it; `bun .claude/hooks/scripts/scan-skill-shape.ts` reports no `cross_skill_lane` findings only after brief-3 updates the carriers — for this unit the scanner code + test must agree and the test must pass.
4. `bun run hooks:selftest` exits 0; `bun run hooks:typecheck` exits 0.
5. `handoff.test.ts` keeps its `.libraries.md` non-match assertion (regression guard, plan L4).

## 3. Read-first list

- `../plan.md` D10, D13, L3, L4, L5 (authoritative).
- `.claude/hooks/scripts/scan-skill-shape.ts` + `.claude/workflow/skill-shape-contract.md` (the new sentence source of truth — copy it verbatim from the contract doc).
- Each test file listed below before editing it.
- `~/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list

Delete (criterion 1): the 8 test files + 7 JSON fixtures named above.

Rewrite per plan D13:

- `declared-output-window.test.ts` — pretool-agent→pretool-skill, posttool-agent→posttool-skill, drop the intent-gate authorization helper (Skill lane needs none).
- `hook-state.test.ts` — drop the parallel-tracker describe; rewrite the posttool-agent workspace test against posttool-skill.
- `hook-syntax.test.ts` — drop deleted files from both lists.
- `hook-runtime-overhead.test.ts` — drop the pretool-agent assertion + posttool-agent drain test; keep posttool-skill.
- `frontmatter-fence-closure.test.ts` — posttool-agent source assertion → posttool-skill.
- `phase-actor.test.ts` — posttool-agent snapshot-count assertion → posttool-skill only.
- `rule-pipeline-order.test.ts` — expected rule list minus the 4 deleted rules; drop `setSpawnOverride`.
- `gates.test.ts` — drop `spawn_gate` cases.
- `handoff.test.ts` — keep; `.libraries.md` non-match stays (L4).
- `write-lane-reachability.test.ts` — sidecar lane test → assert blocked; drop pretool-agent entries; PROCEED assertion → a surviving control token.
- `validate-handoff-schema.test.ts` — drop library-injection require, `reentry_reference` park case, ledger calls.
- `userprompt-controls.test.ts` — drop PROCEED/spawn-control tests; keep task-notification.
- `verification-gates.test.ts` — Agent invocation → Skill.
- `registry-path-normalization.test.ts` — Agent normalize probe → Skill.
- `scan-skill-shape.test.ts` — `laneSentence` updated to the contract-doc Skill-lane sentence.
- `run-hook.ts` — comment example only (Agent → Skill).

Scanner (D10 code part): `scan-skill-shape.ts` `CROSS_SKILL_LANE_SENTENCE` becomes the contract-doc Skill-lane form ("…and invoke through the `Skill` tool with the handoff path as the argument." — copy the exact sentence from `skill-shape-contract.md`).

## 5. Do-not, reasons and exceptions

- Do not touch source files under `.claude/hooks/` outside `scripts/scan-skill-shape.ts` — brief-1 owns them; if a test failure traces to a brief-1 miss, return a mismatch with evidence.
- Do not touch SKILL.md files, kit templates, or `skill-shape-contract.md` — brief-3 owns the carriers and the contract note.
- Do not delete `handoff.test.ts` or weaken surviving assertions.
- Do not add new test coverage beyond what the dispositions require.
- Mismatch → return evidence to B. Exception: revised brief from B.

Reasons restated: source fixes belong to brief-1's scope or a B repair; carrier files are brief-3; the leaf is deletion, not expansion.

## 6. Ordered steps

1. Delete the 8 test files + 7 fixtures (criterion 1).
2. Update `scan-skill-shape.ts` + `scan-skill-shape.test.ts` together (D10).
3. Rewrite the remaining test files in the order listed in section 4.
4. `bun run hooks:typecheck` then `bun run hooks:selftest`; fix fallout within this brief's scope.

Advisory size: ~26 files, under 110 turns.

## 7. Commands

```text
AKROGON_BASE=7ea1523ee72e1c01cf3346fb73c6fa7ec8c9f1f4 sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Also run `bun run hooks:selftest` and `bun run hooks:typecheck` — both must be green at the end of this unit.

## 8. Done-when, evidence and report

Criteria 1–5 verified with pasted output. Record the exact per-file disposition applied (deleted/rewritten/kept) — the leaf log needs it verbatim.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
