# brief-4: homepage-chain spine steps

Worktree: /home/ivan/.akrogon/worktrees/framework/homepage-chain-recording-u5
Leaf branch base: homepage-chain-recording @ e2297f029

## 1. Goal

Plan D9-D14/U5: wire the homepage-chain steps into the fixture-network spine runner, add the phases negative test, update README/blueprint/index rows.

## 2. Numbered acceptance criteria

1. `run-fixture-network.ts` `buildSteps()` lists five `chain-*` steps after `network-rendered-review` in this order, each `group: 'design'`, `network: 'homepage-chain-2026-q4'`:
   - `chain-per-site-display-copy` model/recorded
   - `chain-network-design-plan` model/recorded
   - `chain-per-site-homepage-design` model/recorded
   - `chain-per-site-homepage-render` script/real
   - `chain-network-variety-review` model/recorded
   The committed test `.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts` passes unchanged.
2. Each chain step's `run()` seeds `ctx.runRoot/networks/homepage-chain-2026-q4/` with control/00-network/sites from the committed `homepage-chain/seed/` + `planted/` + `recordings/` inputs, then executes per plan D9 (display-copy copy + write-output-record; design-prep + network-plan + design step writes + record-design-step; instantiate planted; run-sites build/upgrade with real `renderer-upgrade.json`; prepare-rendered-review with `SATELLITE_REVIEW_CAPTURE_STUB: '1'` + verify).
3. Steps tolerate a missing `recordings/` tree: `run()` skips with a `continue`/skip note (same idiom as `spine-model`'s `if (!existsSync(sitesDir)) continue`) so the suite stays green before the paid run lands recordings. Do NOT filter them out of `buildSteps()` — the spine test asserts their presence.
4. `compareRuns` gains a `relSet` parameter scoped to `seo/satellite-network/<NETWORK_ID>` for the main fixture path so the second network's outputs never enter the byte-compare (D9). `copySiteTree` may need to follow into the consumer `.spec` state — keep changes minimal.
5. `test/phases-run-fixture-network.test.ts` gains one assertion: `runPhases('design')` (or the per-phase helper shape the file uses) includes the `chain-*` steps. The committed test file's other assertions unchanged.
6. Fixture README + `docs/reference-index.md` + blueprint `satellite-network-v2.md`: add the homepage-chain rows/lines per plan D10-D12 (recordings tree entry, run command, chain-* step ids, planted-pair rule, capture command pointer, USD-15 note).

## 3. Read-first list

- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — `FIXTURE_DIR`, `buildSteps`, `exec*` helpers, `compareRuns`, `stepById` wiring, `copySiteTree`, `resolveRecording`.
- `.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts` — locked expectations.
- `.claude/workspaces/seo/satellite-network/test/phases-run-fixture-network.test.ts` — phase-mapper test shape.
- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/{seed,planted}/` — landed inputs.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`, `test/phases-run-fixture-network.test.ts`, `test/fixture-network/README.md`, `docs/reference-index.md`, `.claude/workspaces/seo/satellite-network/blueprints/satellite-network-v2.md`.

Consumed: seed + planted trees (landed). `recordings/` may not exist yet — the skip rule (criterion 3) covers that; do NOT create placeholder recordings.

## 5. Do-not, reasons and exceptions

- Do not edit `homepage-chain-spine.test.ts` — planned test, mismatch return instead.
- Do not let chain artifacts pollute `compareRuns` of the main network — the relSet scope is the point.
- Do not run `run-sites` chain build against the consumer's own network id — it is a second `NETWORK_ID` constant (`homepage-chain-2026-q4`) on the same runRoot.
- Keep the spine's `exec*` function reuse: new `execChain*` functions only where the chain semantics differ (e.g. `execChainBuild` = `run-sites --upgrade` over both sites; reuse `execBuild`'s `writeAuditEvidence`+`SATELLITE_REVIEW_CAPTURE_STUB` wiring by passing the chain paths).
- Do not commit `.temp` artifacts.

## 6. Ordered steps

1. `buildSteps()` + step records + `run()` seeding per D9.
2. `compareRuns` relSet + phases test assertion.
3. README/blueprint/index rows.
4. Run both spine tests + the full suite (`bun run test:satellite-fixture-network`) — chain steps must skip cleanly without recordings.

Advisory: ~250 added lines, under 40 turns.

## 7. Commands

- `bun test ./.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts`
- `bun test ./.claude/workspaces/seo/satellite-network/test/phases-run-fixture-network.test.ts`
- `bun run test:satellite-fixture-network`

Keep output via `akrogon run-check --name spine -- <cmd>`; cite `check spine: <exit> <path>` lines.

## 8. Done-when, evidence and report

Spine tests green, suite green with chain steps skipping on absent recordings, docs rows committed. Commit `feat(homepage-chain-recording): homepage-chain spine steps` on detached HEAD.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
