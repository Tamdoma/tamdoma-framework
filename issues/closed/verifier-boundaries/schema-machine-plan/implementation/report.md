# Implementation report: schema-machine-plan

Base: `a1805af10e1013460b5c0891f6a5ec7373049cc8` (AKROGON_BASE). Head: `5044afbbd` on `schema-machine-plan`.

Mode: delegated (`implement: subagents`), 4 waves, 6 units, one worker worktree each under `issues/worktrees/schema-machine-plan-u<N>`, all removed.

## What landed

| Commit | Unit | Content |
|---|---|---|
| `b60cb1e33` | U1 | `_shared/libraries/schema-plan/{index.js,schema-plan.md,schema-plan.test.ts}` — CJS shared reader, `parseSchemaPlan` → `{plan}|{error}` (`SCHEMA_PLAN_MISSING/PARSE/VERSION_UNKNOWN/SCOPE_UNKNOWN/INVALID`). |
| `4c4ed6603` | U2 | Kit template + 3 planning subroutines emit one `<!-- schema-plan:v1 -->` marked JSON plan; versions bumped. |
| `e967e66f0` | U3 | `inject-schema-facts.ts` injector (route→{route,template,graph,token_values,required_relationships}); `compute-batch-assignments.md` Step 2.2 + `SCHEMA_FACTS_MISSING` HALT; `batch-lane.ts` repair joins manifest `schema_facts`, refuses `SCHEMA_*` repairs without facts. Tests: `inject-schema-facts.test.ts` + 3 cases in `batch-lane-fixtures.test.ts`. |
| `fedcabe42` | U4 | `verify-schema-conformance.js` consumes the marked plan via the reader: `SCHEMA_PLANNED_ROUTE_MISSING`/`SCHEMA_PLANNED_CONTENT_MISSING` blocking, ID/token checks bound to plan relationships/tokens, noindex skip only for unplanned routes, `SCHEMA_REVIEW:DOUBLE_JSONLD`/`GRAPH_PACKAGING` non-blocking with content still verified. All fixtures migrated to `.md` + marked plans; new negative cases. |
| `9f2382e23` | U5 | `schema-graph-rendering.md` renders from `work.items[].schema_facts` only; `dev-assemble-batch/SKILL.md` names the input + `SCHEMA_FACTS_MISSING` reply; `page-assembly-finalize.md` Step 9 runs the verifier on `dist_root` (grep deleted), `dist_root` optional input added, version 1.2.0. |
| `2c4ff9996` | U6 | `schema-spine.test.ts` (25 tests) + `fixtures/schema-spine/` (stages.json, family seeds, minimal Astro fixture-site, capture.ts driver, 4 recordings + meta). |
| `5044afbbd` | A | Trailer-only commit citing the 25 replaced schema-conformance fixture paths (Test-Change rule; allowed exception). |

## Real captures (D10, criterion 3)

Four real `claude -p` skill sessions via `launchSkillSession` (`skipPermissions:false` → `--allowedTools Skill`), model sonnet/high, cwd the trusted consumer `.temp/proof-34b/consumer` rebuilt from this worktree's `.claude` (run-batch-lane-trace consumer pattern):

- producer-local `6e66e131` → `scope: local`, 4 routes (recaptured after first run left `[site-url]` unresolved — in-branch fix: stamping instruction added, re-recorded per contract).
- producer-national `6dcdead4` → `scope: national`, 4 routes.
- producer-ecommerce `e84aac19` → `scope: ecommerce`, 4 routes.
- worker `2dc261a7` → `dev-assemble-batch` on a `batch-lane create` handoff carrying injected `schema_facts`; wrote 4 pages, one bound `@graph` each.

Each recording carries `meta.json` {source, framework_revision, date, model, capture_command}. A `skipped_phases` patch on the worker handoff is documented in `capture.ts` (direct-mode seam). Wall time: capture run ~55 min inside the worker.

## Proof vs done-criteria

