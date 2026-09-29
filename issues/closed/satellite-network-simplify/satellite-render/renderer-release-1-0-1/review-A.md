# Review A: renderer-release-1-0-1

- Base: `dfaefb46b201595bb2f136ed9a938b83f65d3175`
- Reviewed head: `041b07d3b196c95a95d59f6e9ab7233aed1a15d8` (lane commits `2de8a2125`, `613c30af4`, `4ef7479b4`, `041b07d3b`)
- Verdict: **nits**

## Verdict reasoning

All six acceptance criteria verified on the review machine. Two blocking
commands fail on legs whose inputs this diff does not touch; both
reproduced here and proven pre-existing (see N1/N2). No Fix findings.

## Verified evidence (run by this seat at reviewed head)

- AC1/D1/D3: `RENDERER_VERSION` = `1.0.1` in `scripts/render-sites.ts:63`,
  `renderer_version` = `1.0.1` in `modules.json`. `renderers/1.0.1/`
  holds `render.js`, `modules.json`, `closure.json`, `runtimes.json`
  (bun 1.4.2, running Bun is 1.4.2) and 9 asset files. Independent
  closure check: every listed file exists, all sha256 match, disk file
  list equals the closure list.
- AC2/D4: `test/render-frozen-tight-list.test.ts` spawns the frozen
  `renderers/1.0.1/render.js` against a real fixture site with a tight
  list, asserts no `<p[\s>]` inside `<li>` spans and balanced
  `<p>`/`</p>` counts — run standalone: 1 pass, 10 expects. Bundle
  carries the tight-list fix (`tokens[i].hidden = true` at line 14540;
  1.0.0's bundle lacks the same wrapping).
- AC3: `git diff --exit-code` on `renderers/1.0.0` and
  `renderer-expectations/1.0.0.json` exits 0; old-pin and removed-module
  scenarios both `[PASS]` (rerun here).
- AC4/D8: `run-render-sites.test.ts` now parses the fresh
  `build-record.json` and asserts `renderer_version === "1.0.1"`;
  upgrade intent asserts `to_version=1.0.1` and post-upgrade record
  `1.0.1`; mismatch halts assert both `0.9.0` and `1.0.1`.
- AC5/D5/D6: move-list all updated; stay-list untouched — remaining
  `1.0.0` literals are `_schema_version`, skill contract versions
  (`SKILL.md`, `run.md`), `record-expectations.ts` old-version
  injections, and `variant-assignment.test.ts` parse-only halt cases
  (halt before table load), which exceed D6's one-case minimum without
  violating it.
- AC6: rerun here — `test:render-satellite` 32 pass / 0 fail / 217
  expects (includes the new frozen test); `skills:typecheck` and
  `hooks:typecheck` exit 0; `test:renderer-colour` both PASS;
  `test:satellite-fixture-network` all PASS; `test:audit-satellite-network`
  exit 0, 116 PASS including `cross-leaf enum inventory` + synthetic
  discovery. The D7 inventory entry's path exists on disk and its enum
  matches the schema bytes.
- 1.0.1 reproduction: since the default runner fail-fasts on 1.0.0
  (N1), this seat replicated `verifyVersion` for 1.0.1 alone — all four
  fixture sites reproduce the recorded `dist_tree_hash`,
  `tokens_sha256`, `manifest_sha256` in `1.0.1.json`.

## Docs surface

`docs/reference-index.md`, `SKILL.md`, `kit/quickref.md`,
`subroutines/phases/run.md` contain no current-version literal — only
halt-code names, unchanged. No documented behavior changed; one line
recorded per skill convention. No `AREA.md` files in the diff.

## Findings

### N1 — `test:renderer-expectations` default leg fails on drifted 1.0.0

`[FAIL] expectation mismatch 1.0.0 site-1` reproduced at reviewed head
with the exact `got` hashes the report recorded at base. Every input to
`verifyVersion(1.0.0)` — the frozen bundle, `1.0.0.json`,
`fixture-ctx.ts`, `run-fixture-network.ts` — is untouched by this diff
(`run-fixture-network.ts` last changed at `056970acd`/`8169915b9`,
after 1.0.0 was recorded at `0f722250f`). Identical inputs produce the
identical failure; drift repair is forbidden here (Q43 no-edit on
frozen dirs) and belongs to the fixture-drift owner. Fail-fast ordering
also masks 1.0.1 in the default run; covered by direct verification
above and recorded as a lesson.

### N2 — `framework:verify` lint leg red at baseline

`bun run lint` emits 10 errors, all in
`.claude/hooks/infrastructure/**` and `integrations/verify.ts` — none
in this diff's touched files (which lint clean). Reproduced here; same
pre-existing leg the render-tight-lists leaf recorded at its base.

### N3 — new test file absent from `skills:typecheck` enumeration

`render-frozen-tight-list.test.ts` is not in the `package.json`
`skills:typecheck` file list while every sibling test file is. The file
is type-clean (standalone `tsc` per report) and runs under `bun test`,
so this is a coverage gap, not a defect. Future edit should append the
path.

## Disposition

No `check.fix` required. Recorded lesson:
`learnings/history/2026-09-28-fail-fast-sorted-versions-mask-later.md`
plus one line in `learnings/LESSONS.md` (left uncommitted for the
operator).

## Merge pass (slot A)

- Remote fetch: `origin/main` = `dfaefb46b201595bb2f136ed9a938b83f65d3175` = base; no rebase needed (already on top). `AKROGON_BASE` refreshed: unchanged.
- No conflicts, no commits needed (worktree clean).
- Checks at head `041b07d3b196c95a95d59f6e9ab7233aed1a15d8`:
  - `parity` (`bun run hooks:parity`): 17 pass, 0 fail.
  - `contracts` (`bun run contracts:verify`): `contracts: ok` (pre-existing warns in backlink-portfolio docs only).
  - `test` (parity + contracts): both legs green above.
  - `test_changed` (AKROGON_BASE guard + parity + contracts): green.
  - `selftest` (`bun run hooks:selftest`): 1895 pass, 0 fail, 123 files.
