# Brief U7: page-records end-to-end test plus fixtures

## 1. Goal

Prove the whole chain on a self-contained fixture network: plan C9 (checklist 19 remainder, 20). Runs last, after U1-U6.

## 2. Numbered acceptance criteria

1. New `test/fixtures/page-records/` holds a complete fixture network: config with two `info_or_blog` sites sharing one record pool, one `local_qa`, one `review_or_comparison`, and one read-only peer ordered AFTER an affected site; observations with sufficient page records; providers; citations; peer frozen sitemap with `record_id`s.
2. New `test/page-records-e2e.test.ts` runs the real chain in `os.tmpdir()`: `build-pools.main`, `init.runInit`, `network-plan.runPlan`, `generateSitemap` (inside plan), `prepare-briefs` as a spawned real script with project/spec roots pointed at the temp run (copy the env pattern from `prepare-briefs-live-plan.test.ts`); run output stays under the temp dir and the test prints its path.
3. The test asserts: disjoint `record_id`/slug/title ownership across sites; every record child's parent group matches; briefs carry the record subject plus title; peer bytes identical before/after; every sitemap slug equals its record slug byte for byte with no archetype token; second identical run is hash-identical.
4. Six negatives each halt with a named error: dangling group, duplicate title across sites, smell-banned title, reserved slug, combined pool below the sum, group below minimum.
5. The e2e file is green; the implementation report records command, exit, and temp path.

## 3. Read-first list

- `.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts` (real-chain temp-run pattern)
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (`execPoolBuild`, `execNetworkInit`, `execNetworkPlan` only)
- `.claude/skills/arch-discover-providers/test/build-pools.test.ts` (negative-case style)
- Plan C9 plus brief criterion 9 at `issues/open/topical-page-planning/page-records/`
- Copy pattern: `prepare-briefs-live-plan.test.ts` env setup plus per-site assertions
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `arch-differentiate-satellite-anatomy/test/fixtures/page-records/*` (new dir), `arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts` (new). Prerequisites: U1-U6 landed (lib, generator, pools, planner, briefs). No shared test resource; the temp run root is per-test (`mkdtempSync(join(tmpdir(),'page-records-e2e-'))`, `mkdtemp` per the symlink lesson, never a fixed name).

Binding facts:

- Peer ordering: peer `site_id` sorts after at least one affected site in config `sites` order; peer artifacts pre-exist in the temp run (copied from fixtures) and the ledger marks it unaffected (copy the ledger/site-state pattern from `network-plan.test.ts` setup, not from production data).
- Record volumes: size observations by running the real build and reading the summed halt, then add margin; keep groups at 3:1/2:1.
- Archetype tokens that must not appear in slugs (hyphenated): `family-owned,clinical,editorial,local-expert,luxury,eco,pragmatic,disruptor,master-practitioner,patient-teacher,field-veteran,methodical-diagnostician`; also assert `sitemap.slug === record.slug` for every record page (this subsumes the numeric-suffix ban: no dedupe suffixing exists).
- Negatives mutate a clone of the observations then run `build-pools.main` (five pool cases) or the sitemap/planner (dangling group is a pool case too: all six halt in pool build except none elsewhere; assert each stderr `HALT: <CODE>:` line).
- `prepare-briefs` needs `git init` in the temp root plus `CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT` (copy the live-plan test exactly); allow a 240s timeout like that test.

## 5. Do-not, reasons and exceptions

- Do not touch any source file, shared fixture, or other test: this unit adds two paths only.
- Do not reuse the shared `fixture-network` dir: the site mix differs; self-contained fixtures only.
- Do not mock producers: every step runs the real script/module.
- Do not commit anything under `issues/`: the phase gate refuses it.
- On any conflict between this brief and the plan, return a mismatch with file, line, and smallest fix instead of changing scope or an interface; the exception is a revised brief from B authorizing the change.
- Restated: sources stay untouched because this unit proves them; shared fixtures stay out because the mix differs; mocks stay out because criterion 9 demands the real chain; mismatches return to B because only B revises the contract.

## 6. Ordered steps

1. Build the fixture dir (config, observations, providers, citations, peer) small first: one info site plus peer (criterion 1).
2. Write the chain test (build, init, plan, briefs) with the ownership/parent/brief/peer/slug/rerun assertions and watch pool sizing fail red (criteria 2-3).
3. Grow fixtures to green using halt feedback, then expand to the full five-site mix (criteria 1-3).
4. Add the six negatives test-first, one red/green round each (criterion 4).
5. Run section 7 commands; repair only this unit's files. About 8 files, under 30 turns; beyond that return a mismatch with evidence.

## 7. Commands

From the worktree root, after `bun install`:

```sh
export AKROGON_BASE=ce0e1b6550c7b1f96a034209234c829cf349d4f5
bun test ./.claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts
bun run hooks:parity && bun run contracts:verify
```

Run only these, never the full suite.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted results. The report MUST include the exact e2e command, its exit code, and the printed temp run path for the leaf implementation report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
