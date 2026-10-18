# Repair brief U3 (M4): re-probe the site-nav layout seed offset

Worktree: `/home/ivan/.akrogon/worktrees/framework/frozen-assignment-u3` (detached HEAD at the leaf tip; install deps first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`).

## 1. Goal

Repair merge-rejection M4 from review-B (`2026-10-18 solo merge attempt 9ecc0a2c`): `bun test ./.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts` fails — the child runner `site-nav-e2e-run.ts` throws `ASSERT cap.header_1440:site-1: {"rows":1,"overflow_px":2}` at stage 6, so the parent reports `runner produced no result.json`.

Root cause: two stacked changes. This leaf's frozen labels reseeded the run's sitemap/persona draws (offset was retuned to 246 for the labeled hash), and main's rebased renderer/header code changed row capacities — site-1's `brand-center` header now overruns by 2px even though its nav fits on one row. The offset is a pure seed: it only feeds `configHash`, re-rolling which sitemap/persona each site draws. A different value gives site-1 (and every other site) a root count/persona font its row can hold again. Precedent: `git show 043083bbe` (same retune 175→101 on a prior merge red).

Fix: re-probe `config.layout_variance_seed_offset` (currently 246, `site-nav-e2e-run.ts:102`) until the real captured header measure passes for all ten sites, keeping every other stage and assertion untouched.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts` exits 0 — the runner completes every stage including `cap.header_1440`/`cap.header_1024`/`cap.overflow_x`/`cap.scrolled`/interaction asserts for all ten sites and the two named negatives.
2. The only content change is the numeric `layout_variance_seed_offset` value (plus the adjacent explanatory comment naming the new value's root counts, matching existing comment style). The 22-char labels, variant map, EXPECTED_MIX, and all check assertions stay byte-identical.
3. The chosen offset leaves every site within its header capacity: shared-row variants (site-6 nav-minimal, site-7 brand-left) ≤4 section roots; own-row layouts (brand-center column and pinned-bar nav rows) ≤6 roots; site-8's wider persona font caps at 5 — verify against the measured render, not just counts, since the failure was 2px (font width matters).

## 3. Read-first list

- `.claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts` — the file under change; offset at ~line 97-102 with the capacity comment; `sectionRoots` usage; stage-6 capture and `cap.header_*` asserts (~line 690).
- `.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts` — the parent test that spawns the runner.
- `.claude/skills/_shared/libraries/chrome-copy.ts` — `sectionRoots` (what counts as a nav root).
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts` — `buildFixtureSites`/`activateRunRoot` pattern for building a probe root.
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — `execNetworkInit`/`execProviderBuild`/`execPoolBuild`/`execNetworkPlan` exports (the upstream chain the runner drives).
- `git show 043083bbe` — the identical repair on main.
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

Owned path: `.claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts` only.

Probe approach (your choice of iteration speed):

- Cheap screen per candidate: temp script under `$TMPDIR` that builds the run root exactly as the runner does (same config mutation: extra sites, package.size=10, site_type_distribution, `layout_variance_seed_offset=<candidate>`), runs init/providers/pools/plan, then prints each site's `sectionRoots(sitemap.pages, site_type)` count + persona font. Root counts are necessary but NOT sufficient (site-1 failed on 2px of label width); use the screen to shortlist, then confirm with the real run.
- Authoritative probe: run the real runner `bun .claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts <tmpRoot>` (or the test command in section 7) on the shortlisted candidate(s).

Candidates: try offsets systematically (e.g. 200–280 by 1, or spread the field) until one passes; do not hand-pick the first non-red count — the header measure is the arbiter.

## 5. Do-not, reasons and exceptions

- Do NOT touch `fixture-network` control config, observations, any other test file, the renderer, or assertions/expectations — the offset is a test-side seed input owned by this unit. Exception: none.
- Do NOT change nav label lengths, the variant map, header behaviour mix, or any `check(...)` — the zero-overflow criterion is the point.
- Do NOT commit probe scripts or run outputs — temp files live under `$TMPDIR` and are deleted.
- Mismatch rule: if NO offset satisfies all ten sites' captured measurements, or the runner has a defect independent of the seed (e.g. main's header code broke the measure itself), return a mismatch with the probe table (offset → per-site root counts + failure) instead of weakening assertions.
- Do not stop processes by command-line pattern; report stuck runs.
- Restated: one number + its comment change in one file; the real capture decides; mismatch beats scope creep.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree. (criterion 1)
2. Read the read-first list; write the cheap screen script; collect root-count data for a batch of candidate offsets. (criterion 3)
3. Run the real runner on the best candidate(s); iterate until green. (criterion 1)
4. Update the offset value and the adjacent comment to the new counts; verify the final diff is only the offset + comment. (criterion 2)
5. Final reproducer run through `akrogon run-check` (section 7) green. (criterion 1)
6. Commit with the required trailer. (all)

Advisory size: 1 file, ~2 lines; under ~30 turns dominated by probe runs.

## 7. Commands

Targeted reproducer (cite the printed `check <label>: <exit> <path>` line):

`akrogon run-check --name 'site-nav-e2e' -- bun test ./.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts`

Intermediate real-runner invocations during probing also go through `akrogon run-check --name 'site-nav-probe-<offset>' -- bun .claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts <tmpRoot>`.

No `akrogon verify`, no full suite. A runs those.

## 8. Done-when, evidence and report

Done when the targeted test exits 0 on the committed offset, the diff is one numeric value + comment, and the commit lands in your worktree.

Commit message ends with a `Test-Change:` trailer in the final block:
`Test-Change: .claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts check.fix M4 (merge red 9ecc0a2c: cap.header_1440:site-1 overflow_px=2); layout_variance_seed_offset retuned 246-><N> under the labeled-hash draws so each site's row fits, no assertion changed`

Report the four lines verbatim plus the check line(s) you cited:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
