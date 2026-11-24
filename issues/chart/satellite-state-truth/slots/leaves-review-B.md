# Leaf review: slot B

Code read at HEAD cd021adb3d, 2026-11-23. No tests run. `sources`, `readiness.yaml`: no disagreement.

## LR1. `framework:verify:cheap` does not run the cases four criteria cite it for

`package.json` `framework:verify:cheap` holds typechecks, `contracts:verify`, `test:satellite-fixture-network` and no `hooks:selftest` (that sits in `framework:verify:core`) and no `replay:satellite-update`.

- `worker-file-read-scope` 3: business-read, client-voice and write-lane are hook tests.
- `one-build-freshness-rule` 4: review-spine is a hook test, update-replay is `replay:satellite-update`.
- `unit-complete-by-own-content` 5 and `build-record-no-clock` 3: the unit-outcome and review-record cases are hook tests.

Consequence: the proof passes while the cases never ran. Name the script that runs them.

## LR2. `one-build-freshness-rule` criterion 3 cannot pass as written

- `resolve-gate.ts` refuses `overall_status !== 'pass'` (`SATELLITE_APPROVAL_BLOCKED`) before it calls `assertReviewedBuilds`. In "the stale case of criterion 1" readiness is `blocked`, so approval never reaches `SATELLITE_APPROVAL_BUILD_INPUTS_STALE`. The approval case needs an input changed after a passing comparison.
- `SATELLITE_APPROVAL_DIST_STALE` fires on a dist change, not an input change. It needs its own case.
- The proof "no dist-hash comparison left in the three callers" contradicts the design ("`distMatches` is `record.dist_tree_hash === distHash` at each caller") and approval's audited-hash comparison, which stay. Say "no inline parse, dist tree hashing or `staleBuildInputs` call".

## LR3. `blocked-by`: two leaves edit the same lines

`build-record-no-clock` drops `built_at` from "test literals". `one-build-freshness-rule` owns the seed helpers. `run-fixtures.ts` (4 hits), `render-fixture-run.ts` (4) and `rendered-pairs-test.ts` (1) carry `built_at` literals inside those seeds, and both leaves edit `build-record.ts`. This is separate from C's dissent. Consequence: in parallel, the second merge conflicts and pays a repair round. `one-build-freshness-rule` needs `blocked-by: [build-record-no-clock]`. `rendered-pairs-test.ts` lives in `workspaces/seo/satellite-network/test/fixture-network/phases/`.

## LR4. `finalize-no-clock` criterion 2 and `unit-complete-by-own-content` criterion 4 collide

Criterion 2 edits "one site's page" between two finalize runs. After `unit-complete-by-own-content` lands, finalize halts `EVIDENCE_UNSTAMPED` on a page whose body no longer matches its stamp. Consequence: whichever leaf lands second breaks the other's proof. Criterion 2 must say the page is re-assembled through `assemble-page.ts`. Also "only that site's three files change" reads as all three change, and `refusals.json` changes only when refusals do. Say "no other site's files or hash change".

## LR5. `unit-complete-by-own-content` criterion 1: "naming the unit" is outside ownership

`batch-lane.ts` sync prints one `<count> <status>` line per status and patches the manifest row. It names no unit, and `batch-lane.ts` is not an owned surface. Say the manifest row reads `pending`, or add `batch-lane.ts`.

## LR6. `unit-complete-by-own-content`: brief drifts from `## Taken`, and two preconditions lack `Open for the plan:`

- Drift: the brief and owned surfaces drop Taken's "seeds with dummy satellite evidence seed a computed valid file" and the `rendered-review` rule. Criterion 5 says "pass unchanged", which contradicts changed seeds. The plan needs the seed list.
- Return shape: `verify-network.ts` `checkPage` emits five codes (`evidence_missing`, `evidence_slug_mismatch`, `generation_missing`, `body_hash_mismatch`, `anchor_judgment_body_mismatch`), each with its own remedy in `finding-records.ts`. Finalize sorts failures into `missingDrafts`, `assembleCommands` and `rewriteUnits`. `checkPage` runs no schema check today, so a schema failure has no finding code. Open: the shared function returns which check failed, and where a schema failure lands.
- Finalize's walk: `readdirSync(evidenceDir)` is flat and takes the slug from the file name. It holds no manifest unit and skips `evidence/<parent>/` folders (present in `unit-outcome/rendered-review`). Open: what finalize passes as unit slug and page path, and whether nested slugs stay unchecked there.

## LR7. `worker-file-read-scope`: "bound" omits `agent_id`

`pretool-agent.ts` excludes the main session in `main` (`if (data.agentId === null) exitAllow()`), not in `runningDispatches`. The design's definition ("`session_id` present and at least one running dispatch") binds the main session whenever a dispatch is unclaimed. Add "`agent_id` present" and test the main session beside a running dispatch.

The fallback in `runningDispatches` also returns every unclaimed dispatch of the session. A dispatch gets its `agent_id` only at PostToolUse Skill or stop time. So a non-skill Agent subagent beside a running worker, and every later subagent after a worker that died without completing, is bound. The "callers that must stay unchanged" list covers only "no running skill dispatch". Missing `Open for the plan:`: stale and concurrent dispatches.

## LR8. `worker-file-read-scope`: `scratchpad_dir` on Read, Grep and Glob payloads is unchecked

Only `hooks/index.ts` (Write, Edit) parses it. Criterion 2 uses synthetic payloads and passes either way. Open: behavior when the field is absent.
