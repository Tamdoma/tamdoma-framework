# Brief U3: verify.md bounded-cycle documentation

## 1. Goal

Plan decision D13 + note N1: `subroutines/phases/verify.md` documents the bounded copy-judgment cycle as the mechanism actually implements it — recheck verdicts with `reference`, the decisions file, residual/bound halts, disposition emission — in the style and detail level of sibling operational subroutines (see `/.claude/skills/dev-deploy-astro/subroutines/phases/deploy-verify.md` for register, or the same file's existing sections).

## 2. Acceptance criteria

AC1 The Cross-site copy section of `verify.md` names: the state file `00-network/copy-judgment-state.json` (fresh per entry, invalid → `discard state`), the recheck contract (`findings[].reference` integer index, `pages` subset = kept, omission/zero-changed = `COPY_VERDICT_INVALID`), the round bound (third routed wave → `VERIFY_COPY_BOUND`), residuals (`VERIFY_COPY_RESIDUAL`, routes to no affected page), the decisions file (`{decisions:[{reference,choice,reason}]}`, choices `accept|repair_again|stop|discard_state` with each rule), accepted-residual `operator_dispositions`, and the `VERIFY_PHASE_ENTRY` gate.
AC2 Every existing verbatim-checked line still present: the writer-rule bullets asserted by `cross-site-copy-rule.test.ts` and `reader-focused-copy.test.ts`, `HALT Protocol` mention, `cross_site_copy_review`, `cross-site-copy-rule.md`, `direction` requirement text; `VERIFY_COPY_REPAIR_LIMIT` still absent.
AC3 Both doc-guard tests pass.

## 3. Read-first

- `.claude/skills/write-satellite-content/subroutines/phases/verify.md` — the file you edit; the Cross-site copy section (3. Judge / 4. Rerun) is the edit zone.
- `.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts` and `test/reader-focused-copy.test.ts` — the verbatim lines those tests assert; do not break them.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/skills/write-satellite-content/subroutines/phases/verify.md` only. No prerequisites; no shared test resource.

Rewrite/extend the Judge + Rerun steps (and add a short "Decisions" step if it reads better) to describe the implemented contract:

- The command gains an optional third argument: a decisions JSON path: `{ "decisions": [{ "reference", "choice", "reason" }] }`.
- Recheck verdicts carry `reference` (integer index into the stored verdict's findings); `pages` is the kept subset — a kept finding routes only its named members, still requires `direction` on members it routes; omitting a changed finding or naming a changed page as new rejects `COPY_VERDICT_INVALID` and is never routed.
- Cycle state lives in `00-network/copy-judgment-state.json`, keyed to the phase entry; an unparseable or invalid state file halts `VERIFY_COPY_STATE_INVALID` naming `discard state` as the recovery decision; `discard_state` renames the file to `.invalid` and restarts the cycle.
- Third routed wave or any residual (finding routing to no affected page, unanswered residual, voided acceptance) halts `VERIFY_COPY_BOUND`/`VERIFY_COPY_RESIDUAL` with the residual refs and their pages/passages; repair rounds bound at 2.
- Decision semantics: `accept` (reason required; voided if a bound page's judged content changed since recorded — judged entry = serialized entry minus `body_sha256`; accepted residuals emit `operator_dispositions` so `repairs: []` closes the gate); `repair_again` (only once per residual, only if it still routes to an affected page); `stop` halts; `discard_state` for invalid state only. Exact-repeat decisions are no-ops; conflicting re-decisions halt `VERIFY_COPY_DECISION_INVALID`.
- Phase-entry gate: the run halts `VERIFY_PHASE_ENTRY` when the workspace state lacks a `content-verify` entry matching this network.
- Keep the existing verdict JSON doc (add `reference` to the findings schema line) and the staleness/direction sentences.
- Keep it prose-and-schema like the rest of the file — no code blocks of implementation, no invented flag names.

## 5. Do-not, reasons and exceptions

- Do not touch scripts or tests — the doc asserts only what the implementation does; a doc-guard test failure you cannot resolve by rewording returns a mismatch.
- Do not delete verbatim-checked lines (bullets, `HALT Protocol`, `cross_site_copy_review`, `cross-site-copy-rule.md`, direction text) — tests grep them literally.
- Do not document the removed "unbounded re-judge" loop or the HALT Protocol round bound as the copy mechanism — the bounded cycle replaces it for copy findings; floor findings keep their existing wording.
- Reasons restated: doc must mirror the live mechanism; verbatim lines are a checked contract.

## 6. Ordered steps

1. Read verify.md fully and the two doc-guard tests' asserted lines. ~3 turns.
2. Rewrite the Cross-site copy Judge/Rerun steps for the cycle contract. ~4 turns.
3. Run the targeted tests. ~3 turns.
Advisory: 1 file, ~10 turns.

## 7. Commands

- `akrogon run-check --name u3-crossrule -- bun test ./.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts`
- `akrogon run-check --name u3-reader -- bun test ./.claude/skills/write-satellite-content/test/reader-focused-copy.test.ts`

## 8. Done-when, evidence and report

Both commands pass; commit contains only `verify.md`; cite `check <label>: <exit> <path>` lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
