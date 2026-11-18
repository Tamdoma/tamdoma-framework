# Implementation report: authoring-quotas

Serial-solo run (plan D8: every wave holds one unit). Base `7aa04d702b`, head `3e2114fe9`. Refresh: rebase before first unit moved branch from `bd7136c98` to `7aa04d702b` cleanly.

## Changed files (21 commits' content, 3 commits)

- `f743eccba` test: scan file `.claude/hooks/tests/authoring-quotas.test.ts` (committed red at plan).
- `17d687e45` fix: quota removals + named-source line across 19 files + test pattern corrections.
- `707bedac9`→amended `ae1bfa960` fix: two quickref lines restored after revert.
- `3e2114fe9` chore: schema producer version bump (gate).

Files: `meta-create-skill/{SKILL.md,subroutines/phases/whole-skill-default.md,subroutines/semantic/description-generation.md,libraries/skill-quickref.md,libraries/semantic-description-guide.md,kit/skill-template.md,kit/partitioned-skill-template.md}`, `_template/SKILL.md`, `meta-update-skill-subroutines/{SKILL.md,subroutines/spec/validate-schema.md,libraries/subroutine-spec-schema.md,kit/subroutine-spec-template.yaml,kit/quickref.md}`, `test-audit-deliverable/libraries/rules/meta.md`, `schemas/{skill,agent}.schema.yaml`, `agents/_template/agent.md`, `docs/{creating-components,llm-context}.md`, `guides/creating-agents.md`, plus the test file.

## What changed

- Every `7+`/minimum-count checklist quota removed (validation-checks input + structural checks replace it). `INSUFFICIENT_VERIFICATION` halt deleted from `SKILL.md:423` and `validate-schema.md:171`; `verification` stays a required non-empty array (`MISSING_REQUIRED_FIELD` covers it).
- Every 40-80 (and band) description word bound removed; guidance is now 2-4 sentences / qualitative. Schema `min_length: 200`/`max_length: 600` untouched; `version:` bumped `3.0.2→3.0.3`, `2.0.3→2.0.4` (producer gate).
- Named-source line added where checks are authored (criterion 2): `whole-skill-default.md` step 7, `subroutine-spec-schema.md` `### verification` Sourcing note, `subroutine-spec-template.yaml` verification comment — "a script check names the source that gives it one right answer (operator words for that outcome, an outside standard or provider limit, or a schema/literal contract); without a source the call is the model's and the author records the decision and its reason."
- `docs/llm-context.md` edited beyond the design's owned list (plan D4): it held a `(40–80 words)` bound on the SKILL.md frontmatter contract; criterion 1 could not be green otherwise.

## Proofs

- Criterion 1 — `akrogon run-check --name authoring-quotas-scan -- bun test --isolate ./.claude/hooks/tests/authoring-quotas.test.ts`: red at plan (20/20 file scans fail, `check-...-1794936129576-1540194.log`), first green `check-...-1794936233799-1589124.log` (21 pass), deliberate break caught (`check-...-1794936239116-1591190.log`, quickref fails on injected `7+ items`/`40-80 words`), final green on head `check-...-1794936285986-1622995.log` (21 pass). Criterion's reading seat additionally reads the files per the brief.
- Criterion 2 — reading seat reads `whole-skill-default.md` step 7, `subroutine-spec-schema.md` verification section, `subroutine-spec-template.yaml`. No wording test per scope-and-remedy 1a (locked).
- `akrogon verify` on `3e2114fe9`: `verify cheap: 0` (`check-cheap-1794936373791-1660659.log`), `verify leaf 3e2114fe9: green`. One earlier red verify on `ae1bfa960`: `test:schema-version-bumps` `SchemaVersionBumpRequired` — leaf cause (schema content change without version bump), fixed by `3e2114fe9`, no known-red needed.

## Test-file correction (plan.synthesis proof-command/test rule)

First live run surfaced two pattern defects; fixed in `17d687e45` with `Test-Change:` trailer: (a) `\d+-\d+ words` false-matched "within 5-7 words" token-proximity text — ranges ≥10 required; (b) `at least N items` false-matched `procedure_steps` "at least 3 items" (a step-count contract, not a check quota) — bare `items` kept only in `N+` form; `(c)` `At least 3 binary` needed `at\s+least`. Guard evidence: the same patterns failed on live quota text before product edits and on the deliberate break after; scanned file set unchanged.

## Incidents

- `git checkout` used to revert the deliberate break also reverted two legit `quickref.md` edits in the same file; both restored in `ae1bfa960`.
- First `akrogon verify` red: schema producer gate; root cause fixed by version bump, rerun green.

## check.fix — review-B F2 (2026-11-17)

Handed to A: remove prose/word-range/check-count assertions, keep the schema-bound pin, correct criterion 1's proof mapping to reviewer reading, record the model-choice reading.

Done:
- `plan.md` — criterion 1 proof row rewritten to reviewer reading (the brief's own proof); the old scan command descoped to the `min_length: 200` pin. Model-choice reading recorded under `## Implementation notes` (dated entry): whether a passage imposes an unsourced quota is the reviewing seat's judgment; the FORBIDDEN regex suite was a proxy for it, evidenced by its false red on token-proximity text and false green while review-B F1's three quotas survived. Old command `bun test --isolate ./.claude/hooks/tests/authoring-quotas.test.ts` → same command, narrower content (bound pin only); equivalence guard: the pinned assertion still runs and a deleted `min_length: 200` still fails (removal would blank `toContain`).
- `af3698df1` — test file reduced to the bound pin; `Test-Change:` trailer cites review-B.md F2 + criterion 1. Green run: `check authoring-quotas-bound-pin: 0 .../check-authoring-quotas-bound-pin-1794936752393-1943092.log` (1 pass).
- Criterion 1's live proof is the reviewing seat's reading of the owned files — B's own repair evidence (`repair-b-authoring-text` log) already traced the quota-free surface on the F1-repaired head.
- `akrogon verify` on `af3698df1`: `verify leaf af3698df1: green`.

## Limitations / unverified

- None blocking. `docs/troubleshooting.md` "For 5+ items, parallel execution is mandatory" is a workflow rule outside the criterion's authoring surface; kept. `creating-components.md` "Term Frequency Boost 3+ times"/"5-10 steps"/"80-150 lines", `subroutine-spec-schema.md` `procedure_steps` "at least 3", `meta-create-blueprint` `20+ characters` — kept per plan D5 (sourced char bounds or non-check counts). No `merge_checks` run (merge turn only). No paid calls; no grants consumed.
