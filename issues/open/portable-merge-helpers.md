# Seeded Issue

## User Intent Snapshot

Make the issue-lifecycle skills usable in any codebase. The de-framing pass bridged `merge-issue`'s three deterministic helpers (existence-checked, skip to LLM-native when absent). The durable want is to make the genuinely generic ones travel with the lifecycle itself — shipped in the stamped `issues/.scripts/` payload, genericized off `issues/config.yaml`, so every initialized repo gets the deterministic merge gates without depending on a framework checkout.

## Observed Symptom

`merge-issue`'s reference-index drift audit, docs-review classifier, and merged-root SWEEP classifier exist only in this repo at `.claude/workflow/scripts/`. In any other initialized repo the deterministic gates are unavailable and `merge-issue` falls back to LLM-native best-effort. `classify-merge-for-docs-review.ts` additionally hardcodes a `.claude/*` path list and a repo-specific message-trigger regex.

## Expected Behavior

An initialized repo should receive generic, parameterized deterministic merge-time checks through the stamped `issues/.scripts/` payload, wired via `issues/config.yaml` grounding — identical to how `lifecycle.ts` and `merge-branch.ts` already travel. The codebase-specific inputs (which paths count as indexed, which changes are doc-worthy) should live in config data, not in per-repo generated logic.

## Violated Intent

The lifecycle skills are meant to be self-contained and portable; the `init-issues` stamped-payload mechanism exists precisely so a consumer repo does not depend on a framework checkout. Keeping the deterministic merge gates in `.claude/workflow/scripts/` breaks that portability contract for `merge-issue`.

## Why This Is Systemic

This is a defect in the lifecycle's portability contract and the init-payload boundary, not a one-off bug. It affects every repo that initializes the lifecycle and wants deterministic merge gates rather than LLM-native best-effort.

## Broken Systemic Contract

"`issues/.scripts/` is the portable, init-stamped surface that carries lifecycle behavior to any repo." Merge-time deterministic checks currently bypass that surface and depend on framework-internal `.claude/workflow/scripts/` paths.

## Scope Of The Problem

The three merge helpers (`audit-reference-index-drift`, `classify-merged-issue-roots`, `classify-merge-for-docs-review`), their relationship to the stamped payload, the `init-issues` stamp list and self-test, and the refresh tooling (`issues:refresh-init-payload`). Out of scope: the rest of the de-framing pass, which is complete.

## Recommended Direction

- Promote `classify-merged-issue-roots` (pure lifecycle mechanics — branch ancestry, worktree state, issue-folder residue; zero codebase coupling) into the stamped `issues/.scripts/` payload verbatim. Strongest candidate.
- Genericize `audit-reference-index-drift` off config (reference-index location and indexed-path globs sourced from `grounding`), then stamp it into the payload, gated on `grounding.index` being present.
- Leave `classify-merge-for-docs-review` (fuzzy heuristic, hardcoded `.claude/*` path list and message regex) LLM-native by default. Optionally ship a generic version later. Do not generate bespoke check code per repo — ship one generic parameterized script plus config data.
- Relocate or duplicate the regression suite (`test-merge-docs-scripts.ts`) and update `check-merge-recipe-coverage` plus the reference-index rows to point at the new payload location.
- Extend the `init-issues` stamp list and self-test, and the refresh tooling, to cover the promoted scripts with byte-identity assertions.
- Update `merge-issue` prose to reference `issues/.scripts/<helper>.ts` instead of `.claude/workflow/scripts/` once promoted.

## Acceptance Criteria

- A freshly `init-issues`'d repo with `grounding.index` configured runs the reference-index drift audit and the merged-root SWEEP classifier from `issues/.scripts/` with no `.claude/workflow/scripts/` dependency.
- `merge-issue` prose references the stamped payload paths for the promoted helpers.
- `hooks:verify` is green; the relocated test suite passes; the refresh tooling asserts byte identity for the promoted scripts.
- A repo without `grounding.index` still works: the audit is skipped or runs LLM-native.

## Constraints And Exclusions

- Do not have `init-issues` generate check code per repo; ship one generic, parameterized script plus config data.
- Do not couple the stamped payload to a `.claude/*` layout.
- `classify-merge-for-docs-review` genericization is optional and out of scope unless it is trivially generic.
- Preserve the current bridge behavior (skip to LLM-native when a helper is absent) as the fallback.

## Sanitized Evidence Summary

- After de-framing, `merge-issue` existence-checks helpers shipped at `.claude/workflow/scripts/` and falls back to LLM-native when absent.
- `classify-merge-for-docs-review.ts` hardcodes a `DOC_REVIEW_PATHS` list of `.claude/*` roots plus a message-trigger regex.
- The init stamped payload already carries six lifecycle scripts via `issues:refresh-init-payload` with byte-identity assertions, so the promotion path is established.

## Grounding Anchors

- `~/.claude/skills/merge-issue/SKILL.md` (and `~/.codex/skills/merge-issue/SKILL.md`) — bridged helper references.
- `.claude/workflow/scripts/audit-reference-index-drift.ts`
- `.claude/workflow/scripts/classify-merged-issue-roots.ts`
- `.claude/workflow/scripts/classify-merge-for-docs-review.ts`
- `.claude/hooks/tests/test-merge-docs-scripts.ts`
- `.claude/workflow/scripts/check-merge-recipe-coverage.ts`
- `~/.claude/skills/init-issues/SKILL.md` — stamped-payload mechanism and maintainer refresh note.
- `.claude/docs/reference-index.md` — rows describing the three helpers.

## Doc/Code Tensions

None observed.
