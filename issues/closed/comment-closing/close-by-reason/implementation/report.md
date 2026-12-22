# Implementation report: close-by-reason

Base: `87d04f350bfab39bd1adf4d7cdf765ad3533e54d` (AKROGON_BASE, origin/main tip at refresh).
Head at pass start: `8e691d9f3b` (planning test commit). Final head: `449a70c918`.
Refresh: fetched origin before the first step and again after the last commit; the branch
already sat on current `origin/main`, so no rebase moved it (prior base = new base =
`87d04f350b`; prior head = new head at each refresh check).

## Changed files and reasons

- `integrations/lens/commands/resolve.ts` — `--operator-reason` form (charting tried form):
  snapshot id check and one PATCH shared with edit proof; blank reason and reason-plus-manifest refused.
- `.claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts` — `verifyReentryRouting`
  requires an earlier applied round with the same fingerprint for `already_applied` (tried form).
- `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json` — `operator_closures`
  input, items with non-empty `id` and `reason`.
- `.claude/skills/dev-lens-connector/subroutines/connectors/resolve.md` — optional manifest;
  one confirmed list with both kinds, duplicate/both-ways refusal, no auto-move from failed proof
  to reason, reconfirmation on change, per-id reason saved in `resolve.json`;
  `MISSING_APPLIED_ANNOTATIONS` kept for neither-manifest-nor-closures.
- `.claude/skills/dev-lens-connector/SKILL.md` — resolve row, halt row, and invariant updated to both kinds.
- `integrations/lens/README.md` — resolve usage line (both forms), Write Guard paragraph,
  built-site resolve sentence.
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md` — Step 4:
  `already_applied` only when an earlier round applied the comment as it stands; every other known
  id goes to `needs_operator`.
- Four blueprints (`local-business-website`, `national-brand-website`, `ecommerce-website`,
  `advertising-landing-page`) — checkpoint closes the round's handled comments before either exit;
  republish sentence changed. Phase 6r hard gates in `local-business-website.md` now allow closure
  by confirmed operator reason.
- `.claude/test-growth/close-by-reason.md` — census reason for the planning step's +53 lines
  (first `akrogon verify` went red on `check:test-census` only; see below).

## Proofs (all stub fetch, no live Lens call; sizes in seconds)

- Criterion 1 — `akrogon run-check --name criterion1 -- bun test ./integrations/tests/lens-closure-proof.test.ts -t "Lens resolve closure boundary operator reason closes one canonical resolve through the runner and refuses the unknown-id, blank, and both-ways forms"` on `aa61175cd4`: pass, 1 pass / 0 fail. Log: `implementation/check-criterion1-1797434594402-1005296.log`. (The plan's command lacked the `./` prefix; run-check refuses a bare relative test path, so the path is written `./integrations/...`.)
- Criterion 2 — `akrogon run-check --name criterion2-suite -- bun test ./integrations/tests/lens-closure-proof.test.ts` on `aa61175cd4`: pass, 69 pass / 0 fail. Log: `implementation/check-criterion2-suite-1797434598829-1005811.log`.
- Criterion 3 (schema recorded run) — `akrogon run-check --name criterion3-schema -- bun .../close-by-reason/plan-schema-probe.ts` on `aa61175cd4`: `SCHEMA-PROBE OK` (operator-closures-only-no-manifest valid; missing reason, empty id, empty reason, unknown key invalid). Log: `implementation/check-criterion3-schema-1797434596498-1005532.log`. The confirmation-list rules are reviewing-seat reading (plan D3).
- Criterion 4 — reviewing-seat reading of the four checkpoint paragraphs plus the Phase 6r hard-gates line (plan D5).
- Criterion 5 — `akrogon run-check --name criterion5-refine -- bun .../close-by-reason/plan-refine-probe.ts` on `aa61175cd4`: `REFINE-PROBE OK` (control PASS; case-operator-before and case-applied-changed-again FAIL on re-entry routing). Log: `implementation/check-criterion5-refine-1797434596651-1005620.log`. Step 4 instructions read beside the run.
- Final-head reruns (proof inputs unchanged by the docs commits, rerun anyway): `final-suite` 69 pass / 0 fail (`implementation/check-final-suite-1797434628425-1007363.log`), `final-schema` SCHEMA-PROBE OK, `final-refine` REFINE-PROBE OK, all on `5c34532769`.
- `akrogon verify` on `5c34532769`: red on `cheap` only — `check:test-census` (+53 test lines since base, no reason file). Cause is in the leaf diff (planning test commit). Fixed by `.claude/test-growth/close-by-reason.md`; census rerun green (`implementation/check-census-1797434658097-1009218.log`).
- `akrogon verify` on `449a70c918`: green (`verify cheap: 0`, `verify leaf ...: green`). Setup and cheap logs under `implementation/check-setup-1797434661682-1009450.log` and `implementation/check-cheap-1797434670429-1009450.log`.

Wall time: every command sized seconds; verify completed inside one minute per run.

## Limitations

- Criterion 3's confirmation-list rules and criterion 4 are prose surfaces read by the reviewing seat, not executed proofs (plan D3, D5).
- No live Lens call was made; the reason path is proven against stub fetch through the real integration runner.
