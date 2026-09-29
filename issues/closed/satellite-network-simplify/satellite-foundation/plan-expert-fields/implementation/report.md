# Implementation report: plan-expert-fields (slot B)

## Outcome: DONE — all code plus tests land, lane green

- Base: `dfaefb46b201595bb2f136ed9a938b83f65d3175`
- Committed head: `32672576e951240daf5d091b75698b27d67cc389`
- Branch: `plan-expert-fields`, worktree clean at head.
- Commits: `2304aabd3` (u1 mapper plus templates plus mapper tests), `32672576e` (u2 plan pass-through plus real-run tests).

## Changed files and reasons

- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (D1): `PlanConfigFull.client` gains `expert_name?`/`expert_title?`; `planSites` builds `schemaClient` spreading each expert key only when defined and non-empty, passed to `renderSiteSchema`. No-expert configs keep the two-key shape.
- `.claude/skills/arch-plan-satellite-network/scripts/schema-mapper.ts` (D2, D4): `SchemaClient` gains `expert_title?`; `hasExpertAuthor` predicate shared by `pageTokens` (Person/Organization, `answer_author.job_title` as title or `OMIT`) and `enforcePurity` (`hasExpert` param, Person ban skipped only for `local_qa` with expert; Review ban unchanged).
- `.claude/skills/arch-discover-page-schema/templates/local-qa-about.json`, `templates/local-qa-question-detail.json` (D3): `jobTitle` slot on `#answer-author` and `acceptedAnswer.author`; `OMIT` drops it for Organization and title-less Person.
- `.claude/skills/arch-plan-satellite-network/test/schema-mapper.test.ts` (D5): flipped expert test to Person-plus-`jobTitle` success, added title-less Person case, extended Organization case with no-`jobTitle` check.
- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` (D5): two real-`runPlan` `local_qa` tests reading `02-schema/schema.json` (Person with name/`jobTitle` when expert set; Organization with no `jobTitle` when absent). Uses `site-3` (schema id pattern rejects `site-qa`) and sets `strategy.site_type_distribution.local_qa = 1` (schema forbids `local_qa` sites at count 0).

## Commands run (results pasted)

Worker u1 (`04e79173`, worktree removed after pick):
- `bun test ./.claude/skills/arch-plan-satellite-network/test/schema-mapper.test.ts` red before: 23 pass / 2 fail with `TYPE_PURITY_NEGATIVE` on the new expert cases; green after: 25 pass / 0 fail / 186 expects.
- `: "${AKROGON_BASE:?}" && bun run hooks:parity && bun run contracts:verify` exit 0 (17/17 parity, contracts ok, backlink warnings pre-existing).

Worker u2 (`7a9101d9`, worktree removed after pick):
- `bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` red before: expert case got `Organization`, expected `Person`; green after: 16 pass / 0 fail / 242 expects, including byte-identical rerun.
- Same section 7 command exit 0; `bun run hooks:typecheck` clean.

B lane after each pick plus final (head `32672576e`):
- `bun test ./.claude/skills/arch-plan-satellite-network/test/` → 87 pass / 0 fail / 872 expects across 5 files.
- `bun run test:satellite-fixture-network` → pass, `determinism: files_compared 345, mismatches []`, plus CONTRACT_TEST, BOUNDARY_TEST, NEGATIVE_SUITE, POOLS_TEST, RENDERED_PAIRS all PASS.
- `bun run hooks:typecheck` → exit 0.
- `bun run skills:typecheck` → exit 2, 24 errors, all in untouched `.claude/skills/dev-render-satellite/scripts/render-page.ts` (TS7006 plus one TS2307). Base `dfaefb46b` reproduces identically: exit 2, 24 errors, same file. No new errors; our six files are not in the `skills:typecheck` file list.
- `bun run framework:verify` → exit 2 at the parallel `skills:typecheck` plus `lint` stage (same pre-existing `render-page.ts` errors; lint reports 10 errors repo-wide, none naming our files). `&&` chain stops there, so later stages never run. Fails the same way at base by construction since `skills:typecheck` is red at base.

## Known limitations

- Title-less expert: `expert_name` without `expert_title` emits Person with no `jobTitle` key. Audit only checks `@type`, so it passes; no recorded fixture covers this shape (plan open limitation, preserved).
- `expert_title` alone without `expert_name` still yields Organization; mapper treats `expert_name` as the Person trigger (worker u2 note).
- `review_or_comparison` Person-with-expert stays banned via mapping rules, verified by reading `mapping.json`, with no dedicated test (worker u1 note).

## Unverified criteria

- AC4 `skills:typecheck` and `framework:verify` full-green legs: both fail identically at base (`render-page.ts` 24 errors) and at head, so the leaf satisfies the no-new-errors reading per the red-baseline lesson. Full-green verification needs the unrelated `render-page.ts` plus lint cleanup in its owning leaf.
- AC1 with the literal fixture config (`Marta Ruiz`): proven via the real-`runPlan` expert test with configured name/title plus `test:satellite-fixture-network` pass, not by grepping a live `02-schema` for the literal `Marta Ruiz` string.

## Worker returns folded in

- u1: 4 files, red/green mapper evidence, section 7 green, `bun.lock` reorder reverted uncommitted.
- u2: 2 files, red/green real-run evidence, section 7 green, `hooks:typecheck` clean, `bun.lock` reorder reverted uncommitted. Brief site id `site-qa` corrected to `site-3` plus distribution count fix to satisfy config schema; scope unchanged.
