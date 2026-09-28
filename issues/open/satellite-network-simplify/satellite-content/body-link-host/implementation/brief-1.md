# Brief-1: batch worker sentinel rule + reachability test

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/body-link-host-u1`. Brief path: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-content/body-link-host/implementation/brief-1.md`.

## 1. Goal

Implement plan C1+C2 (D1, D5): teach the batch worker sentinel placement in `write-satellite-batch/SKILL.md` and prove the instruction reaches the rendered batch worker with a lasting test.

## 2. Numbered acceptance criteria

- AC1: `write-satellite-batch/SKILL.md` Page-unit bullet carries the rule: when the brief's `client_link.position` is `body`, emit exactly one body-link sentinel at the injected subroutine's host spot; when the subroutine says the kind never hosts a body link, record a refusal in the evidence draft instead of omitting silently. Test first: red (rule absent), then green.
- AC2: new `bun:test` file renders the batch worker via `inject-context --render meta-batch-slot-1` with a batch handoff fixture and asserts the rendered context contains the AC1 rule key phrases and at least one `## Subroutine:` section.
- AC3: the same test asserts every `meta-batch-slot-N/SKILL.md` (N 1-5) holds no sentinel literal, proving single-source. The sentinel literal is built by concatenation inside the test, never written contiguous.
- AC4: new test file green, plus `batch-admission.test.ts` and `content-weaver-contract.test.ts` still pass; section-7 command passes.

## 3. Read-first list

- `.claude/skills/write-satellite-batch/SKILL.md` line 62 (Page-unit bullet, the edit anchor).
- `.claude/skills/write-satellite-content/subroutines/phases/per-site.md` step 3 (parent rule to reference, not copy).
- `.claude/skills/write-satellite-content/test/batch-admission.test.ts` (pattern to copy: handoff fixture shape, `spawnSync bun inject-context`, cleanup).
- `.claude/skills/_shared/scripts/inject-context.ts` `--render` path (usage: `bun <script> --render <slot> <handoff-path>`).
- `ponytail.md` in this skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

This unit owns exactly these paths; no prerequisite chunk; no shared test resource with the sibling unit (it touches only audit files).

1. `.claude/skills/write-satellite-batch/SKILL.md`: insert the AC1 rule into the Page-unit bullet (line 62), right after the compose clause ("...or resolve every string in `repair.items` for repair"). Required key phrases: `client_link.position` is `body`; exactly one sentinel literal; injected subroutine's host spot; refusal in the evidence draft when the kind never hosts; reference to the `write-satellite-content` per-site rule. Keep it to two sentences.
2. `.claude/skills/write-satellite-content/test/batch-sentinel-instruction.test.ts`: new `bun:test` file. Handoff fixture: copy `BATCH_HANDOFF`/`BATCH_ITEMS` from `batch-admission.test.ts` (skill `write-satellite-batch`, items service create + about review_only with `spec_path`/`evidence_path`/`path` keys; no files need to exist on disk since the batch `reads` gate checks key presence only). Write it under `.temp/batch-sentinel/`, pass the repo-relative `/`-prefixed path, render with `spawnSync("bun", [INJECT, "--render", "meta-batch-slot-1", file])`, assert exit 0 plus AC2/AC3, remove the temp dir in `afterAll`.

## 5. Do-not, reasons and exceptions

- Do not copy the rule into any `meta-batch-slot-N/SKILL.md` (D1: slots render the worker, one source only). No exception.
- Do not add prose to the JSON batch handoff or `prepare-briefs.ts` (briefs already carry `client_link.position`). No exception.
- Do not touch weaver, finalize, assembly, or any audit file (sibling unit owns audit; D8). Exception: a revised brief from B.
- Do not write the sentinel literal contiguous in the test (self-match guard, D5). Exception: none; concatenate.
- Return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from B authorizing that change.
- Restated: one source in the worker SKILL, slots stay clean, handoff stays JSON, test builds the literal by concatenation. Only a revised brief from B authorizes a change.

## 6. Ordered steps

1. Install deps in the worktree: `bun install --frozen-lockfile`.
2. Write the test file first (AC2, AC3), run it red: `bun test ./.claude/skills/write-satellite-content/test/batch-sentinel-instruction.test.ts`.
3. Edit the SKILL.md bullet (AC1), rerun green.
4. Run `bun test ./.claude/skills/write-satellite-content/test/batch-admission.test.ts` and `bun .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts`.
5. Run the section-7 command. Commit only this unit's files. Paste all results in the report.

Advisory size: 2 files, under 10 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run from the worktree:

```bash
AKROGON_BASE=dfaefb46b201595bb2f136ed9a938b83f65d3175
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Plus the targeted `bun test` invocations from steps 2-4 for red/green evidence. B runs the full suite separately.

## 8. Done-when, evidence and report

Done when AC1-AC4 hold with pasted red then green output and the section-7 result, and the commit holds only this unit's two files. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
