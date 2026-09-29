# Plan: plan-expert-fields

Direct synthesis. `debate: no`, so there are no positions or rebuttals to integrate. This plan resolves implementation choices from the brief, the locked design, and live surfaces only.

Concrete scenario (verified in the worktree): fixture config sets `client.expert_name: "Marta Ruiz"` plus `expert_title` (`test/fixture-network/control/satellite-network-config.json:14-15`). `network-plan.ts:90` types client as `{name, primary_site}` only, `:513-514` reads those two fields, `:688` passes `{name, primary_site}` to `renderSiteSchema`, dropping expert fields. `schema-mapper.ts:61` has `expert_name` but no `expert_title`; `:332-333` emits `answer_author.type` Organization when expert is absent and has no `jobTitle` handling; `:277-279` blanket-bans `Person` at any depth, so the expert path would halt today. Live templates (`local-qa-about.json:15-17`, `local-qa-question-detail.json:17-18`) carry `answer_author.type/name/url/sameAs` with no `jobTitle` slot. Recorded dist (`sites/site-4/07-build/dist/.../index.html`) has `Person` Marta Ruiz with `jobTitle`. Audit (`audit-core.ts:1386-1389`) expects `Person` when `expert_name` is defined and halts `ANSWER_AUTHOR_SHAPE_INCONSISTENT` on mismatch. Matches live-replay `report.md` blocker #6.

## Read first