1. Spine in blocking selftest: `bun run hooks:selftest` → 2304 pass / 0 fail / 156 files (~102 s, wall). `schema-spine.test.ts` 25/25 covers recorded producer → reader → injection → recorded worker → real `astro build` → `.build-published.json` → finalize Step 9 verifier → repair dispatch. Finalize `src/pages` grep removed (fedcabe+9f2382 diffs).
2. Negatives red + named: `SCHEMA_PLANNED_ROUTE_MISSING`, relationship removal names route+edge, unit `schema_facts` drop → `SCHEMA_FACTS_MISSING` at dispatch, noindex planned route still checked — all asserted in the spine matrix.
3. Three producers ran for real; saved `.md` parse through the shared reader (reader stage asserts all three); meta.json carries provenance.
4. `no-marker` fixture → `SCHEMA_PLAN_MISSING` naming migration/new producer revision; unmarked fenced blocks never read (reader tests 17/17).
5. Every batch handoff carries `work.items[].schema_facts` (creation + repair asserted); `fitSlot` counts the full injected render (no code change needed — verified by emitted handoff test). Missing binding → named HALT.
6. `SCHEMA_MISSING_ID`/`SCHEMA_DANGLING_ID`/`SCHEMA_RESIDUAL_TOKEN` bound to plan ids/relationships/tokens; unresolved required token fails; double-JSON-LD/bound-`@graph` → `SCHEMA_REVIEW:*`, exit 0, content still verified.
7. Verifier failure → `gate-repairs emit` → `batch-lane repair` handoff carrying the route's `schema_facts` (asserted); finalize never writes a graph (Step 9 runs the verifier only).

## Commands run (A, final lane)

- `bun run hooks:parity` — 23 pass / 0 fail.
- `bun run contracts:verify` — `contracts: ok` (two pre-existing warnings in `test-audit-backlink-portfolio`, base-identical).
- `bun run hooks:selftest` — 2304 pass / 0 fail, ~102 s (wall).
- `bun ./verify-schema-conformance.js --self-test` and `node … --self-test` — PASS (17 fixture cases).
- `test_changed` (`bun run hooks:parity && bun run contracts:verify`) — green after every pick.

`merge_checks` (`bun run framework:verify`) not run — reserved to merge per config; not named by a done-criterion.

## Known limitations

- Repair-dispatch stage asserts the emitted repair handoff only; the repair worker's output is not replayed (per spine table).
- `SCHEMA_WRONG_SCOPE` now means: a plan-named `@id` whose `@type` isn't declared by its bound template (plan schema has no `forbiddenTypes`).
- `facts.json` needs a `routes` entry per planned route (even `{}`) for `SCHEMA_FACTS_MISSING` to name it.
- Leaf depends on `dist-root-binding` for `inputs.dist_root` semantics; required machinery (`dist-dir.js`, `.build-published.json`/`.build-origin.json` via `pattern-build-origin.cjs`) already exists on this base and is exercised by the spine.

## Lessons

Nothing new to record — no novel mechanism surfaced (the one in-branch fix was a producer recapture, already covered by the re-record contract).

## Check.fix repair (2026-10-08, review B F1/F3 handed to A; F2 already repaired by B)

