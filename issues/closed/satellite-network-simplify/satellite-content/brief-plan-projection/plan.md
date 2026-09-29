# Plan: brief-plan-projection

Direct synthesis, debate off. Design wins on all locked scope: content-batch owns the fix, every plan-derived brief field is projected, no change to `page-brief.schema.json` or plan output, no paid API.

Projection means one thing here: build a fresh object with exactly the schema keys, never spread or copy a producer object. The concrete case is live-replay run 9: `site-1/valve-maintenance` got `position: body`, plan stamped `body_link_planning`, `clientLinkFor` spread it, prep halted `PREP_BRIEF_SCHEMA_INVALID`.

## Read-first

- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (owner: `clientLinkFor`, `siteInputs`, `briefJson`)
- `.claude/skills/write-satellite-content/data/page-brief.schema.json` (consumer contract)
- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` (`ClientLink.body_link_planning`, `DilutorEntry` provenance)
- `.claude/skills/write-network-link-plan/link-plan.schema.json` (producer allows `body_link_planning`)
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` (`ClientLink` consumer type, already schema-shaped)
- `.claude/skills/write-satellite-content/scripts/update-units.ts` (`buildUpdateBlock`)
- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` (`makeRepo` harness to reuse)
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (exported `execNetworkInit`, `execProviderBuild`, `execPoolBuild`, `execNetworkPlan`; fixture inputs under `test/fixture-network/`)
- `issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/report.md` (blocker #3 repro)

## Needed interfaces

- Producer `ClientLink`: `{url, anchor_type, anchor_text, position, body_link_planning?}`. Prep reads the first four, drops the fifth.
- Brief `client_link`: exactly `{url, anchor_type, anchor_text, position, qa_client_cta?}`, `additionalProperties: false`.
- Brief `dilutors`: exactly `{url, title}` each (already projected, keep).
- `DossierGeography` from `loadProvidersDossier`: brief `provider_context` is open schema (`object|null`, no properties), so direct reference is the projection.
- `CycleIdea`: exactly `{idea, outcome, planned_slug}`; nested `idea`/`outcome` schemas are open by design, so one level of projection stops there.
- Consumer `assemble-page.ts` `ClientLink` already matches the brief shape; no consumer change.

## Decisions

- D1: `clientLinkFor` constructs `{url, anchor_type, anchor_text, position}` field by field from `entry.client_link` plus conditional `qa_client_cta`. No spread of the producer object. Unknown future producer fields are dropped, not halted.
- D2: the local `LinkPlanPageEntry.client_link` input type gains optional `body_link_planning` (matching the producer schema shape) so the drop is explicit and typechecked instead of hidden by an under-modelled type.
- D3: update blocks project each `CycleIdea` to exactly `{idea, outcome, planned_slug}` at both `buildUpdateBlock` call sites. Spreading the fresh `buildUpdateBlock` return is kept (it is not a plan object). Nested `idea`/`outcome` pass through because their schemas are open.
- D4: `provider_context` keeps direct assignment of the validated `DossierGeography`; `proper_noun_allowlist` (fresh string array from `buildReviewProperNounAllowlist` or `[client, city]`) and `banned_tokens` (fresh array from `buildBannedWordFragment`) keep their constructors. All three build no brief field by spreading a plan or network object; the report documents each as its own projection.
- D5: prep-time `briefJson` schema validation stays exactly as is (fail-fast halt, no writes before it per brief write).
- D6: new live-plan test is standalone under `write-satellite-content/test/`, reusing the `makeRepo` pattern and the real pipeline (`init` + providers + pools + `network-plan.ts`) over fixture-network inputs. It asserts the defect precondition first (plan output actually contains `body_link_planning` and dilutor provenance), then runs real `prepare-briefs.ts`, asserts exit 0, and validates every emitted brief against `page-brief.schema.json`. Wired via a new `package.json` script into `framework:verify:core`, not into the shared fixture runner.
- D7: a focused unit case in `prepare-briefs.test.ts` covers D1 without the pipeline: one link-plan entry carrying `body_link_planning` yields a schema-valid brief whose `client_link` keys are exactly the schema set.
- D8: the implementation report lists every brief field with its source file and projection, satisfying done-criterion 2 in prose plus the code.

## Acceptance criteria

- AC1 (done 1): a link-plan entry carrying `body_link_planning` yields a schema-valid brief; `client_link` keys are exactly `url, anchor_type, anchor_text, position` plus `qa_client_cta` only when the plan entry sets it.
- AC2 (done 2): no brief field is built by spreading a plan, ledger, or network object; the report table names every brief field with source file and projection.
- AC3 (done 3): the live-plan test runs the real plan script on the satellite fixture network, runs real prep on that output, asserts exit 0 with every brief schema-valid, and runs inside `framework:verify:core`.
- AC4 (done 4): prep-time schema validation still halts on an invalid brief (existing `Bad-Slug` case stays green, unmodified in intent).
- AC5 (done 5): write-satellite-content tests, `test:satellite-fixture-network`, `hooks:typecheck`, and `framework:verify` pass.

## Checklist (ordered)

1. `prepare-briefs.ts`: D1 projection in `clientLinkFor`, D2 input type, D3 idea projection. Covers AC1, AC2.
2. `prepare-briefs.test.ts`: D7 unit case (extra key dropped, exact keys asserted, schema-valid). Covers AC1.
3. New `write-satellite-content/test/prepare-briefs-live-plan.test.ts`: D6 pipeline test with precondition assertions. Covers AC3.
4. `package.json`: new `test:content-prep-live-plan` script, added to the `framework:verify:core` chain next to `test:satellite-fixture-network`. Covers AC3.
5. `implementation/report.md`: field-by-source projection table (all 13 brief keys: 12 required plus `update`). Covers AC2.
6. Run AC5 command set; confirm AC4 via the existing suite. Covers AC4, AC5.

No agent or human doc is affected: `body_link_planning` is named only in producer surfaces (`arch-plan-satellite-network`, `write-network-link-plan`), never in `write-satellite-content` docs, and the dropped field was never schema-valid output.

## Verification

```bash
bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts
bun test ./.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts
bun test ./.claude/skills/write-satellite-content/test/
bun run test:satellite-fixture-network
bun run hooks:typecheck
bun run framework:verify
```

Use the `./` prefix on `bun test` paths (zero-match runs green without it).

## Open limitation

The live-plan test exercises the initial-plan path only: the fixture network opens no update cycle, so `update`-block briefs stay covered by hand-built ledger fixtures. A plan-script change that breaks only update-path briefs would not trip the pipeline test.

## Dependencies

None. Content-batch, plan-script, and brief-dilutor-shape are merged; no ordering needed.

## Credentials

None. The design names no variable, standing design says no secret exists, so no `.env` check runs.
