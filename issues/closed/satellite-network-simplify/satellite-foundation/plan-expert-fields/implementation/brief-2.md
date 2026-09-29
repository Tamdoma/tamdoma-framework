# Brief 2: plan pass-through plus real-run tests

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/plan-expert-fields-u2`. Run all commands from the worktree root.

## 1. Goal

Implement plan D1 and the plan half of D5: `network-plan.ts` passes `client.expert_name` and `client.expert_title` from validated config into `renderSiteSchema`, with two real-`runPlan` `local_qa` tests proving Person versus Organization authors from `02-schema/schema.json`.

## 2. Numbered acceptance criteria

- AC2.1 With `client.expert_name` and `client.expert_title` set on a config containing a `local_qa` site, real `runPlan` yields every `question_detail` acceptedAnswer author as `{@type: Person, name: expert_name, jobTitle: expert_title}` in that site `02-schema/schema.json`.
- AC2.2 With no expert keys, real `runPlan` on the same shape yields every `question_detail` author as `{@type: Organization, name: client.name}` with no `jobTitle` key.
- AC2.3 No-expert configs keep the two-key client shape: the existing byte-identical rerun test still passes unmodified.
- AC2.4 All tests in `test/network-plan.test.ts` pass, including the two new tests.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Leaf `plan.md` D1, D5 and Needed interfaces (PlanConfigFull, test harness)
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts:85-95,505-520,680-695`
- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts:1-120` (`testSite`, `testConfig`, `setupNetwork`, `writeSizedPools`)
- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` client block (`expert_name`, `expert_title` optional)
- Pattern to copy: the existing two-city test reading `02-schema/schema.json` from the temp artifact root after real `runPlan`.

## 4. Change list and needed interfaces

- `scripts/network-plan.ts`: extend `PlanConfigFull` client with `expert_name?: string; expert_title?: string`; read both beside `name`/`primary_site`; pass `client: {name, primary_site, expert_name?, expert_title?}` to `renderSiteSchema`, omitting each expert key when undefined or empty.
- `test/network-plan.test.ts`: add two tests using `testSite('site-qa', 'local_qa', 'Albuquerque')` plus one companion site, `testConfig`, `setupNetwork`, real `runPlan`, then read `join(artifactRoot, 'site-qa', '02-schema', 'schema.json')`, filter pages with `page_kind === 'question_detail'`, assert author shape per AC2.1/AC2.2. Expert test sets `config.client.expert_name` and `config.client.expert_title` before `setupNetwork`; no-expert test leaves the fixture client as is.
- Chunks that must land first: brief-1 (mapper allows expert Person, jobTitle token plus template slots). Paths this unit owns: the two files above. Shared test resource: none beyond the temp harness both tests reuse serially. Consumed output: brief-1 mapper behavior.

## 5. Do-not, reasons and exceptions

- Do not touch `scripts/schema-mapper.ts`, either local-qa template, or `test/schema-mapper.test.ts`; unit 1 owns them. Exception: none.
- Do not touch `audit-core.ts`, `mapping.json`, fixture control files, or live-replay code; design D6 forbids them. Exception: none.
- Do not hand-build a client object for the new coverage; both tests go config to `runPlan` to `schema.json` per AC3. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Reasons restated: unit boundaries, design exclusions, and the real-run proof rule stay intact unless B revises this brief.

## 6. Ordered steps

1. Write the two `test/network-plan.test.ts` tests for AC2.1-AC2.2; run the expert one red (yields Organization before the fix).
2. Edit `scripts/network-plan.ts` for AC2.1-AC2.3 (type plus pass-through).
3. Run the network-plan test file green for AC2.4, confirming the rerun test still passes.
4. Run the section 7 command.

Advisory size: about 2 files and under 12 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
export AKROGON_BASE=dfaefb46b201595bb2f136ed9a938b83f65d3175
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted checks (not the suite): `bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` with the `./` prefix.

## 8. Done-when, evidence and report

Done when AC2.1-AC2.4 hold with pasted red then green output for the expert real-run test and green output for the network-plan test file plus the section 7 command.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