Before: `a3a228523` (B's F2 repair). After: `744dbb6f8` on `schema-machine-plan`.

| Lane commit | Content |
|---|---|
| `80e307582` | F1 graph-authored templates (reader derives requirements, rejects descriptor keys), injector emits the entity array, worker doc tells the literal truth, verifier resolves `@id` patterns; F3 finalize Step 9 defers to the post-build-gate `schema-conformance` gate, gates description corrected; producer specs + kit template graph-only (subroutines 1.0.2, kit 2.2.0, finalize 1.2.1); all verifier fixtures rewritten. |
| `e1e48c68f` | Spine drives the configured gate (no ad-hoc CLI, no prose-substring test) + live gate-failure → emit → repair test; `capture.ts` parse-guard; stages.json; provisional facts tokens. |
| `1406d13b6` | facts.json reconciled with the fresh local plan (`hh:mm`, service blurb). |
| `744dbb6f8` | Fresh captures of all four model stages + F1 fidelity test (built `@graph` deep-equals injected `schema_facts.graph`). |

Fresh captures (guard passing, docs 2.2.0/1.0.2 verified in transcripts): producer-local `73db6f23` 06:59Z, producer-national `ebd0b325` 07:06Z, producer-ecommerce `6918c201` 07:16Z (all at `28547b2fe`), worker `5ec248f8` 07:23Z (at `21849a6cb`). Producer wall ~7/8/9 min, worker ~7 min. One earlier capture round recorded stale foreign-docs output (shared consumer rebuilt by a sibling lane mid-run) and was discarded; the `capture.ts` guard now fails such runs loudly.

Execution note: delegation failed twice (both subagents ended in ~90s with zero tool calls, a systematic harness failure, not a result), so A executed brief-r2 inline in the retained `schema-machine-plan-r1` worktree and cherry-picked the four commits onto the lane. Plan `check.fix notes` record the D2/D8 refinements.

Fidelity red/green: tampering one built entity (`bogusComposed: true`) fails `every built page @graph equals its injected schema_facts.graph` with `/ entity https://spine.example.com/#organization` + the diff; byte-identical restore returns green.

Lane proof after landing (all on `744dbb6f8`): touched 4 files 70 pass / 0 fail; verifier `--self-test` PASS under bun and node; `hooks:parity` 23/0; `contracts:verify` ok (same two pre-existing backlink-portfolio warnings as base); `hooks:selftest` 2306 pass / 0 fail, 156 files, ~101 s wall. `merge_checks` not run (reserved to merge; no done-criterion needs a whole run).

Known limitations added: the recorded HOME graph uses one `[HH:MM]` token for both opens and closes (copied from the kit example), so fixture facts resolve both to `08:00` — presence-checked only, no time semantics asserted. `family/facts.json` keeps a few unused keys (`opens`/`closes`, `page-name`, `service-description`) from the descriptor era; harmless.

## Check.fix repair 2 (2026-10-08, review B F4 handed to A; F5 repaired by B)

Before: `95a97f3b0` (B's F5 repair). After: `a924f8fac` on `schema-machine-plan`.

| Lane commit | Content |
|---|---|
| `347afdf4d` | Producer examples use distinct `[Opens]`/`[Closes]` (kit 2.2.1, local subroutine 1.0.3) with a normative distinct-tokens clause; collapsed `hh:mm` fixture fact removed; new spine test pins built HOME hours to the supplied business hours (red on old recordings: built closes 08:00 vs supplied 18:00). |
| `a924f8fac` | Fresh captures of all four model stages; worker emits opens 08:00 / closes 18:00 verbatim; hours test green. F5's stable `negative/unresolved-hours.md` fixture and both F5 tests untouched and passing. |

Fresh captures (guard passing, docs 2.2.1/1.0.3 verified): producer-local `16c5a3c2` 07:56Z, producer-national `8ac6581f` 08:04Z, producer-ecommerce `94830ce7` 08:13Z, worker `d45b433e` 08:18Z (all at `347afdf4d`). Wall ~7/8/9/5 min. All four re-recorded because the kit template is shared; national/ecommerce contain no hours tokens and replay reader-only, but their prompt input changed.

Execution note: A repaired inline on the lane (delegation failed systematically in the prior round; no worker worktrees used). No facts reconcile was needed beyond the `hh:mm` removal — the fresh local plan's bound-graph tokens are all covered.

Lane proof on `a924f8fac`: touched 4 files 73 pass / 0 fail; verifier `--self-test` PASS under bun and node; `hooks:parity` 23/0; `contracts:verify` ok; `hooks:selftest` 2309 pass / 0 fail, 156 files, ~99 s wall. `merge_checks` not run (reserved to merge).

Known limitations now: none new. The prior `hh:mm` limitation is resolved and its sentence above is superseded. Unused `family/facts.json` keys (`page-name`, `service-description`, `current-url`) remain; harmless.

## Check.fix repair 3 (2026-10-08, merge-requested F6)

Merge rebased the leaf onto `origin/main` at `b2a54c4` (resolved head `0057a5d28`) and selftest failed with 5 `GATE_RECEIPT_UNBOUND` errors: the merged gate-receipt boundary requires repairs files under a handoff-bound run dir. After fixing placement, the spine cases surfaced the merged log-facts boundary (unparseable gate log). Before: `0057a5d28`. After: `631d8d043` (one commit, two test files, no production code, no re-record: no prompt/fact-shape change).

Lane proof on `631d8d043`: targeted batch-lane + spine files 48/0; `hooks:parity` 23/0; `contracts:verify` ok; `hooks:selftest` 2535 pass / 2 todo / 0 fail, 177 files, ~103 s wall. `merge_checks` not run (merge slot owns the rerun).
