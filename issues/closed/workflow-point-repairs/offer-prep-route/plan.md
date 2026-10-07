# Plan: offer-prep-route

Synthesized directly from brief.md and design.md (`debate: "no"`, phase plan.synthesis). Base: leaf worktree HEAD `e715b9961` (design says built from framework HEAD `09f8b8047`; drift noted as a review note only).

## Problem shape

`dev-build-astro` route `data-extraction-prep` (SKILL.md routes map, ~:255) contains `prep/offer-reservation` as entry 6 of 8. Handoff validation (`validate-handoff-schema.ts` → `validateRouteContracts` → `resolveEffectiveInputManifest`) flat-maps each route entry's frontmatter `inputs:` manifest, so `prep/offer-reservation`'s required `workspace` makes every plain website build's `development-data-extraction-prep` handoff fail validation, and any bound `offer_slug` silently lands on the same route.

Fix: split the route, gate `offer_slug` to the offer route in the validator, repair the subroutine so frontmatter, body and `reserve-offer.ts` agree, and repoint the offer blueprint.

## Decisions

- **D1 — Route split.** `data-extraction-prep` loses `prep/offer-reservation`. New route `offer-data-extraction-prep` = today's `data-extraction-prep` list with `prep/offer-reservation` in its current position (entry 6 of 8, between `phases/content-collections` and `prep/shared-data-prepass`). No other route changes.
- **D2 — Validator refusal.** In `validateRouteContracts` in `.claude/hooks/validation/validate-handoff-schema.ts`, after `resolveRouteEntries`, when `h.skill === 'dev-build-astro'`, resolved `route === 'data-extraction-prep'` and `h.inputs.offer_slug` is a bound non-empty value: push error `offer-route-required: inputs.offer_slug is bound but route data-extraction-prep does not reserve offers; use route offer-data-extraction-prep`. String must contain `offer-data-extraction-prep`. No other refusal for other routes (join-mode `offer_slug` is legitimately present on component-build, finalize and analytics routes). The union manifest resolver (`resolveEffectiveInputManifest`, ~:1197) is untouched, per design.
- **D3 — Subroutine repair.** `.claude/skills/dev-build-astro/subroutines/prep/offer-reservation.md`:
  - Frontmatter: `inputs.required` = `workspace` (string), `offer_slug` (string), `output_path` (path, `path_class: workspace-artifact-root`), `form_intake_path` (path), `variants` (array). `optional` becomes empty/absent. The `slug` key is renamed to `offer_slug` so the blueprint binding (`project_binding: offer_slug` → `inputs.offer_slug`) satisfies the manifest.
  - Body: remove the "no slug → end and log" early-exit (the route guarantees an offer); rename `slug`/`slug` table rows to `offer_slug`; change the invocation line to name `offer-data-extraction-prep` after `phases/environment-check` and before `prep/shared-data-prepass`; add the exact arg mapping to `scripts/reserve-offer.ts`: `--workspace-root /.spec/workspaces/<workspace>` (resolved repo-relative dir), `--slug <offer_slug>`, `--variants <csv>` (join `variants` on `,`), `--intake <form_intake_path>` (resolved path), `--project-root <output_path>` (resolved path). Match `reserve-offer.ts` parseArgs (:163-179): all five flags required.
- **D4 — Blueprint caller.** `advertising-landing-page.md` phase `development-data-extraction-prep` (~:99-103) changes `route: data-extraction-prep` → `route: offer-data-extraction-prep`. It is the only blueprint bound to `offer_slug` (`project_binding: offer_slug`, :12). `local-business-website`, `ecommerce-website`, `national-brand-website` carry no offer binding and stay on the plain route.
- **D5 — Downstream doc sync.** Update in the same pass: SKILL.md catalog row for `prep/offer-reservation` (:366 — key inputs become `workspace, offer_slug, output_path, form_intake_path, variants`), `kit/ownership-record.md` (:31 — owner becomes the offer route), and subroutine docs that say "data-extraction-prep" for offer-reservation behavior. Subroutine docs that describe the *plain* route's other entries (`phases/setup`, `tailwind-setup`, `font-setup`, `content-collections`) still name `data-extraction-prep` correctly for their own position; only `prep/offer-reservation.md`'s invocation sentence changes. Grep `.claude/` for `offer-reservation` and `data-extraction-prep` afterwards to catch stragglers (lesson 2026-09-14: templates/docs drift).
- **D6 — Tests.** Three groups, all in existing test files:
  1. `validate-handoff-schema.test.ts` — new cases: (a) `dev-build-astro` + route `data-extraction-prep` + bound `inputs.offer_slug` → invalid, error contains `offer-data-extraction-prep`; (b) offer route + complete offer facts → no `Missing required input` for the reservation keys and no `offer-route-required`; (c) offer route missing each of `offer_slug`/`form_intake_path`/`variants`/`output_path` → `Missing required input: <key>`; (d) plain route non-offer (existing `development-data-extraction-prep` handoff shape) → no `Missing required input: workspace`. Update `EXPECTED_WORKSPACE_ARTIFACT_ROOT_BINDINGS` (:1810): `dev-build-astro/prep/offer-reservation.inputs.optional.output_path` → `.required.output_path`.
  2. `inject-context.test.ts` — update the locked list (:614-627): plain `data-extraction-prep` drops `prep/offer-reservation`; add a locked-list case for `offer-data-extraction-prep` (via `writeBlueprintHandoff` `route` override or an ALP blueprint state, both helpers already exist) asserting the full 8-entry list including `prep/offer-reservation`.
  3. `test/offer-reservation/run-fixtures.ts` — add no new fixture dirs (existing clean/slug/route/endpoint cases already prove the collision criterion regression); assert nothing.
