# Review A: plan-expert-fields

Base: `dfaefb46b201595bb2f136ed9a938b83f65d3175`
Reviewed head: `32672576e951240daf5d091b75698b27d67cc389` (commits `2304aabd3` u1, `32672576e` u2). Worktree clean.
Debate: `debate: no` — no positions-A/rebuttal-A, expected.

## Findings

### Fixes

None.

### Nits

- N1 `schema-mapper.ts:341` — `args.client.expert_name!` non-null assertion guarded by `hasExpert`; a guard-narrowed local would be tidier. Cosmetic, no behavior change.
- N2 `schema-mapper.ts:344` — `tokens['client.expert_title']` resolves to `''` when absent (symmetric with `expert_name`) rather than OMIT; a future template binding it directly would render an empty string instead of dropping the key. Plan D2 mandated the token; no template binds it today, so unreachable.

## Verification evidence (rerun this pass)

- `bun test ./.claude/skills/arch-plan-satellite-network/test/schema-mapper.test.ts ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` → 41 pass / 0 fail / 428 expects.
- `bun run hooks:parity` → 17 pass / 0 fail. `bun run contracts:verify` → ok (backlink warnings pre-existing).
- `bun run hooks:typecheck` → exit 0.
- `bun run test:satellite-fixture-network` → pass: `files_compared 345, mismatches []`, CONTRACT_TEST / BOUNDARY_TEST / NEGATIVE_SUITE / POOLS_TEST / RENDERED_PAIRS all PASS. Runs the full pipeline including the audit comparison, so AC1 (Person "Marta Ruiz" with jobTitle vs recorded dist) is proven end-to-end.
- `bun run skills:typecheck` → exit 2, 24 errors, all in `dev-render-satellite/scripts/render-page.ts`. `git diff base -- .claude/skills/dev-render-satellite/` is empty and none of the six changed files are in the typecheck file list, so the failure is identical at base — the red-baseline lesson (`learnings/history/2026-09-13-criterion-names-red-baseline-check.md`) reads this AC4 leg as "no new errors," which holds. `framework:verify` stops at the same stage for the same reason.

## Acceptance criteria

- AC1: expert config emits Person + jobTitle — mapper unit test, real-runPlan test, and fixture-network audit comparison all green. Met.
- AC2: no-expert yields Organization named for client, no jobTitle — real-runPlan test green; byte-identical rerun test still passes (two-key shape preserved via conditional spread). Met.
- AC3: tests go config → real `runPlan` → `02-schema/schema.json`, no hand-built client. Met.
- AC4: all commands pass except the two legs red at base, verified identical at base. Met under the documented red-baseline reading.

## Spot checks

- Person ban lift is scoped `siteType === 'local_qa' && hasExpert`; injected Person without expert still halts (test at mapper.test.ts:453); `review_or_comparison` Person stays banned via mapping.json (`any_depth`, no exceptions); Review ban untouched.
- `enforcePurity` signature change has exactly one caller (`renderSiteSchemaFromSources`); mapper is called only from `network-plan.ts:692`.
- `mapping.json` `local_qa` forbidden list contains no Person rule — confirmed by reading it, so the purity lift is sufficient and `about` page authors emit Person too.
- No AREA.md in diff; no env handling in leaf scope; SKILL.md claims (expert inputs listed, Person-when-expert rule at step 5) are restored to true by this diff; reference-index.md has no stale claims.
- Design exclusions held: no `audit-core.ts`, fixture config, `mapping.json`, or live-replay changes.

## Verdict: nits

## Merge pass (slot A)

- Rebase: `dfaefb46b` -> `origin/main` `041b07d3b196c95a95d59f6e9ab7233aed1a15d8`, clean, no conflicts. Prior reviewed head `32672576e` -> rebased head `7454ff6be` (commits `fcdd47228`, `7454ff6be`).
- `AKROGON_BASE` refreshed to `041b07d3b`.
- Checks at rebased head:
  - `bun run hooks:parity` -> 17 pass / 0 fail.
  - `bun run contracts:verify` -> ok (backlink warnings pre-existing).
  - `bun run hooks:selftest` -> 1895 pass / 0 fail / 10794 expects across 123 files.
  - `test` and `test_changed` are parity + contracts compositions of the above.
- No advisory checks configured.
