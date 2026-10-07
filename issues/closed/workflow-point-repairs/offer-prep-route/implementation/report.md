# Implementation report: offer-prep-route

Base: `e715b9961b4aeefc8082370757541afa453219b7` (AKROGON_BASE)
Head: `bdc0fcea29feadf50fddb35802161391de09b5b6`

## Changed files and reasons

- `.claude/skills/dev-build-astro/SKILL.md` — route split (D1): `data-extraction-prep` drops `prep/offer-reservation`; new `offer-data-extraction-prep` holds the full 8-entry list with reservation between `content-collections` and `shared-data-prepass`; catalog row inputs updated (`workspace, offer_slug, output_path, form_intake_path, variants`). Commit `8dfe615cd`.
- `.claude/skills/dev-build-astro/subroutines/prep/offer-reservation.md` — D3 repair: five keys required (`slug`→`offer_slug`), no-slug early-exit removed, invocation names `offer-data-extraction-prep`, explicit flag mapping to `reserve-offer.ts`; later fix pins `--intake` to the verbatim `/.spec/...` form so `forms_source_ref` stays repo-relative (`bdc0fcea2`).
- `.claude/skills/dev-build-astro/kit/ownership-record.md` — owner row + routes list updated (`8dfe615cd`).
- `.claude/hooks/validation/validate-handoff-schema.ts` — D2 refusal in `validateRouteContracts`: `dev-build-astro` + resolved `data-extraction-prep` + bound `inputs.offer_slug` → `offer-route-required` naming `offer-data-extraction-prep` (`ba11312dd`).
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — new `makeAstroRouteHandoff` + 5 cases (refusal, accept, minus `variants`, minus `form_intake_path`, plain route no `workspace` requirement) + bindings-matrix `optional.output_path`→`required.output_path` (`ba11312dd`).
- `.claude/hooks/tests/inject-context.test.ts` — locked list updated (7 entries) + new `offer-data-extraction-prep` locked list (`cfc216ec3`).
- `.claude/hooks/tests/fixtures/context-acceptance/new-site-complete.md`, `new-site-in-progress.md` — removed `prep/offer-reservation` from recorded plans/execution (route split made them stale); 8→7 entries (`018859c2a`).
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — D4: `development-data-extraction-prep` → `route: offer-data-extraction-prep` + three stale prose/table lines (:353, :734, :1007) (`e4315dccf`).
- `.claude/workflow/scripts/run-offer-reservation-proof.ts`, `check-offer-reservation-proof.test.ts` — D7 proof pair (`8dbcbf890`); `--intake` verbatim-repo-relative instruction fix in the scratch skill prompt (`bdc0fcea2`).
- `.claude/hooks/checksums.json` — surgical hash update for the three touched hook files (`0b3525cf5`).

## Commands run (evidence)

| Command | Result |
|---|---|
| `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` | 299 pass / 0 fail (was 294 pass / 5 fail at U1 return; sibling cases went green after U2 landed) |
| `bun test ./.claude/hooks/tests/inject-context.test.ts` | 38 / 0 |
| `bun test ./.claude/workflow/scripts/check-offer-reservation-proof.test.ts` | 4 / 0 |
| `bun test ./.claude/workflow/scripts/check-context-acceptance.test.ts` | 11 / 0 |
| `bun test ./.claude/hooks/tests/{phase-decomposition-rules,blueprint-phase-split,parallel-with-phase-flow,handoff-route,handoff-resolver}.test.ts` (isolated) | 127 / 0 isolated; a shared-process multi-file run showed 39 unrelated fails consistent with known shared-process ordering (lesson 2026-09-26) |
| `bun .claude/skills/dev-build-astro/test/offer-reservation/run-fixtures.ts` | 4/4 fixtures pass (clean, endpoint, route, slug collisions) |
| `bun run hooks:parity` | 17 / 0 |
| `bun run contracts:verify` | `contracts: ok` (pre-existing `test-audit-backlink-portfolio` warnings) |
| `bun run hooks:typecheck` | clean (U5 worker) |
| `git grep 'route: data-extraction-prep' -- .claude/` | only non-offer callers: website blueprints ×3, `_template.md`, recorded fixtures |
| `git grep 'offer-data-extraction-prep' -- .claude/` | SKILL.md routes, ALP ×4, validator error, tests |
| `bun .claude/workflow/scripts/run-offer-reservation-proof.ts` | run 1 `PROOF: fail` (forms-source-ref-mismatch, absolute path) → in-branch fix `bdc0fcea2` → run 2 `PROOF: pass` |

Fail-before evidence: U1 recorded all four sibling-pending cases red at HEAD (route unknown, workspace required on plain route, bindings-matrix optional→required); U3 recorded the locked-list red before its fix; the proof's first live run red on the absolute `forms_source_ref`.

## Live proof (done-criterion 5)

- Consumer: `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer` rebuilt from leaf commit `bdc0fcea2` via `createAcceptanceConsumer` (read-only trust check; path already operator-trusted per proof 35a).
- Launch: `claude -p --output-format json --model claude-sonnet-5-5 --effort medium --allowedTools Skill` (skipPermissions: false → Skill-only grant), session `123d840a-c0b8-4271-aad1-6a0941f7330e`, one dispatch `test-offer-reservation-run` (agentId `a659b39f`), child model `claude-sonnet-5-5`.
- Result: `.spec/workspaces/landing-pages/deliverables/development/offers.yaml` written through `scripts/reserve-offer.ts` by the forked child: `$schema: offers-v1`, slug `offer-proof`, routes `/offer-proof` + `/v/a` + `/v/b` + `/disclaimer` + `/thank-you`, `optional_routes` `/offer-proof/privacy`, `forms_key_env: FORM_ACCESS_KEY_OFFER_PROOF`, `forms_source_ref: /.spec/shared/business/integrations/offers/offer-proof/form-access-key.txt`.
- Report: `<consumer>/.temp/offer-reservation-proof/report.json`; wall time ~50 s end to end.

## Criterion map

1. Plain `data-extraction-prep` no offer facts → validator test `data-extraction-prep accepts a plain non-offer handoff` (was red at HEAD on `Missing required input: workspace`); no offers entry is possible — `prep/offer-reservation` is off the route.
2. Offer route valid facts → validator `offer-data-extraction-prep accepts all reservation inputs…` + run-fixtures `clean-reservation`.
3. Bound `offer_slug` on plain route → `offer-route-required` naming `offer-data-extraction-prep`; missing `variants`/`form_intake_path` → `Missing required input:`; collisions still refused by `slug-collision`/`route-collision`/`endpoint-collision` fixtures.
4. ALP + only offer caller on the offer route; `contracts:verify` exit 0; greps recorded above.
5. Live run above: model/date/command/output recorded in `report.json`.

## Known limitations

- `variants`/`form_intake_path`/`offer_slug` have no `skill-dependencies.yaml` resolver path; ALP relies on the binding for `offer_slug` and the operator/upstream artifacts for the other two — a missing fact is refused by design (criterion 3).
- Recorded `.jsonl` transcript fixtures still contain the historical 8-entry plan text (recorded data, intentionally untouched).
- The subprocess-batch test files show shared-process ordering failures identical to the known base phenomenon; isolated runs all pass.
