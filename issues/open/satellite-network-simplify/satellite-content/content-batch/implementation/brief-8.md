# Brief 8: batch skill, parent routes, admission tests

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/content-batch`. Run all commands from the worktree root.

## 1. Goal

Ship the `write-satellite-batch` worker skill, the route-aware parent skill manifest with prep, finalize, and verify phase subroutines, and the admission tests (plan D1, D8; AC1, AC8).

## 2. Numbered acceptance criteria

- AC8.1 `.claude/skills/write-satellite-batch/SKILL.md` exists with `batch.parent: write-satellite-content`, one unit per page kind mapped to the existing `targeted/page-kind-*` subroutines plus `dilutor_choice`, the `paragraphs`/`links`/`review` repairs, per-mode reads (`create: [spec_path]`, `review: [spec_path, path]`, `repair: [path, spec_path]`), and pins `claude-opus-5-5`/`medium` (revised 2026-09-27: framework-mandated batch-worker pin; `low` fails contracts:verify and dispatch. Mismatch recorded for review). Its work loop runs assembly via Bash and fixes flagged paragraphs in-session.
- AC8.2 Parent SKILL.md declares required `mode`, the design's `variants` (base network keys; per-site five keys under `per-site`/`dry-run-feasibility`; `network_id` plus `network_root`, and `gate_handoff_path` for verify, under the network modes), drops `llm_provider`, and adds `prep`, `finalize`, `verify` routes with an accurate subroutine catalog.
- AC8.3 New `phases/prep.md`, `phases/finalize.md`, `phases/verify.md` declare exactly their route's input keys and procedure (run the matching script with its fixed CLI).
- AC8.4 Admission tests run each new route's handoff plus a legacy handoff through `inject-context` and the handoff enforcement hook: network routes admitted without the five per-site keys, legacy `mode: per-site` admitted, legacy missing `persona_path` refused. The brief and evidence schemas exist under `data/`.
- AC8.5 `bun run skills:scan` passes with the new skill and routes.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Leaf `plan.md` D1 and D8, leaf `design.md` "Route-aware admission" and "Batch manifest"
- `.claude/skills/write-batch/SKILL.md` and `.claude/skills/design-compose-batch/SKILL.md` (batch skill shape to copy)
- `.claude/skills/write-satellite-content/SKILL.md`, `.claude/skills/_shared/scripts/inject-context.ts`, `.claude/hooks/infrastructure/handoff-resolver.ts`
- Pattern to copy: `dev-cf-pages-deploy/SKILL.md` variants block for the `when` form.

## 4. Change list and needed interfaces

- `.claude/skills/write-satellite-batch/SKILL.md` (new).
- `.claude/skills/write-satellite-content/SKILL.md` (routes, mode, variants, catalog; drop `llm_provider`).
- `subroutines/phases/prep.md`, `phases/finalize.md`, `phases/verify.md` (new, with exact per-route `inputs:` manifests).
- `test/batch-admission.test.ts` (new, `bun:test`): AC8.4 via real `inject-context` runs and the enforcement hook's manifest resolution; follow existing hook-test patterns for invoking the hook.
- Batch-lane repair field mapping for reference: repair units carry `repair: { kind, items }` with `spec_path` passed through.

## 5. Do-not, reasons and exceptions

- Do not write repair or choice subroutines; unit 9 owns them (reference their planned paths only). Exception: none.
- Do not rewrite other subroutines or kit docs; unit 9 owns them. Exception: none.
- Do not change enforcement-hook code; the test proves the manifests admit correctly. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Reasons restated: unit boundaries and hook stability stay intact unless B revises this brief.

## 6. Ordered steps

1. Write the batch SKILL.md (AC8.1) and parent SKILL.md plus phase subroutines (AC8.2, AC8.3).
2. Write `test/batch-admission.test.ts` (AC8.4); run red, adjust manifests green.
3. Run `skills:scan` (AC8.5) plus existing skill tests and the section 7 command.

Advisory size: about 6 files and under 22 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
export AKROGON_BASE=a96cd9eaf48495ec5b1bf7285256752d650adfed
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC8.1-AC8.5 hold with pasted test output, and the report lists the exact `batch.reads` keys and variant blocks for unit 9.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