- `docs/reference-index.md`, `.claude/skills/AREA.md`
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts:85-95,505-520,680-695` (client type, read, pass-through)
- `.claude/skills/arch-plan-satellite-network/scripts/schema-mapper.ts:55-65,255-290,320-340` (SchemaClient, purity gate, pageTokens)
- `.claude/skills/arch-discover-page-schema/templates/local-qa-about.json`, `templates/local-qa-question-detail.json`
- `.claude/skills/arch-discover-page-schema/SKILL.md:38-42,81-86` (client inputs, answer_author rule)
- `.claude/workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json:8-16`
- `.claude/workspaces/seo/satellite-network/test/fixture-network/tools/record-model-artifacts.ts:100-125,185-190` (recorded Person plus jobTitle)
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:1379-1405` (expected author type, read-only)
- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` (`testConfig`, `setupNetwork`, `writeSizedPools` harness)
- `learnings/LESSONS.md` (bun-test-path-needs-dot-slash, leaf-artifacts-authoritative-checkout, grep-absence-check-self-match)

## Needed interfaces (all verified present in the worktree)

- `PlanConfigFull` (`network-plan.ts:88-100`): extends `PlanConfig` with `client.{name, primary_site}`, `sites[].entity_intake`, anchor/link sections. Config is validated by `assertValidSatelliteConfig` against `satellite-network-config.schema.json`, where `client.expert_name` and `client.expert_title` are optional `minLength: 1` strings.
- `renderSiteSchema` args (`schema-mapper.ts:336-348`): `client?: SchemaClient` with `{name, primary_site, expert_name?}`. `pageTokens` resolves `answer_author.type/name` by `expert_name !== undefined && length > 0`.
- `OMIT` sentinel (`schema-mapper.ts:141,215-230`): `renderValue` drops any object key whose rendered value is `OMIT`. Used today for `service_area_only` streetAddress; same mechanism carries optional `jobTitle`.
- `enforcePurity` (`schema-mapper.ts:261-290`): takes `(siteType, pageKind, slug, cell, rules, payload)`, reorders top entity, blanket-bans `Review` and `Person`, then applies `mapping.json` forbidden rules. `local_qa` mapping forbids `LocalBusiness`, `Review`, `AggregateRating`, plus scoped `Question`/`Answer`; it does not forbid `Person`. `review_or_comparison` mapping forbids `Person`.
- `network-plan.test.ts` harness: `testConfig` builds from `satelliteConfigFixture` (no expert), `setupNetwork` writes pools/providers/citations then `runInit`, `writeSizedPools` already sizes `local_qa` pools (`qa_questions`, `qa_topics`, `qa_geo_scopes`). Tests call real `runPlan` and read `02-schema/schema.json` from the temp artifact root.
- Audit contract (read-only): `expectedAuthorType` is `Person` when `config.client?.expert_name !== undefined`, else `Organization`; only `@type` is compared.

## Decisions

- D1 Pass expert fields through plan. Extend `PlanConfigFull` client with `expert_name?: string; expert_title?: string`. Read both from the validated config beside `name`/`primary_site` and pass `client: {name, primary_site, expert_name?, expert_title?}` to `renderSiteSchema`, omitting each expert key when undefined or empty. No-expert configs keep the current two-key shape byte for byte.
- D2 Mapper resolves job title by token. Add `expert_title?: string` to `SchemaClient`. In `pageTokens` keep the existing `type/name` predicate (`!== undefined && length > 0`), add `tokens['client.expert_title']` for symmetry and `tokens['answer_author.job_title']` as the title when present and non-empty, else `OMIT`. Type decision stays in one predicate shared with D4.
- D3 Templates carry the jobTitle slot. Add `"jobTitle": "{{answer_author.job_title}}"` to the answer-author node in `local-qa-about.json` and to `acceptedAnswer.author` in `local-qa-question-detail.json`. `OMIT` drops the key for Organization authors and title-less Person authors, matching recorded dist (Person has `jobTitle`, Organization has none). No other template, mapping cell, or `entities` change: `entities` is a static cell label the audit never compares to payload types.
- D4 Purity gate allows the expert Person only. Keep `Review` banned everywhere. Ban `Person` everywhere except `siteType === 'local_qa'` with expert present under the same D2 predicate. Thread `hasExpert` into `enforcePurity`; mapping rules still run, so `review_or_comparison` Person stays banned via mapping even with expert set. Injected `Person` without expert still halts.
- D5 Tests flip the expert case and prove both paths through real plan. In `schema-mapper.test.ts` replace the `TYPE_PURITY_NEGATIVE`-on-expert test with success assertions (Person plus `jobTitle` when title present; Person without `jobTitle` key when title absent; Organization without `jobTitle` when no expert). In `network-plan.test.ts` add two real-`runPlan` tests on a `local_qa` site: expert config yields every `question_detail` author as `Person` with configured name and `jobTitle`; no-expert config yields `Organization` named for the client with no `jobTitle` key. Both read `02-schema/schema.json` produced by `runPlan`, never a hand-built client.
- D6 Leave audit, fixture config, mapping, and live-replay untouched. No change to `audit-core.ts`, fixture control files, `mapping.json`, or live-replay code per design exclusions. Template edits in D3 are token slots for the mapper, not mapping logic.

## Acceptance criteria (from brief.md, condensed)

- AC1: with the satellite fixture config, the real plan script schema output has QAPage answer authors of type Person, name "Marta Ruiz", `jobTitle` equal to configured `expert_title`.
- AC2: a config with no expert still yields an Organization author named for the client.
- AC3: tests cover both cases through the real plan script, not a hand-built client object.
- AC4: arch-plan-satellite-network tests, `bun run test:satellite-fixture-network`, `bun run skills:typecheck`, `bun run hooks:typecheck`, `bun run framework:verify` pass.

## Ordered file and criterion checklist

1. `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`: D1 client type plus pass-through. Covers AC1, AC2.
2. `.claude/skills/arch-plan-satellite-network/scripts/schema-mapper.ts`: D2 `SchemaClient` plus tokens, D4 `hasExpert` purity exception. Covers AC1, AC2.
3. `.claude/skills/arch-discover-page-schema/templates/local-qa-about.json`, `templates/local-qa-question-detail.json`: D3 `jobTitle` slot. Covers AC1.
4. `.claude/skills/arch-plan-satellite-network/test/schema-mapper.test.ts`: D5 flipped expert assertions plus no-`jobTitle` checks. Covers AC1, AC2.
5. `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts`: D5 two real-`runPlan` `local_qa` tests reading `02-schema/schema.json`. Covers AC3, AC1, AC2.
6. Verification runs for AC4 (below).

## Agent docs affected

No agent or human doc is affected: the only answer-author claim (`arch-discover-page-schema/SKILL.md:83` Person-when-expert) is restored by this fix, inputs already list `expert_title`, and no doc enumerates the `jobTitle` key or the dropped-fields shape.

## Open limitation

When `expert_name` is set without `expert_title`, the mapper emits a Person author with no `jobTitle` key. The audit only checks `@type` so this passes, but no recorded fixture covers the title-less Person shape.

## Verification

- `bun test ./.claude/skills/arch-plan-satellite-network/test/schema-mapper.test.ts`
- `bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts`
- `bun test ./.claude/skills/arch-plan-satellite-network/test/`
- `bun run test:satellite-fixture-network`
- `bun run skills:typecheck`
- `bun run hooks:typecheck`
- `bun run framework:verify`

No ordering dependency: none. No credentials: the design names no secret and no `.env` entries, so no env check applies.
