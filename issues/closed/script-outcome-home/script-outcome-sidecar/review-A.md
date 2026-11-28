# Review A — script-outcome-sidecar (check.review, initial)

Base: `be02b87fabe7afbe4cce0c09f4f2a0563fbb11b0`. Reviewed head: `8dc640786d06f517ae62083bf08768dd751d2311` (six leaf commits: red tests, log-facts core, hook consumers, repair lane, script writers, generated-handoff ids).

## Verification evidence read

- `implementation/report.md` — waves, deviations, criterion proofs, all present with kept logs.
- `akrogon verify` receipt on the reviewed head: green, `verify cheap: 0` (implementation/check-cheap-1795655213452-2492848.log).
- Criterion proof logs spot-checked: `check-proof-c1-chain` (chain 3/3), `check-proof-c123-hooks` (hook selections green), `check-proof-c5-callers`/`check-proof-c5-domain`/`check-proof-c5-rendered` (caller suites green). Commands match the commands `plan.md` names; the runs postdate the final code change for every test file they exercise (the only later commit `8dc640786d` touches end-offer/launch-core/run-fixture-network, none of them inputs of the hook/adapter/verify proofs; the fixture network itself was re-run green as `check-fix-satellite-fixture-network`).

## Diff review against plan, brief, design

- log-facts.ts matches D1–D5: shared `validateFactsMapping` extraction keeps the frontmatter path byte-equivalent, sidecar validation reuses it, id mismatch names both ids, write order validation→body→sidecar, `renderLogFactsContract` gains the script-logs section and the committed md is regenerated. D12 wording matches the plan.
- skill-completion.ts matches D6: sidecar mtime is an additional staleness signal under the same tolerance; correct that the log freshness check remains.
- validate-log-route.ts matches D8/D16(c): valid sidecar skips both body parses; route-entry and whole-skill checks stay; malformed/mismatched sidecar falls through to the full body path (throw caught) — matches the planned permissiveness tradeoff, accepted in planning.
- pretool-skill.ts matches D9: null-context read, DONE/PARTIAL collision, throw falls back to the legacy raw-frontmatter check.
- batch-lane.ts matches D7 as corrected in the plan's implementation notes: sidecar decides, scan skipped only when valid, throws propagate; body path byte-identical. The means-replacement note in plan.md is accurate and the design sentence "reads the gate outcome through readLogFacts" is satisfied in substance — the sidecar half is exactly readLogFacts' sidecar branch via validSidecarFacts.
- verify-network.ts matches D10: hand-written frontmatter deleted, halt regex matches the plan verbatim, body sections pass through verbatim.
- verify.md sentence matches D13 and never names the sidecar file.
- Caller migrations match D11/D15; the D15 migrations read back through `readLogFacts` and keep expectation semantics.
- plan-issue's Q1 inventory verdicts hold: unit-outcomes/seal-copy-review/proof scripts correctly stayed on parseLogFacts; the evaluateUnits context gained handoff_id as planned.

## Fixes

### F1 — generated smoke bring-up handoff carries no id: bring_up smoke can never write its outcome

- Location: `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts:572-584` — `runSmokeHandoff` writes the smoke `bring_up` handoff JSON by hand with `$schema`, inputs, outputs but no `id`, while the sibling prep handoff written two lines above gained `parentHandoffId + ":prep"` in this leaf.
- Realistic source: a real operator running the documented dev-cf-workers-setup smoke flow — SKILL.md documents `validation/guarded-smoke` "Run deploy smoke only for `prep` and `bring_up`", `runSmokeHandoff` returns both handoff paths for exactly that use, and `runGuardedSmoke` dispatches the handoff it is pointed at through `run-bring-up.ts`. The prep leg now works; pointing guarded_smoke at the generated bring-up handoff is the documented continuation of the same flow.
- Consequence today: `deploy-core`'s bring-up path calls `writeDone(..., handoff.id)` on every exit including the dry-run branch (deploy-core.ts:2847 — verified: `writeDone` runs unconditionally after the evidence write, with `handoff.id` `undefined`). `writeLogFacts` renders `handoff_id` absent, and `parseSidecarFacts` validation throws `UnresolvedLogFacts` ("handoff_id is missing") before any write — the smoke run crashes unhalted instead of writing its outcome. This is the same defect class the leaf already fixed in three sibling producers (end-offer.ts, launch-core.ts, the satellite fixture) in `8dc640786d`; this fourth producer was missed. The leaf's design correction "every writeLogFacts caller passes its handoff id" cannot hold for a generated handoff that carries none. Note handoff-v1 requires `id` already (orchestrator/handoff-schema.md:56), so the handoff is malformed independent of this leaf; the leaf is what makes the malformation fatal on the smoke path.
- Tests miss it because the guarded-smoke success fixture seeds its deploy-prep handoff with an id by hand and no test drives a generated bring-up handoff through guarded_smoke.
- Criterion/gap hit: brief criterion 5 ("every other writeLogFacts caller passes its handoff id and its facts read back through readLogFacts") — the bring-up writer can never pass its id because the handoff has none.
- Repair direction (not prescriptive): stamp the bring-up handoff `<parent id>:bring-up`, mirroring the prep derivation two lines above.

## Nits

None promoted. Informational (no product consequence, recorded for transparency): the U4 worker edited the red-committed chain test's fixture seeding itself instead of returning a mismatch — correct in substance and consistent with the file's other repair runs, but a protocol deviation implement A already recorded in the report; nothing to repair in the product.

## Checks, docs, lessons

- No `AREA.md` files in the diff — nothing to list.
- Doc surfaces: changed behavior is documented in log-facts-contract.md (regenerated byte-identically) and verify.md. Checked adjacent docs: dev-cf-pages-deploy/SKILL.md and dev-cf-workers-deploy/SKILL.md mention "frontmatter" only in unrelated senses (route input, skill frontmatter) — no documented behavior changed there. common-boilerplate.md/skill-shape-contract.md govern agent-authored logs, unchanged per design. One line: no documented behavior beyond the two edited pages changed.
- No `learnings/LESSONS.md` lines touched in the diff.
- No model-choice steps, gates or tests introduced: the new tests assert fixed references (yaml keys, ids, exit codes) only.
- Red-first evidence chain is complete: red commit `3566ea4996` (post-rebase), consolidated log recorded in plan.md, all targeted tests green after implementation.

## Verdict

`fix` — one Fix (F1).
