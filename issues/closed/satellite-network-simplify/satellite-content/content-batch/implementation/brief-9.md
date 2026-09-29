# Brief 9: repair subroutines, rewrites, kit

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/content-batch`. Run all commands from the worktree root.

## 1. Goal

Write the repair and choice subroutines, rewrite the model-calling subroutines as worker instructions, move the legacy route onto the zero-API loop, and refresh kit docs (plan D1, D4, D6, D8; doc slices of AC1, AC3, AC4, AC6, AC8).

## 2. Numbered acceptance criteria

- AC9.1 New `targeted/repair-paragraphs.md`, `targeted/repair-links.md`, `targeted/repair-review.md`: each resolves every item in `repair.items` whatever its kind and ends by re-judging every anchor of the final body with a new `anchor_judgments_body_sha256`. Repair subroutines document refusal recording: when a finding is genuinely unfixable, the session records a refusal entry (reason, planned anchor and target, excerpt) in the evidence draft and reruns assembly; NO anchor verdicts only when the anchor is truly incompatible. New `units/dilutor-choice.md`: reads source bodies from the brief, writes the choice file copying `judged_sources`, choosing one candidate URL or `null`, editing no page.
- AC9.2 `validation/anchor-text-probe.md` rewritten as a session judgment instruction (no model call); `validation/banned-word-paragraph-scan.md` rewritten as script detection with the session rewriting flagged paragraphs (no reroll model call).
- AC9.3 `phases/per-site.md` runs the zero-API loop: prep once per network, session bodies, assembly per page with in-session fixes, finalize once. `validation/preflight.md`, `validation/post-weave.md`, `finalize/link-plan-injection.md`, `finalize/dilutor-injection.md`, `prep/banned-word-system-prompt.md`, `phases/dry-run-feasibility.md` drop `llm_provider` and match the new loop where they describe it.
- AC9.4 `kit/quickref.md` documents the batch lane, the zero-API loop, and the new modes; replay and live-Anthropic wall-clock guidance is gone.
- AC9.5 The parent SKILL.md subroutine catalog lists every added, rewritten, and removed subroutine id exactly once, and `bun run skills:scan` plus `sections:scan` pass.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Leaf `plan.md` D1, D4, D6, D8 and `design.md` "One path for every writer", "Anchor judgments", "One repair entry per page", "Update cycle units" (worker rules)
- Unit 8 report (exact `batch.reads` keys, variant blocks, catalog rows added)
- Current `phases/per-site.md`, `validation/anchor-text-probe.md`, `validation/banned-word-paragraph-scan.md`, `kit/quickref.md`
- Pattern to copy: the concrete repair-subroutine shape in `write-batch` (`targeted/missing-sections`, `targeted/violations`).

## 4. Change list and needed interfaces

- New: `targeted/repair-paragraphs.md`, `targeted/repair-links.md`, `targeted/repair-review.md`, `units/dilutor-choice.md`.
- Rewrite: `validation/anchor-text-probe.md`, `validation/banned-word-paragraph-scan.md`, `phases/per-site.md`.
- Update: `validation/preflight.md`, `validation/post-weave.md`, `finalize/link-plan-injection.md`, `finalize/dilutor-injection.md`, `prep/banned-word-system-prompt.md`, `phases/dry-run-feasibility.md`, `kit/quickref.md`, parent `SKILL.md` catalog rows.
- Repair item string forms (from unit 7): `<code>: <detail>`, swaps as `dilutor_swap_pending: <replace_url> -> <dilutor_url>`; evidence draft fields per `data/page-evidence.schema.json`; choice file shape per `ChoiceFile` in `update-units.ts`. Confirm exact shapes in the worktree on arrival; on conflict return a mismatch.

## 5. Do-not, reasons and exceptions

- Do not change routes, modes, variants, or `batch.reads` keys; unit 8 owns them and tests pin them. Exception: none.
- Do not touch scripts or schemas; units 1-7 own them. Exception: none.
- Do not delete files; unit 10 owns deletion. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Reasons restated: admission surface, code ownership, and deletion ownership stay intact unless B revises this brief.

## 6. Ordered steps

1. Write the four new subroutines (AC9.1).
2. Rewrite the two validation instructions plus per-site (AC9.2, AC9.3).
3. Update remaining subroutines, kit, and catalog rows (AC9.3-AC9.5); update the catalog count assertion in `test/content-weaver-contract.test.ts` to the new true count; run the skill test dir plus both scans green plus the section 7 command.

Advisory size: about 14 small doc files and under 30 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
export AKROGON_BASE=a96cd9eaf48495ec5b1bf7285256752d650adfed
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC9.1-AC9.5 hold with pasted scan output and the report lists every touched doc with one line on what changed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
