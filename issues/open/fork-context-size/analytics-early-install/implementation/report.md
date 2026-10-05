# Implementation report: analytics-early-install

Base: `e3b3d39b425db79e46ac39ae9f2be6ec26b20e12` → Head: `8a46ba1b8` (6 commits on lane `analytics-early-install`: 3 implementation, B's F1 repair `f0b762edb`, check.fix repairs `832876fba` + `8a46ba1b8`).

Mode: `implement: subagents` — 2 workers in wave 1 (u1, u2), 1 in wave 2 (u3), all commits cherry-picked, worker worktrees removed.

## Changed files and reasons

Commit `4b49cc2c2` — dev-build-astro (brief-1, criteria 1, 2, 6):
- `.claude/skills/dev-build-astro/SKILL.md` — `page-assembly-prep` route gains `analytics/consent-lifecycle`, `analytics/gtm`, `analytics/ga4-direct`, `analytics/apply-config` after `phases/layouts`; `analytics` route lists all four; stale variants.when block removed; catalog rows updated.
- `subroutines/analytics/apply-config.md` — offer guard; ID resolution now reads `/.spec/shared/business/integrations/google-analytics.yaml` nested keys (`gtm.container_public_id` / `ga4.measurement_id`), halts `MISSING_ANALYTICS_ID` naming file+key; outputs.json ladder and AskUserQuestion removed; dispatch step deleted; verification stays last.
- `subroutines/analytics/consent-lifecycle.md`, `gtm.md`, `ga4-direct.md` — offer guard (+ `container.type` guard on providers); `analytics_config_path` required; `offer_slug` optional.
- `subroutines/phases/component-build.md` — optional `analytics_config_path`; `cta_click` → `data-track-cta`/`data-cta-location` markup rule.
- `kit/ownership-record.md` — analytics rows re-owned to `development-page-assembly-prep`.

Commit `3853ebc9b` — arch-create-analytics-config (brief-2, criteria 3, 4, 5):
- `subroutines/apply/declined-import.md` (new) — reads branch artifact + `analytics_config_path`, guards declined+gtm, rebuilds `gtm-desired-state.json` via `_shared/mapping/goal-to-gtm` + generate-desired-state Steps 2-5, runs `serialize-gtm-import.js`, appends api-log note, never writes `outputs.json`/fetch-docs/decision rerun.
- `SKILL.md` — `execute` route `[apply/execute-api-sequence, apply/declined-import]`; context target `goal-event-mapping.md`; catalog row.
- `scripts/verify-analytics-apply.js` — declined branch reads config via js-yaml; gtm requires import file and propagates `verify-gtm-import.js` exit; ga4-direct passes; missing config fails `GTM_IMPORT_CONFIG_MISSING`.
- `verification-gates.json` — redundant `gtm-container-import` gate removed (folded into `analytics-apply-output`).
- `scripts/fixtures/analytics-apply/` — `declined-gtm-import-pass`, `declined-gtm-missing-import-fail`; ga4-direct config added to `declined-pass`, `plan-only-pass`, `existing-incomplete-pass`.
- `test/declined-import.test.ts` + `test/fixtures/declined-import/` — regeneration mirror + real serializer/verifier: envelope v2, `GTM-TEST1234`/`G-TEST5678`, zero `__PENDING`, `MISSING_IMPORT_INPUT` refusal, enabled-Clarity coverage.
- `kit/contracts.md` — gate/producer wording updated.

Commit `ee310ca0c` — blueprints + tests + docs (brief-3, criterion 7 + coverage):
- Three website blueprints — `analytics_config_path` on `development-component-build`, `development-page-assembly-prep`, `analytics-apply-execute`; parent-account sentence rewritten to operator keys + `analytics_apply.decision: declined`.
- `inject-context.test.ts` — page-assembly-prep list pinned (8 entries); execute route pinned `[apply/execute-api-sequence, apply/declined-import]`.
- `analytics-config-contracts.test.ts` — `FORBIDDEN_EXECUTE_TARGETS`, `assertDeclinedImportStep`, blueprint input + wording assertions.
- `validate-handoff-schema.test.ts` — manifest rows matched to landed frontmatter.
- `docs/analytics-tracking.md` — integrations example gains operator keys alongside greenfield.
- `context-loading-coverage.md` — regenerated (`apply/declined-import` row present).

## Commands run and results

| Command | Result |
|---|---|
| `AKROGON_BASE=e3b3d39b4 bun run hooks:parity` | 17 pass, 0 fail |
| `bun run contracts:verify` | `contracts: ok` (pre-existing backlink-portfolio warnings) |
| `bun test --isolate ./.claude/hooks/tests/inject-context.test.ts ./.claude/hooks/tests/analytics-config-contracts.test.ts` | 34 pass, 0 fail |
| `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts` | 290 pass, 0 fail |
| `bun run test:analytics-apply-gate` | `[PASS] analytics apply output fixtures verified` |
| `bun run test:gtm-import-gate` | `[PASS] GTM import structural and fidelity fixtures verified` |
| `bun test ./.claude/skills/arch-create-analytics-config/test/declined-import.test.ts` | 3 pass, 0 fail |
| `bun run hooks:verify-libraries` | PASS, 96 skills |
| `bun run test:mpa-navigation` (post-repair) | exit 0: astro build + playwright + 15 gates + cta-markup + missing-id & bound-offer negatives all pass |
| `bun run skills:typecheck` | exit 0 |

All runs seconds-to-minutes; `test:mpa-navigation` (~3 min incl. playwright) is the only slow run, verified in-lane. `merge_checks` (`bun run framework:verify`) deferred to merge per plan.

## Done-criteria

| Criterion | What actually proves it |
|---|---|
| 1 route order + guards + integrations sink + offer n/a | injector route-list test pins ordering; injector emission-content test (`832876fba`) asserts each `analytics/*` section's guard tokens and the nested keys; **agent execution proof** (`implementation/f2-proof/`, this fix round): the four landed prose entries were executed literally on copied mpa-navigation sites — P-install (full install + real build + both verifiers green), C1/C2 (missing `gtm.container_public_id` / `ga4.measurement_id` → verbatim `MISSING_ANALYTICS_ID` halts naming file+key), C3 (bound `offer_slug` → all four self-end, zero analytics writes); deliberate-break runs N1 (halt-block deleted → naming message lost) and N2 (guards flipped → full install on bound offer) prove the cases discriminate; fixture-site `run.js` negatives (`8a46ba1b8`) prove the downstream placeholder (`ANALYTICS_ID_PLACEHOLDER`) and no-analytics verifier paths |
| 2 provider guards, no nested invoke, apply-config verifies last | same emission-content test + apply-config's live checklist; dispatch block removed (diff-visible) |
| 3 execute route + declined step contents | injector execute-route list + contracts `assertDeclinedImportStep` (subroutine file, goal-to-gtm invoke, exclusions) |
| 4 gate requires + verifies import on declined GTM | `test:analytics-apply-gate` fixtures (missing import fails, import pass verifies through `verify-gtm-import.js`) |
| 5 regen + serializer own-test | `test/declined-import.test.ts` (3 pass; real serializer + verifier, envelope/IDs/`__PENDING`/`MISSING_IMPORT_INPUT`/Clarity) |
| 6 component-build markup rule | injector component-build section test asserts `tracking.custom_events`/`cta_click`/`data-track-cta`/`data-cta-location`; `mpa-navigation` `cta-markup` dist check proves emitted markup on a real build |
| 7 phase order + operator-ID text | `analytics-config-contracts.test.ts` wiring + wording asserts; F1 repair made OAuth conditional on apply-elected (B's `f0b762edb`) |

Deliberate-break evidence (check.fix): removing the offer/container guards, swapping `gtm.container_public_id`→`gtm.parent_account_id`, and deleting the markup rule makes both new injector tests red (12 of 25 asserted tokens broken); dropping CTA markup or the public-ID value fails the new mpa-navigation phases; flipping guards or deleting the missing-key halt diverges under prose execution (see `implementation/f2-proof/f2-proof.md`).

## check.fix repairs

- `832876fba` — injector emission-content assertions (criteria 1/2/6 probes now go red).
- `8a46ba1b8` — `mpa-navigation`: `cta_click` custom event + `data-track-cta`/`data-cta-location` CTA markup + `cta-markup` dist check + missing-ID (`ANALYTICS_ID_PLACEHOLDER` expected-fail) and bound-offer (no-analytics pass) negative phases. Full `bun run test:mpa-navigation` green end-to-end.
- F2 close-out (uncommitted evidence, `implementation/f2-proof/`): literal execution of the four analytics entries on fixture sites — P-install, C1, C2, C3, N1, N2 all PASS (table in `f2-proof.md`). No tracked file changed in this step. Observed non-blocking behavior: a missing-key HALT leaves provider-installed component/layout referencing a never-written sink, so `astro build` fails `UNRESOLVED_IMPORT` — consistent with halt semantics (stop, don't ship); recorded as observed behavior, not a defect.
- `f0b762edb` (B, check.repair F1) — blueprint OAuth requirement made conditional on apply-elected; declined runs proceed from the recorded branch artifact.

## Known limitations

- With `GOOGLE_OAUTH_*` set, `check-credentials` elects apply and the run calls Google on the hand-made container (`check-credentials.md:217-220`); leaf holds while those vars are absent (design, C J8).
- `test/declined-import.test.ts` mirrors the `goal-to-gtm` transform on a fixture goal subset because the mapper is prose-executed; residual drift risk vs the prose doc.
- `component-build`'s markup rule fires only when the handoff carries `analytics_config_path` (conditional by design).
- Landing blueprint untouched by design; offer-bound runs end the analytics entries not-applicable.
- `bun`'s `expect` reports only the first broken token per failing test; the deliberate-break count (12/25 tokens) comes from a token-level probe, not the test output.
- `cta-markup` and bound-offer negatives in `mpa-navigation` are harness-internal checks, not a new verifier script; a `cta_click` dataLayer handler is not emitted by the fixture component (markup-only scope).

## Unverified criteria

None.
