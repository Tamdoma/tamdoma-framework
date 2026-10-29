# Sub-brief 5 (check.fix): supply the editorial-identity fixture's summed QA need (F2)

Worktree: /home/ivan/.akrogon/worktrees/framework/qa-disjoint-draws-u5

## 1. Goal

Repair merge red `b38d1a48` (attempt `6e134938`): `test:entity-identity` fails with `BUILD_POOLS_FAILED: HALT: POOL_COUNT_INSUFFICIENT: qa-topics.json: have 6 need 7`. The leaf now (correctly) sums `local_qa` sites' QA pool need; the e2e fixture's copied observations still carry QA pools sized for the old reuse contract. Supply enough QA topics and questions — never weaken the summed gate.

## 2. Acceptance criteria

1. In `.claude/skills/arch-define-entity/test/editorial-identity-e2e.fixtures.ts`, `buildNetworkInputs` extends the recorded observations' `qa_topics` and `qa_questions` in place (same pattern as `page_records`): clone each of the 6 base topics once — new `{...topic, value: word + ' ' + topic.value}` where `word` is `CLONE_WORDS[nextWord++]`; for each cloned topic, clone every question whose `group` equals the base topic's `value` — `{...q, question: qword + ' ' + q.question, slug: qword.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + q.slug, group: word + ' ' + topic.value}` where `qword` is `CLONE_WORDS[nextWord++]`. Result: 12 topics, 156 questions, cloned groups slug-match their cloned topics (the QA joint draw keys `group` by `slugify`).
2. `CLONE_WORDS` is extended by enough literal words for 6 topic words + 78 question words beyond its current remainder (141 consumed of 150 by the record loop — add ~85 entries, same literal-list style, one short comment that the QA clone round needs them).
3. `qa_geo_scopes` is untouched — the two geo files are already disjoint with 14/16 values and pass preflight; do not clone them.
4. The reproducing test `real generator, planner, prep and repeat check over a mixed peer network` passes. Do not run or fix other red tests in the file; report them.
5. The commit ends with trailer `Test-Change: .claude/skills/arch-define-entity/test/editorial-identity-e2e.fixtures.ts merge red F2 (review-B): the leaf's summed QA preflight makes the fixture's single-site-sized QA pools insufficient; one clone round of topics+questions restores supply for both local_qa peers, no assertion or existing expectation changed`.

## 3. Read-first list

- `.claude/skills/arch-define-entity/test/editorial-identity-e2e.fixtures.ts` — `buildConfig` (two `local_qa` peers site-4 Albuquerque, site-5 Tucson), `buildNetworkInputs` (~line 140-210) and the `page_records` clone loop with `CLONE_WORDS`/`nextWord`
- `.claude/workspaces/seo/satellite-network/test/fixture-network/00-network/pool-observations.json` — `qa_topics` (6 `{value, source_url, observed_at}`), `qa_questions` (78 `{question, slug, group, source_url, observed_at}` grouped under the 6 topic values)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `editorial-identity-e2e.fixtures.ts` only: extend `CLONE_WORDS`, add the QA clone loop inside `buildNetworkInputs` after the record loop and before `writeJson(obsPath, ...)` (mutate `fixtureObs.qa_topics`/`qa_questions` arrays in place like `records`).
- Question `group` values must exactly equal the cloned topic `value` string (joint selection slugifies both).
- No product, test or other fixture file touched.

## 5. Do-not, reasons and exceptions

- Do not weaken `expectedFiles` summing or `generateSitemap` — the defect is fixture supply.
- Do not clone `qa_geo_scopes`, `neighborhoods`, slug pools or citations — supply already passes.
- Do not invent a different uniqueness scheme — reuse `CLONE_WORDS`/`nextWord` so first-token uniqueness is identical to the record clone's proven approach (smell gate keys on first non-numeric tokens).
- Do not edit any `.test.ts` file or assertion.
- Mismatch path: return a mismatch with evidence to A; the exception is a revised brief from A.

## 6. Ordered steps

1. Extend `CLONE_WORDS` (criterion 2).
2. Add the QA clone loop (criterion 1).
3. Run the targeted command (section 7) — green expected (criteria 4-5).
4. Commit with the trailer in criterion 5.

Advisory size: 1 file, under 8 turns.

## 7. Commands

```bash
bun install --frozen-lockfile --backend=copyfile
akrogon run-check --name u5-entity-identity -- bun test --isolate ./.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts -t 'real generator, planner, prep and repeat check over a mixed peer network'
akrogon run-check --name u5-entity-file -- bun test --isolate ./.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts
```

## 8. Done-when, evidence and report

`u5-entity-identity` exit 0 cited; report `u5-entity-file` result verbatim (pre-existing reds are fine — name them). Commit only your chunk, message `fix(qa-disjoint-draws): supply fixture QA pools for summed need`, with the `Test-Change:` trailer, and return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
