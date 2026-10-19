# Implementation report: neutral-identities

## Outcome

Both units implemented and every offline proof green on `fd7f11623`. Criteria 3–4 carry no live proof: operator decision O1 (2026-10-18) rules out live runs for this leaf and accepts the missing proof as-is, recorded in `plan.md` Implementation notes. The handoff is review of the data diff plus the operator's acceptance.

## Branch

- Base: `e074c1a1a` (origin/main after two rebases this pass; both clean)
- Head: `fd7f11623`, four commits: `eb7632a9c` planned tests, `30ca11eaf` u1 bookstore fixture, `ca9171533` seed-test correction (`Test-Change` trailer), `fd7f11623` u2 neutral rewrite.

## Changed files and reasons

- `.claude/skills/arch-define-entity/data/editorial-identities.json` — 14 records re-prosed niche-neutrally (ed-01,02,05,06,07,08,09,10,12,13,15,17,18,20); 6 already neutral. IDs, order, `_schema_version` untouched.
- `.claude/skills/arch-define-entity/data/archetypes.json` — the 4 warm cells: "help a homeowner understand" → "help a reader understand". No other key.
- `.claude/workspaces/seo/satellite-network/test/fixture-network-bookstore/` — synthetic fixture root: README label; config `fixture-network-bookstore-2026-q1` (independent bookstores, Portland OR + Eugene OR, 4 sites); 8 fictional Portland bookstores + matching operator ranking; pool observations (26 stems, 6 QA topics, 78 questions, 73 slugs in the 8 drawn-cell groups, 40/30 geo entries on `portland-or`/`eugene-or`, 31 page records, 200 citations, all `*.example`).
- `.claude/workspaces/seo/satellite-network/test/fixture-network-bookstore.test.ts` — seed check + draw pins; `--output-dir` correction at `ca9171533` after u1's mismatch (expected pools resolve under `dirname(outputDir)/00-network/pools`, matching the real consumer `run-fixture-network.ts:190`).

## Verification

| Criterion | Command | Head | Result |
|---|---|---|---|
| C1 same seed → same IDs/cells | `bun test .claude/workspaces/seo/satellite-network/test/fixture-network-bookstore.test.ts` | fd7f11623 | 2 pass — `check fixture-bookstore-tests: 0 …-1792348827977-2922525.log`; pins hold after the rewrite |
| C2 no trade framing | review of the data diff | fd7f11623 | prose-only diff, recorded above; judged by review per the brief |
| C3 bookstore replay niche-framed | — | — | accepted without proof under operator O1; offline boundary evidence: the seed test runs the real `buildProviders` (8 providers, client ranked first) and `poolsMain` (17 pool files + `citations.json`, `POOL_SMELL` clean) on the fixture, and `checkConfig` constraints (4 site types, ≥2 cities, industry ≠ hvac) hold by construction |
| C4 plumbing replay still fits | — | — | accepted without proof under operator O1; the pins test covers the identical-selection half, and `arch-define-entity` suite is green on the rewritten data |
| C5 frozen personas unchanged | `git diff --name-only origin/main...HEAD -- '**/persona.json'` empty | fd7f11623 | `check frozen-personas-unchanged: 0 …-1792348828106-2922707.log` |
| checks | `akrogon verify` | fd7f11623 | `verify leaf fd7f11623…: green` (`check-cheap-1792348862789-2924538.log`); also `check arch-define-entity: 0 …-1792348817879-2911750.log` (27 pass) |

## Live-run attempts (stopped by operator)

- `c3-bookstore-replay` runs `e698e598` (first pass) and `ad3019d2` (this pass) stopped before receipt; `.temp` consumers deleted.
- `c4-plumbing-replay` exited 1 on a `head.tar` race with the parallel launch — never produced evidence; moot under O1 (`check-c4-plumbing-replay: 1 …-1792347570609-2358010.log`).

## Worker returns

- u1 `3317e43b8` (cherry-picked as `30ca11eaf`): fixture authored; returned a real mismatch on the planned test's `--output-dir`, resolved by A at `ca9171533`. Noted: slug pools cover only the 8 groups the drawn cells need — all this seed draws.
- u2 `ef127a591` (cherry-picked as `fd7f11623`): rewrite, both targeted runs green. Worker worktrees removed.

## Known limitations / unverified criteria

- C3, C4: no live run under O1; accepted by the operator. The fixture's end-to-end content behavior is unproven beyond the real builders.

## check.fix pass 2026-10-19 — F2 expectation correction

Handed to A by B: `site-draws-preview.test.ts` criterion 1 hashed freshly generated personas against the pre-rewrite baseline. Repair: re-recorded the four `*/01-persona/persona.json` hashes only (the files the prose rewrite legitimately changes); all other artifact hashes stay pinned. Correction committed `e119a6f1a` with `Test-Change` trailer citing brief criterion 1.

- Rejected run: `verify` on memberless head `358cddee9`, base `8b7e09439` — `check-verify-1792363915957-557436.log` (exit 1).
- Reproducing command: `bun test ./.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts` — red on `358cddee9` (`check f2-repro: 1 …-1792364013394-906524.log`, expected `6e6376…` received `79cdb6…` for site-1 persona).
- Rerun base `8b7e0943951e004fee6267595cab71469833ee27`, head `e119a6f1a5a325c8d0107eb706bc5a68650bd846`: `check f2-rerun: 0 …-1792364032020-929091.log` (6/6 pass), `check fixture-bookstore-tests: 0 …-1792364042844-930639.log`, `check frozen-personas-unchanged: 0 …-1792364042970-930857.log`, `verify leaf e119a6f1a…: green` (`check-cheap-1792364080743-931075.log`).

Refresh this pass: base `8b7e09439` → same (no move); prior reviewed base/head `e074c1a1a`/`fb8cb8a2f`, handed-off base/head `8b7e09439`/`e119a6f1a`.

## check.fix pass 2026-10-19 (2) — F5 pin-input correction

Handed to A by B: the seed test hashed the live plumbing fixture config, and main added `cf_hosting_pool` to it between `8b7e09439` and `3b9cd9595`, moving the config hash under the old pins. Repair: the seed test now draws over the leaf-committed bookstore config — a genuinely fixed input — with new pins; `poolsMain` is awaited so the test also holds once build-pools' `main` goes async. Base-side cross-check: identical tuples were produced by running the same draws on base `3b9cd9595` (old prose) with this config, so the pins remain the invariant reference and no ID/cell assertion was weakened. Committed `6d65772a8` with `Test-Change` trailer.

- Rejected run: `verify` on memberless head `f4939e336`, base `3b9cd9595` — `check-verify-1792375606916-989210.log` (exit 1); failure `fixture-network-bookstore > same seed and config select identical cells and identities` expected `pragmatic/warm ed-13 97a2689dddba96ea`, received `luxury/sharp ed-01 a2f449e142d645f7`.
- Reproducing command: `bun test ./.claude/workspaces/seo/satellite-network/test/fixture-network-bookstore.test.ts` (fails on the rejected head; B's log is the red reproducer on that head).
- Rerun base `3b9cd9595c1e83abdbcd8a9b455692eaa3a90cdb`, head `6d65772a8d2c82aacf2b5515ee2b3dba132f543a`: `check f5-rerun-rebased: 0 …-1792375726954-1375650.log`, `check frozen-personas-unchanged: 0 …-1792375728476-1379266.log`, `verify leaf 6d65772a8…: green` (`check-cheap-1792375764834-1379627.log`).

Refresh this pass: base `3b9cd9595` → same (no move); handed-off base/head `3b9cd9595`/`6d65772a8`.
