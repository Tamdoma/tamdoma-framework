# Brief 1: mapper expert author plus jobTitle

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/plan-expert-fields-u1`. Run all commands from the worktree root.

## 1. Goal

Implement plan D2, D3, D4 and the mapper half of D5: `SchemaClient` gains `expert_title`, `pageTokens` resolves `answer_author.job_title` via `OMIT`, both local-qa templates carry the `jobTitle` slot, and `enforcePurity` allows the expert Person only for `local_qa` with expert present.

## 2. Numbered acceptance criteria

- AC1.1 With `client: {name, primary_site, expert_name: "Jane Expert", expert_title: "Senior Advisor"}`, `renderSiteSchema` for `local_qa` emits every `question_detail` acceptedAnswer author as `{@type: Person, name: Jane Expert, jobTitle: Senior Advisor}` and the `about` `#answer-author` node as Person with the same name plus `jobTitle`. Test proves both nodes.
- AC1.2 With `expert_name` set and `expert_title` absent, the same authors are Person with no `jobTitle` key present.
- AC1.3 Without expert, the `about` author stays `{@type: Organization, name: client.name}` with no `jobTitle` key (extend the existing Organization test).
- AC1.4 `Review` still halts everywhere; injected `Person` without expert still halts `TYPE_PURITY_NEGATIVE`; `review_or_comparison` Person stays banned via mapping rules.
- AC1.5 All tests in `test/schema-mapper.test.ts` pass, including the flipped expert case (no longer halts).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Leaf `plan.md` D2, D3, D4 and Needed interfaces (OMIT, enforcePurity, audit read-only)
- `.claude/skills/arch-plan-satellite-network/scripts/schema-mapper.ts:55-65,141,215-230,255-290,320-340`
- `.claude/skills/arch-discover-page-schema/templates/local-qa-about.json`
- `.claude/skills/arch-discover-page-schema/templates/local-qa-question-detail.json`
- `.claude/skills/arch-plan-satellite-network/test/schema-mapper.test.ts:240-260,330-350`
- `.claude/workspaces/seo/satellite-network/test/fixture-network/tools/record-model-artifacts.ts:100-125` (recorded Person plus jobTitle shape)
- Pattern to copy: `OMIT` use for `nap.streetAddress` in `pageTokens` plus `renderValue` key-drop.

## 4. Change list and needed interfaces

- `scripts/schema-mapper.ts`: add `expert_title?: string` to `SchemaClient`; in `pageTokens` keep `type/name` predicate `expert_name !== undefined && length > 0`, add `tokens['client.expert_title']` and `tokens['answer_author.job_title']` (title when present and non-empty, else `OMIT`); thread `hasExpert: boolean` (same predicate) into `enforcePurity`, skipping only the Person half of the blanket ban when `siteType === 'local_qa' && hasExpert`; Review ban and mapping rules unchanged.
- `templates/local-qa-about.json`: add `"jobTitle": "{{answer_author.job_title}}"` to the `#answer-author` node.
- `templates/local-qa-question-detail.json`: add `"jobTitle": "{{answer_author.job_title}}"` to `acceptedAnswer.author`.
- `test/schema-mapper.test.ts`: replace the `TYPE_PURITY_NEGATIVE`-on-expert test with AC1.1 success; add AC1.2 title-less case; extend AC1.3 Organization case with no-`jobTitle` assertion.
- Chunks that must land first: none (first unit). Paths this unit owns: the four files above. Shared test resource: none. Consumed output: none.

## 5. Do-not, reasons and exceptions

- Do not touch `scripts/network-plan.ts` or `test/network-plan.test.ts`; unit 2 owns the plan pass-through and real-run tests. Exception: none.
- Do not touch `audit-core.ts`, `mapping.json`, fixture control files, or live-replay code; design D6 forbids them. Exception: none.
- Do not change `entities` arrays or mapping cells; `entities` is a static label the audit never compares. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Reasons restated: unit boundaries, design exclusions, and the static-entities contract stay intact unless B revises this brief.

## 6. Ordered steps

1. Write the AC1.1-AC1.3 test changes in `test/schema-mapper.test.ts` for file and criterion; run them red (expert case halts today).
2. Edit `scripts/schema-mapper.ts` for AC1.1-AC1.4 (SchemaClient, tokens, hasExpert gate).
3. Edit both templates for AC1.1 (jobTitle slot).
4. Run the mapper test file green for AC1.5, confirming AC1.4 injected cases still halt.
5. Run the section 7 command.

Advisory size: about 4 files and under 16 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
export AKROGON_BASE=dfaefb46b201595bb2f136ed9a938b83f65d3175
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted checks (not the suite): `bun test ./.claude/skills/arch-plan-satellite-network/test/schema-mapper.test.ts` with the `./` prefix.

## 8. Done-when, evidence and report

Done when AC1.1-AC1.5 hold with pasted red then green output for the flipped expert test and green output for the mapper test file plus the section 7 command.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
