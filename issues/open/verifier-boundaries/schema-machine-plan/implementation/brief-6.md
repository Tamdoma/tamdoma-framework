# Brief 6 — U6 spine test + real captures (leaf schema-machine-plan, wave 4)

Your worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/schema-machine-plan-u6` (leaf lane HEAD — reader, producers, injector, verifier and docs all landed). Run `bun install` first. Leaf plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/verifier-boundaries/schema-machine-plan/plan.md` — spine table, D9, D10, D12 bind you.

## 1. Goal

Prove the whole schema chain spine end-to-end in the blocking `bun run hooks:selftest` check: recorded real producer output → shared reader → parent injection → recorded real assembly worker output → real `astro build` → published build record → live verifier on `dist_root` → repair dispatch. Plus the negative matrix (plan D12).

## 2. Acceptance criteria

1. New `.claude/hooks/tests/schema-spine.test.ts` (modeled on `composition-spine.test.ts`: stages table, `pure replay` header contract — no network, no claude spawn, writes only under tmpdir) + fixtures under `.claude/hooks/tests/fixtures/schema-spine/`.
2. Real captures (D10): using `launchSkillSession` (`session-trace.ts` :197) with `skipPermissions:false` and pinned `model:'sonnet', effort:'high'`, cwd a consumer built from THIS leaf worktree's `.claude` (copy `run-batch-lane-trace.ts` `buildConsumer` :400-412 into your capture script — `cp -a .claude`, `rewriteInjectors`, `bun install`; target the trusted consumer path `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer` which already has trust accepted):
   a. three producer runs — dispatch the planning-local, planning-national and planning-ecommerce schema producers (skill `test-audit-technical-seo` planning subroutine or `dev-schema-*` per whatever the real dispatch shape is — find the actual skill/handoff contract in `.claude/skills/test-audit-technical-seo/` before capturing; seeds must be enough for the subroutine to write `schema-recommendations.md`),
   b. one `dev-assemble-batch` worker run on a real batch handoff whose `work.items[]` carry `schema_facts` produced by the injector (run `inject-schema-facts.ts` on recording (a)'s saved artifact + a facts.json you derive — same way `compute-batch-assignments` does),
   c. recordings saved to `fixtures/schema-spine/recordings/<stage>/` as `session.json + transcript-child.jsonl + handoff.json` (worker stage) + `output/` artifact copies, plus `meta.json` = `{source, framework_revision, date, model, capture_command}` per recording (criterion 3).
3. Spine test stages (plan table): replay producer artifact → `parseSchemaPlan` asserts plan; injector + `batch-lane create` on a fixture manifest assert `work.items[].schema_facts`; replayed worker output pages feed a fixture Astro project (minimal: `astro.config.mjs` + `src/pages` + `BaseLayout` equivalent — keep it as small as builds, reuse shapes from existing test fixtures); real `astro build` (repo dev-dep `astro`); `pattern-build-origin.cjs` writes `.build-origin.json`/`.build-published.json`; the verbatim finalize Step 9 verifier invocation runs on `--dist-root`; a failing fixture variant drives `gate-repairs emit` + `batch-lane repair` and asserts the repair `work.items[]` carry `schema_facts`.
4. Negative matrix, each turning the spine red and naming the requirement (criterion 2/4/5): planned route removed from built output → `SCHEMA_PLANNED_ROUTE_MISSING:<route>`; required relationship removed from a built page → verifier names route+relationship; one unit's `schema_facts` dropped → dispatch stop `SCHEMA_FACTS_MISSING`; `noindex` planned route still checked; `.md` without marker → `SCHEMA_PLAN_MISSING`; double-JSON-LD valid page → `SCHEMA_REVIEW:` findings, exit 0.
5. The fixture project's build is real (`bunx astro build` or `bun astro build` — astro is a repo dev-dep, resolvable from repo `node_modules`; copy or symlink pattern from `run-batch-lane-trace`/`context-acceptance` consumer if the fixture needs its own node_modules — document which you chose).
6. `bun run hooks:selftest` green overall including your new file; capture meta committed; total spine test runtime stays reasonable (< ~2 min — the astro build is the slow stage; keep the fixture tiny).
7. `git status` clean except your owned paths; commits may be split sensibly (captures vs test); new test/fixture files need no `Test-Change:` trailer, but if you touch any existing test file add the trailer per the rule.

## 3. Read-first list

- `.claude/hooks/tests/composition-spine.test.ts` + its `fixtures/composition-spine/` (stages.json, recordings shape, skillPin/checkChildTier asserts — copy this shape).
- `.claude/workflow/scripts/lib/session-trace.ts` (`launchSkillSession`, `SkillLaunch`, `SessionRecord`, `SESSION_TIMEOUT_MS=1.8e6` — 30 min per session; long captures are expected).
- `.claude/workflow/scripts/run-batch-lane-trace.ts` — `buildConsumer` (:400), `seedHookState`, `releaseSessionLease`, `repoRel`, the batch-lane `create`/`repair` invocation shapes (:573-620), and how handoffs are written.
- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` (`checkConsumerTrust` :104 — the consumer path must already be trusted).
- `.claude/skills/test-audit-technical-seo/` SKILL.md + `subroutines/planning/` docs for the real producer dispatch contract.
- Landed surfaces: `_shared/libraries/schema-plan/index.js`, `_shared/scripts/inject-schema-facts.ts`, `batch-lane.ts` repair join, `verify-schema-conformance.js`, `subroutines/finalize/page-assembly-finalize.md` Step 9.
- `implement-issue/ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — the fixture is as small as builds.

## 4. Change list

Owns only: `.claude/hooks/tests/schema-spine.test.ts`, `.claude/hooks/tests/fixtures/schema-spine/**`, and the capture script (prefer a throwaway under your worktree `.temp/` for the driver, committing only recordings/meta — OR `.claude/workflow/scripts/run-schema-spine-capture.ts` if it's genuinely reusable for re-recording; decide and say why in the report).

## 5. Do-not, reasons, exceptions

- Do not edit any landed unit file (reader/producers/injector/verifier/docs) — if one is broken, that's a mismatch return with evidence, not a fix; exception: a revised brief from A.
- Do not commit the consumer dir, secrets, transcripts with credentials, or `.env` — recordings contain argv/session metadata and child transcripts; review them for secrets before committing (there should be none).
- Do not fake a stage: producer/worker stages must be real recordings; reader/injection/finalize/verifier/repair stages run real code in the test.
- Do not widen `hooks:selftest` or touch `package.json`.
- Sessions may take several minutes each; run them sequentially, capture real failures as evidence rather than retrying blindly.
- A conflict is a mismatch return with evidence; exception: a revised brief from A.

## 6. Ordered steps

1. `bun install`. Inspect the landed reader/injector/verifier + `run-batch-lane-trace.ts` consumer shape.
2. Write the capture driver (consumer build + seed handoffs + four `launchSkillSession` calls + recording/meta writes). Get producer seeds right: read the planning subroutine's expected inputs and supply a small IA/business seed (the subroutine writes `schema-recommendations.md` to a declared path).
3. Run the captures (this is the slow part — up to ~30 min budget per session; total expected well under). Save artifacts.
4. Build the fixture Astro project (minimal indexable+noindex routes matching the recorded plan).
5. Write `schema-spine.test.ts` stages 1-8 + negative matrix.
6. Green `bun test ./.claude/hooks/tests/schema-spine.test.ts`, then full `bun run hooks:selftest`, then Commands.
7. Commit(s): `feat: schema chain spine test with real captures` (+ trailer if existing tests touched).

Advisory size: ~1 test + fixture tree + captures, under ~40 turns.

## 7. Commands

```bash
bun test ./.claude/hooks/tests/schema-spine.test.ts
bun run hooks:selftest
export AKROGON_BASE=a1805af10e1013460b5c0891f6a5ec7373049cc8
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence, report

All criteria green, captures committed with meta, one or two commits, pasted outputs including the real-session evidence (session ids, artifact paths). End with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
