# Brief 3: write-satellite-content legacy routes and tests

## 1. Goal

Delete the per-site and dry-run-feasibility routes of
`write-satellite-content` with their exclusive subroutines, leaving the
v2 batch lane intact. Plan decisions D6, D7; checklist C1.5, C1.17-C1.19,
C6.10.

## 2. Numbered acceptance criteria

1. Deleted: `subroutines/phases/per-site.md`,
   `phases/dry-run-feasibility.md`, `validation/preflight.md`,
   `validation/post-weave.md`, `validation/anchor-text-probe.md`,
   `validation/banned-word-paragraph-scan.md`,
   `finalize/link-plan-injection.md`, `finalize/dilutor-injection.md`,
   `prep/persona-prompt-fragment.md`,
   `prep/banned-word-system-prompt.md`.
2. `SKILL.md`: description trimmed to the batch lane; mode enum (`:22`)
   is `[prep, finalize, verify]`; the `[per-site, dry-run-feasibility]`
   variants block gone; routes are `default: []` plus
   `prep`/`finalize`/`verify`; the 10 catalog rows gone; the
   mode-dispatch paragraph keeps only prep/finalize/verify; Startup no
   longer references `output_dir`; the `CROSS_LINKS_NOT_SUPPORTED_V1`
   contract line reworded off preflight; the `dry-run-report.json`
   Outputs line gone.
3. `subroutines/phases/{prep,finalize,verify}.md`: mode enums trimmed
   to `[prep, finalize, verify]` (routed manifests replace the skill
   manifest, so all three must change).
4. `kit/quickref.md:7`: legacy per-site line removed.
5. `test/batch-admission.test.ts`: the admit cases (~257-261) flipped
   to assert `enforce()` refuses per-site/dry-run-feasibility handoffs;
   the file may name removed modes as refusal inputs.
6. `test/banned-word-fragment.test.ts`: the preflight-doc pin test
   removed (doc deleted).
7. Remaining skill tests audited for per-site/dry-run cases
   (`content-weaver-contract`, `finalize-network`, `prepare-briefs`,
   `verify-network`, `review-page-contracts`, `phase-close`,
   `content-batch-*`, `update-units`, `writer-handoff-no-layout-key`,
   `assemble-page`, `banned-word-fragment`, `content-batch-schemas`):
   only those cases removed, v2 cases untouched.
8. Changed-tests command green.

## 3. Read-first list

- `plan.md` in the leaf folder (binding contract)
- `.claude/skills/write-satellite-content/SKILL.md`
  (:1-90, :110-175)
- `.claude/skills/write-satellite-content/subroutines/phases/prep.md`
  (mode-enum shape; finalize/verify mirror it)
- `.claude/skills/write-satellite-batch/SKILL.md` (proves batch uses
  only unit/repair subroutines plus `assemble-page.ts` and
  `content-weaver-contract.ts`)
- `.claude/skills/test-audit-journey-strategy/SKILL.md:125`
  (`default: []` precedent)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the `default: []` route declaration and the
  prep/finalize/verify route entries already in this SKILL.md.

## 4. Change list and needed interfaces

- `git rm` the 10 subroutine files; edit SKILL.md, the 3 phase docs,
  quickref, and the tests in criteria 5-7.
- Handoff-shape rule: after the trim, mode `per-site` or
  `dry-run-feasibility` must fail handoff-schema enum validation
  (this failure is the content-generation refusal).
- Chunks that must land first: none. Owned paths: everything under
  `.claude/skills/write-satellite-content/` touched above. Shared test
  resource: the changed-tests command only. Consumed output: none.

## 5. Do-not, reasons and exceptions

- Do not touch `scripts/` (all shared with prep/finalize/verify or
  batch workers, including `halt-handler.ts` and
  `refusals-explained-renderer.ts`).
- Do not touch `targeted/*`, `units/*`, `data/*`, or
  `write-satellite-batch/SKILL.md`.
- Do not touch other briefs' files.
- Mismatch rule: on a plan/code conflict, return a mismatch with the
  conflict, actual code, and smallest brief correction. Exception: a
  revised brief from B.
- Reasons restated: scripts and batch-carried subroutines are v2
  load-bearing; cross-unit edits cause pick conflicts; scope changes
  need B. Exception: revised brief.

## 6. Ordered steps

1. `bun install` (criterion 8 setup).
2. Delete the 10 subroutines (criterion 1).
3. Rewrite SKILL.md sections (criterion 2).
4. Trim the 3 phase-doc mode enums (criterion 3) and quickref
   (criterion 4).
5. Flip `batch-admission.test.ts` to refusal (criterion 5); show
   `enforce()` refuses a per-site handoff (red before the enum trim
   if run early, green after).
6. Drop the preflight-doc pin test (criterion 6); audit the remaining
   tests (criterion 7).
7. Section 7 command (criterion 8).

Advisory: about 16 files, under 48 turns.

## 7. Commands

From the worktree root:

```bash
export AKROGON_BASE=c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-8 hold with pasted results. Commit only this
chunk and return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
