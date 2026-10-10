# Remainder brief 2 — check.fix: fresh captures + F1 fidelity test (leaf schema-machine-plan)

Your worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/schema-machine-plan-r1`
(a retained worktree at `605c8ae07` + uncommitted changes; resume it, do not recreate).
Run commands there. Edit and commit ONLY there. `bun install` first only if
`node_modules` is missing.

Context: `implementation/brief-r1.md` criteria 1–8 code is COMMITTED as
`605c8ae07` (graph-form reader/injector/verifier, producer + worker + finalize
docs, gates description, all verifier fixtures rewritten). The previous worker
then captured 3 producers against a STALE shared consumer (kit 2.0.0, no
Machine Plan spec — see `recordings/*/transcript-child.jsonl`), so all three
recorded plans still use the rejected descriptor shape. It also left
uncommitted: `capture.ts` parse-guard, gate-driven `schema-spine.test.ts`,
`stages.json`, provisional `family/facts.json` tokens. National/ecommerce
recordings are partial (guard failed them mid-run: no `handoff.json`).
The worker recording is still the pre-fix one. Nothing under `recordings/`
is currently valid. Your job is everything below and nothing else.

## 1. Goal

Re-capture all four stages under the committed code with the guard passing,
reconcile fixture tokens, add the F1 emission-fidelity test, leave everything
green and committed. Plan decisions D2 (graph-authored templates) and D8
(post-build-gate owns conformance) as settled in `605c8ae07`.

## 2. Numbered acceptance criteria

1. Each producer recording is a fresh `capture.ts --stage` run whose plan
parses under the worktree reader with `templates.<NAME> = {"graph": [...]}`,
`producer_revision` stamping the current subroutine version, and `meta.json`
carrying source/revision/date/model/capture_command. Transcript shows the
model read kit `2.2.0` / subroutine `1.0.2` docs (grep proof in report).
2. `family/facts.json` covers every token the fresh local plan declares in
its graphs; injection leaves no residual declared token (spine stage-5 test).
3. The worker recording is a fresh capture on the fresh local plan + final
facts; its pages emit `schema_facts.graph` verbatim per the new rendering doc.
4. New spine test: for every planned route, the built page's `@graph`
deep-equals the injected `schema_facts.graph` — entities matched by `@id`,
exact `@type` and property sets, no composed extras, no dropped requirements.
Show one red run (temporarily break a built entity, test fails naming the
route/diff) and the green run after revert; paste both in the report.
5. Green: `bun test` on the four touched test files, verifier `--self-test`
under bun AND node, `hooks:parity`, `contracts:verify`, full `hooks:selftest`.
6. Every commit touching an existing test/fixture path carries exact-path
`Test-Change:` trailers (one per changed file, final trailer block).

## 3. Read-first list

- This brief + `implementation/brief-r1.md` §2 (accepted design of the fix).
- `git status`, `git log --oneline -3`, `git diff HEAD --stat` in your worktree.
- `.claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts` (guard ~:375-400,
`waitConsumerIdle`, `buildConsumer`) and `implement-issue/ponytail.md` at
`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Dirty `schema-spine.test.ts` `schemaGate` helper + gate-failure test (keep).
- One committed graph-form verifier fixture for the plan shape reference.

## 4. Change list and needed interfaces

Owns: `fixtures/schema-spine/recordings/**` (all four stages, full re-capture),
`family/facts.json` (reconcile only), `schema-spine.test.ts` (add criterion-4
test + adjustments the fresh recordings force), `fixture-site/**` (only if the
fresh worker output needs new base files), `capture.ts` (only if the guard
itself is broken). Already-owned-and-dirty (commit as-is after inspection):
`capture.ts` guard, spine gate rework, `stages.json`. Do NOT touch the
committed reader/injector/verifier/producer/worker/finalize/gates code from
`605c8ae07`. Exception: if a fresh capture with correct docs still emits
descriptor-shape plans, strengthen that producer spec minimally, commit, and
re-record that stage (max 2 such rounds, then mismatch return).

Interfaces: `parseSchemaPlan` (graph-only, descriptors rejected);
`schema_facts = {route, template, graph[], token_values, required_relationships}`;
gate args from `verification-gates.json` `schema-conformance` entry.

## 5. Do-not, reasons and exceptions

- Do not hand-patch recordings — `capture.ts` only (design contract); the
guard fails the run otherwise.
- Do not run captures in parallel — the consumer
`/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer` is shared;
one `--stage` at a time, `waitConsumerIdle` gates each launch. Reason: a
parallel lane rebuild mid-run is exactly what poisoned the stale captures.
- Do not commit anything under `.temp/` or the consumer dir. Reason: local
scratch, secrets risk.
- Do not weaken criteria or drop the gate-failure/prose-removal changes.
Reason: F3 repair depends on them.
- Retry a guard-failed stage max 3 times (each run rebuilds first); then stop
that stage and return blocked with transcript evidence. Reason: bounded time
on a contended resource.
- A conflict with this contract is a mismatch return with evidence.
Exception: a revised brief from A authorizing the change.

Restated: recordings only via capture.ts; captures strictly serial;
nothing from .temp committed; no weaker checks; 3-retry cap then blocked
return; conflicts come back as mismatches unless A revises this brief.

## 6. Ordered steps

1. Inspect retained state (`git status/diff/log`); verify HEAD is `605c8ae07`
and the dirty list matches this brief's resume notes; keep what is correct.
2. Validate committed code fast: `bun test` on `schema-plan.test.ts`,
`inject-schema-facts.test.ts`, `batch-lane-fixtures.test.ts` + verifier
`--self-test` under bun and node. Then commit all dirty NON-recording files
as one commit (guard + spine rework + stages + provisional facts).
3. Capture `producer-local`, `producer-national`, `producer-ecommerce`
serially. After each: confirm guard passed, plan has graph shape, transcript
saw 2.2.0/1.0.2 docs. On guard failure check the transcript docs version to
distinguish stale-consumer (retry) from prompt-ignored (exception in §4).
4. Reconcile `family/facts.json` against the fresh local plan's declared
tokens (add real values only; globals vs per-route as the keys demand); prove
with the stage-5 injector test; commit.
5. Capture `worker`; confirm its handoff carries `schema_facts` per item and
its pages' `@graph` matches the injected graphs.
6. Add the criterion-4 fidelity test; red/green proof; run §7 commands all
green; fix until green (only within §4 owned paths).
7. Commit recordings + test updates with exact-path `Test-Change:` trailers
for every changed existing test/fixture path (modified or deleted; cite the
design re-record rule for captures, the criterion for test edits).

Advisory size: ~15 files plus 4 live captures; captures dominate wall time
(up to ~30 min each).

## 7. Commands

```bash
bun test ./.claude/skills/_shared/libraries/schema-plan/schema-plan.test.ts ./.claude/hooks/tests/inject-schema-facts.test.ts ./.claude/hooks/tests/batch-lane-fixtures.test.ts ./.claude/hooks/tests/schema-spine.test.ts
bun .claude/skills/dev-build-astro/scripts/verify-schema-conformance.js --self-test
node .claude/skills/dev-build-astro/scripts/verify-schema-conformance.js --self-test
bun run hooks:parity && bun run contracts:verify
bun run hooks:selftest
export AKROGON_BASE=a1805af10e1013460b5c0891f6a5ec7373049cc8
```

## 8. Done-when, evidence and report

All §2 criteria green, commits listed with IDs, capture session IDs + docs
versions seen, red/green fidelity evidence pasted. End with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