- **D7 — Live proof (done-criterion 5).** New script `.claude/workflow/scripts/run-offer-reservation-proof.ts` + `check-offer-reservation-proof.test.ts` beside the context-acceptance pair, reusing `lib/context-acceptance-consumer.ts` (`createAcceptanceConsumer`, trust check, flock) and `lib/session-trace.ts` (`launchSkillSession`, `skipPermissions: false` → `--allowedTools Skill`). It rebuilds the trusted consumer `.temp/proof-34b/consumer` from the leaf commit (DirtyWorktreeError enforces commit-first), writes a fixture offer handoff under the consumer (`route: offer-data-extraction-prep`, `offer_slug`, `workspace`, `output_path`, `form_intake_path`, `variants` resolved to consumer-seeded dirs), launches one `claude -p` session pinning `claude-sonnet-5-5` (the run-context-acceptance pin at :52/:1017), and asserts the consumer's `.spec/workspaces/<ws>/deliverables/development/offers.yaml` holds the reservation entry. Report lands in the leaf's `implementation/` notes or a `proofs:` entry: model, date (UTC), capture command, argv, offers.yaml excerpt.
  - Restart boundary: consumer rebuild → fixture plant → launch → collect → check. After consumer rebuild, a re-run is idempotent (whole-folder rebuild is the design's own reset).
- **D8 — Checksums.** `.claude/hooks/` edits (validator + tests) require surgical checksum entries — update only this leaf's touched entries via the exported `generateChecksum` (lesson 2026-09-26: full regen commits unrelated drift on a stale base). Regenerate as the last write to the hook tree (lesson 2026-09-13).
- **D9 — No grants needed.** `inputs: []`, `produces: []`, `grants: []`, no `Missing:` lines in `akrogon status`. The live proof reuses the already-trusted consumer path (proof 35a); no new operator step.

## Read-first list (in order)

1. `.claude/skills/dev-build-astro/SKILL.md` — routes map :255-265 and catalog row :366
2. `.claude/skills/dev-build-astro/subroutines/prep/offer-reservation.md` — full file
3. `.claude/skills/dev-build-astro/scripts/reserve-offer.ts` — `ReserveOfferInput`, `parseArgs`, `formsKeyEnvFor`
4. `.claude/hooks/validation/validate-handoff-schema.ts` — `validateRouteContracts` (:1380), `resolveEffectiveInputManifest` (:1197), `validateManifestInput` (:875)
5. `.claude/hooks/tests/validate-handoff-schema.test.ts` — manifest-matrix table (:4441) and `EXPECTED_WORKSPACE_ARTIFACT_ROOT_BINDINGS` (:1781)
6. `.claude/hooks/tests/inject-context.test.ts` — `runBlueprintRoute`/`writeBlueprintHandoff` helpers (:567-604)
7. `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — phase :99-103, `project_binding` :12
8. `.claude/workflow/scripts/lib/session-trace.ts` + `lib/context-acceptance-consumer.ts` — launch/trust/consumer API
9. `.claude/workflow/scripts/run-context-acceptance.ts` — `skillPrompt`, `launchCase`, `PROBE_PIN` patterns

## Interfaces needed (existing)

- `resolveRouteEntries(skillName, phase, override)` → `{route, entries}` — already imported in the validator.
- `getSkillByName(h.skill)` → `skill.routes` — already imported.
- `createAcceptanceConsumer({root})` → `{root, revision, env}`; throws `DirtyWorktreeError`/`ConsumerTrustError`.
- `launchSkillSession({consumer, prompt, model, effort, skipPermissions:false})` → `SessionRecord{argv, session_id, dispatches}`.
- `reserveOffer(input)` / `formsKeyEnvFor(slug)` — unchanged; fixture runner already imports them.

## Waves

**Wave 1** (2 units, disjoint)
- U1 `validate-handoff-schema.ts` refusal + `validate-handoff-schema.test.ts` cases + bindings-matrix line. Owns: `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/tests/validate-handoff-schema.test.ts`.
- U2 `offer-reservation.md` frontmatter+body repair + SKILL.md routes map + catalog row + ownership-record row. Owns: `.claude/skills/dev-build-astro/{SKILL.md, kit/ownership-record.md, subroutines/prep/offer-reservation.md}`.
  - U2 must land after U1? No — file sets are disjoint; tests authored in U1 read live files, so U1's assertions are correct against the U2 outcome only if U2 lands. To keep the repo red/green story honest per commit, sequence is a commit ordering, not a dependency: U2's subroutine manifest is what makes U1's case (b) and (c) meaningful. Keep them in one wave; both land before `contracts:verify`.

**Wave 2** (2 units, after wave 1 because the offer route must exist before callers/tests name it without `phase-route-unknown`)
- U3 `inject-context.test.ts` locked lists (plain + offer). Owns: `.claude/hooks/tests/inject-context.test.ts`. Depends on U2's routes map.
- U4 `advertising-landing-page.md` route field + any straggler doc lines found by grep (D5). Owns: `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` plus grep-found lines. Depends on U2's route existing.

**Wave 3** (1 unit)
- U5 Proof pair `.claude/workflow/scripts/run-offer-reservation-proof.ts` + `check-offer-reservation-proof.test.ts`, surgical checksums update last. Owns: the two new files + `.claude/hooks/checksums.json`. Depends on waves 1-2 being committed (consumer is built from HEAD).

**Wave 4** (implementation seat, not a worker)
- Execute `bun .claude/workflow/scripts/run-offer-reservation-proof.ts` (live model run, up to ~30 min timeout per session-trace SESSION_TIMEOUT_MS), record report, run `bun .claude/workflow/scripts/check-offer-reservation-proof.test.ts` equivalents per repo convention (its test file is a fixture-level unit test, not the live run).

## Done-criteria → proof map

| # | Criterion | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1 | Plain `data-extraction-prep` handoff with no offer facts validates and writes no `offers` entry | `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` case (d) — fails at HEAD (workspace required); reserve-offer fixtures unchanged (no offers.yaml written) | Regression of the split; workspace still required on plain route | seconds | any validator/manifest change |
| 2 | `offer-data-extraction-prep` with valid facts validates; `reserve-offer.ts` writes the reservation | `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` case (b) + `bun .claude/skills/dev-build-astro/test/offer-reservation/run-fixtures.ts` (clean-reservation) | Manifest too loose or script broken | seconds | manifest/script change |
| 3 | Bound `offer_slug` on plain route refused naming the offer route; missing fact refused naming it; real collision still refused | same test file cases (a),(c) + `run-fixtures.ts` slug-collision/route-collision/endpoint-collision cases | Missing check; wrong error text; collision regression | seconds | validator/subroutine change |
| 4 | ALP + every direct offer caller name `offer-data-extraction-prep`; no caller sends bound offer to plain route; `contracts:verify` exits 0 | `git grep -n 'route: data-extraction-prep' -- .claude/` (expect website blueprints + fixtures only); `git grep -n 'offer-data-extraction-prep' -- .claude/` (expect SKILL.md routes, ALP, tests); `bun run contracts:verify` | Caller left on plain route; route-undeclared errors | seconds | blueprint/routes change |
| 5 | One real model run of the reconciled subroutine writes the reservation through `reserve-offer.ts`, in trusted consumer, `skipPermissions: false`, child on Sonnet 5.5 | `bun .claude/workflow/scripts/run-offer-reservation-proof.ts` then inspect consumer `.spec/workspaces/<ws>/deliverables/development/offers.yaml` + recorded `argv`/dispatches; report in leaf artifacts | Prompt text does not reach the script; permissions/trust regression | minutes (up to 30) | subroutine text or script change |
| — | Repo checks named by the brief's `checks` map | `bun run hooks:parity && bun run contracts:verify` (`checks.test`) | Generic regression | minutes | any change |

Docs affected (one line each): `dev-build-astro/SKILL.md` routes + catalog row; `dev-build-astro/kit/ownership-record.md` owner row; `dev-build-astro/subroutines/prep/offer-reservation.md` invocation/inputs; `advertising-landing-page.md` phase route. No agent docs, no README changes, no `_template` changes.

## Implementation notes

2026-10-07 constraints landed during synthesis detail that plan.md implied but did not pin:

- `offer-reservation.md` keeps `inputs.optional` with no entries removed from scope: `output_path`/`form_intake_path`/`variants`/`offer_slug` move to `required`; nothing stays optional. Refines D3.
- The validator check fires only when `inputs.offer_slug` is a non-empty string (treat empty as unbound); all other routes keep their existing `offer_slug` optional manifests. Refines D2.
- U1 and U2 share wave 1 but U1's new positive/negative manifest cases only pass against U2's subroutine manifest; workers write and run only their own changed tests and A proves green after both commits land. Commit order: U1 then U2 (or vice versa) is a lane detail, not a plan dependency — A cherry-picks serially.

## Notes / open limitation

- `reserve-offer.ts` itself is unchanged; all wiring happens in the subroutine doc and manifest.
- The plain-route refusal keys on `h.inputs.offer_slug` truthy — the binding materializes as `inputs.offer_slug` via `blueprint_bindings`/`project_binding` (handoff-resolver.ts :826, :1494).
- Offer runs on routes other than the two prep siblings (component-build, finalize, analytics) keep `offer_slug` optional per their own manifests — unchanged.
