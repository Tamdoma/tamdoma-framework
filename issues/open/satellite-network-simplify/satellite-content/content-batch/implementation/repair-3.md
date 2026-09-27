# Repair brief R3: legacy producer, grep gate, doc count

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/content-batch`. Run all commands from the worktree root. Fixes review-A F1, review-B F6, review-A N1.

## 1. Goal

Give the legacy blueprint handoff its `mode: per-site`, restore the criterion-9 grep gate, and correct the stale skill count doc.

## 2. Numbered acceptance criteria

- R3.1 The `per-site-content-weave` phase in `.claude/workspaces/seo/blueprints/satellite-network.md` declares `inputs: {mode: per-site}`, following the existing `per-site-deploy` inputs pattern. A test asserts the phase carries that input (extend the satellite-network blueprint test if it enumerates phases there, else the batch-admission test file).
- R3.2 `git grep -n -i -E "anthropic|llm_provider|LLM_CAPTURE|LLM_PROVIDER" -- .claude/skills/write-satellite-content` returns no match. The negative test keeps proving env-scrub plus absence; only the literal tokens are constructed indirectly (split concatenation with a comment explaining the gate).
- R3.3 `docs/reference-index.md` states the live skill count from `find .claude/skills -maxdepth 2 -name SKILL.md | wc -l`.
- R3.4 All existing tests pass; `bun run test:satellite-network-blueprint` passes with the blueprint edit.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Leaf `review-A.md` F1 and N1, leaf `review-B.md` F6
- `.claude/workspaces/seo/blueprints/satellite-network.md` (per-site-deploy inputs pattern), `.claude/workflow/orchestrator/input-manifest.md` (phase-input copy rule)
- `test/content-batch-negative.test.ts` (the two literal matches)
- Pattern to copy: the `deploy_mode: satellite` phase input row.

## 4. Change list and needed interfaces

- `.claude/workspaces/seo/blueprints/satellite-network.md`: add the one inputs block; no other row changes.
- Blueprint or admission test: assert `mode: per-site` on that phase (read the YAML, no mocks).
- `test/content-batch-negative.test.ts`: indirect the two literals only.
- `docs/reference-index.md`: one-line count fix.

## 5. Do-not, reasons and exceptions

- Do not touch the orchestrator wrapper or any other blueprint row; the phase input is the sanctioned single-point fix. Exception: none.
- Do not weaken the negative test's proof (scrubbed env, zero trap calls, static absence). Exception: none.
- Do not reword the criterion; the no-match invariant is what makes the gate meaningful. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Reasons restated: single-point fix, proof strength, and gate meaning stay intact unless B revises this brief.

## 6. Ordered steps

1. Add the blueprint inputs block plus its test; run the blueprint test green.
2. Dodge the literals; run the criterion-9 grep empty and the negative file green.
3. Fix the doc count; run the skill dir and the section 7 command.

Advisory size: about 4 files and under 14 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
export AKROGON_BASE=a96cd9eaf48495ec5b1bf7285256752d650adfed
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when R3.1-R3.4 hold with pasted output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
