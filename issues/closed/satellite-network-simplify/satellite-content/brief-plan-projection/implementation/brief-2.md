# Brief-2: live-plan regression test plus suite wiring (U2)

## 1. Goal

Prove content prep against real plan-script output, not hand-written fixtures, so plan-added fields can never break briefs silently again. Implement plan D6 (standalone live-plan test) and checklist item 4 (package.json wiring into `framework:verify:core`).

## 2. Numbered acceptance criteria

- B2.1: the new test runs the real pipeline (`init` + providers + pools + `network-plan.ts`) over the satellite fixture-network inputs in a temp repo, then runs the real `prepare-briefs.ts` on that output, asserts exit 0, and asserts every emitted brief validates against `page-brief.schema.json`.
- B2.2: the test asserts its own precondition: the real plan output actually contains at least one link-plan entry with `body_link_planning` and dilutor entries with provenance (`source`, `verified_at`), so it cannot pass vacuously.
- B2.3: `bun run test:content-prep-live-plan` runs the new test, and `framework:verify:core` invokes it (placed directly after `test:satellite-fixture-network` in the chain). `test_changed` passes.

## 3. Read-first list

- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`: exported `execNetworkInit`, `execProviderBuild`, `execPoolBuild`, `execNetworkPlan`, `seedRun`; fixture inputs under `test/fixture-network/` (`control/satellite-network-config.json`, `00-network/provider-observations.json`, `operator-ranking.json`, `pool-observations.json`). Reuse these exports instead of re-implementing the pipeline.
- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`: `makeRepo` temp-repo pattern (git init, `CLAUDE_PROJECT_DIR` + `TAMDOMA_TEST_SPEC_ROOT` env, spawn with `process.execPath`); `PREP` constant pointing at the real `prepare-briefs.ts`.
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`: usage is `prepare-briefs.ts <network_id>`; briefs land at `<artifact>/<site>/04-content/briefs/*.json`.
- `.claude/skills/write-satellite-content/data/page-brief.schema.json`: compile with Ajv 2020 like `prepare-briefs.test.ts` already does.
- `package.json`: the `test:content-prep-live-plan` script to add and the `framework:verify:core` chain to extend.
- `IMPLEMENT-ISSUE-SKILL/ponytail.md`: read from `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts` (new) and `package.json`. Prerequisite that must land first: the brief-1 commit (client_link projection) on the lane; this test goes green only on top of it. Consumes: fixed `prepare-briefs.ts`. Shared resources: none.

Suggested shape (worker decides details): build a temp repo combining both patterns: temp dir + `git init`, write `batch-slot-pool.json` as `makeRepo` does, then `seedRun`-equivalent (symlink `.claude`, copy fixture config + `00-network` observations), set `CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT`, call the four `exec*` imports with `{runRoot, artifactRoot, controlRoot, report: []}`, assert B2.2 preconditions by reading the emitted `link-plan.json`/`dilutors.json` files, spawn real `prepare-briefs.ts` with the fixture network id, assert exit 0, walk every `briefs/*.json` and assert Ajv-valid. Allow a generous timeout; the 4-site pipeline takes seconds.

`package.json`: add `"test:content-prep-live-plan": "bun test ./.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts"` and insert `bun run test:content-prep-live-plan` into `framework:verify:core` directly after `test:satellite-fixture-network`.

## 5. Do-not, reasons and exceptions

- Do not edit `prepare-briefs.ts` or `prepare-briefs.test.ts`: U1 owns them; this unit consumes the fix. Exception: none.
- Do not edit `run-fixture-network.ts` or any recorded fixture bytes: the runner is shared with other leaves; import it, don't change it. Exception: none.
- Do not write outside temp dirs: all pipeline and prep I/O stays in `mkdtempSync` roots, never in the live checkout. Exception: none.
- Do not call any paid API: operator constraint, subscription only. Exception: none.
- Do not change scope or an interface on conflict: return a mismatch with evidence to B instead. Exception: a revised brief from B authorizing that change.

Restated: U1 paths, the shared runner, live-checkout writes, and paid APIs are out because the plan locks ownership and the operator locks spend; on any conflict return a mismatch with evidence, and only a revised brief from B authorizes a scope or interface change.

## 6. Ordered steps

1. Write the new test file covering B2.1 and B2.2 (fail-first: temporarily swap in the pre-fix `prepare-briefs.ts` via `git show 91b6e14319e5c9b485363b918cdcb5d23d98bbf9:<path>` to a temp copy, observe `PREP_BRIEF_SCHEMA_INVALID`, restore; paste both).
2. Wire `package.json` (covers B2.3); run the new script by name.
3. Run the new test file plus `test_changed` (covers B2.3).

Advisory size: 2 files, under 8 turns.

## 7. Commands

```bash
export AKROGON_BASE=91b6e14319e5c9b485363b918cdcb5d23d98bbf9
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted runs (also required for evidence, with `./` prefix or they match nothing):

```bash
bun test ./.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts
bun run test:content-prep-live-plan
```

Run `bun install` in this worktree before the first test run.

## 8. Done-when, evidence and report

Done when B2.1-B2.3 hold: red/green outputs pasted (pre-fix swap fails, fixed code passes, precondition assertions visible), new-script invocation output pasted, `test_changed` output pasted, commit ID of only this chunk returned. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
