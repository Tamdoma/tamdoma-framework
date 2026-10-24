# Sub-brief U3: build-path call site (body-binding-floor)

## 1. Goal

`renderSites` in `dev-render-satellite` calls `assertBodyBindings(networkId, targets)` immediately after `targets` is computed — before `versionBySiteId`, renderer-upgrade ledger writes and `ensureNetworkAssignments` — so a stale body halts `network-build` before any write (plan D4). On halt, surface `RenderNetworkHalt('SATELLITE_BODY_BINDING_STALE', null, detail)` which prints `HALT SATELLITE_BODY_BINDING_STALE ...` (existing halt print shape; the `siteId` arg stays `null` because detail names all sites/pages). Docs name the code. Turns the planned stale-body e2e case green.

## 2. Acceptance criteria

1. `renderSites` calls `assertBodyBindings` for every resolved target set (frozen and `--dev-source` renders), before any site-render write.
2. `BodyBindingHalt` propagates to the halt path as `SATELLITE_BODY_BINDING_STALE` with detail `site=<id> page=<slug> detail=<why> ... rebind=content-review`.
3. Planned e2e case green: `--rerender --stale-body site-1:home` → first render ok, second exits `SATELLITE_BODY_BINDING_STALE` naming `site=site-1`, `page=home`, `content-review`, `treeAfterHalt === treeBeforeHalt`.
4. Docs: `.claude/skills/dev-render-satellite/SKILL.md` halt list and `kit/quickref.md` halt line name `SATELLITE_BODY_BINDING_STALE` (one line each, matching existing style; fix = re-enter `content-review`).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `renderSites`, `targets` resolution, `versionBySiteId`, existing `RenderNetworkHalt` usage and halt handling.
- `.claude/workspaces/seo/satellite-network/lib/body-binding.ts` — `assertBodyBindings`, `BodyBindingHalt` (on your base commit; landed by U2).
- `.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` — the new stale-body case (already written; run it).
- `.claude/skills/dev-render-satellite/test/render-fixture-run.ts` + `fixture-ctx.ts` — `--stale-body` flag and body synthesis already landed; read to understand what `site-1:home` edits.
- `.claude/skills/dev-render-satellite/SKILL.md` and `kit/quickref.md` — halt-code list format.

## 4. Change list and interfaces

Owned paths: `.claude/skills/dev-render-satellite/scripts/render-sites.ts`, `.claude/skills/dev-render-satellite/SKILL.md`, `.claude/skills/dev-render-satellite/kit/quickref.md`.

- Import `assertBodyBindings`/`BodyBindingHalt` from the workspace lib (check how render-sites.ts already imports workspace libs, e.g. `update-cycle`, and mirror — path or package-style as established).
- Place the call right after `targets` resolves, before `versionBySiteId`.
- Map `BodyBindingHalt` to `RenderNetworkHalt(code, null, err.message-or-pairs-detail)`; keep other errors' handling untouched.

Depends on: U2's module (on your base commit). Consumed by: nothing else in this leaf.

## 5. Do-not, reasons and exceptions

- Do not touch tests, fixtures or `render-fixture-run.ts` — already committed by A; if a planned test stays red once the call is right, return a mismatch.
- Do not change `--dev-source` semantics beyond the planned call covering it.
- Do not add other codes, skip lists or rebind logic; `content-review` only appears inside the detail string the check already produces.
- Do not move the call later than `targets` — ledger/assignment writes must stay behind it (criterion 1's byte-identical tree).

Restating: any scope/interface conflict is a mismatch back to A with evidence and the smallest brief correction; only a revised brief authorizes change.

## 6. Ordered steps

1. Read `render-sites.ts` halt plumbing (how `RenderNetworkHalt` is thrown/caught/printed, whether `haltReject`-style splitting applies — it does not here; only the gate side splits).
2. Add the import and the one call after `targets`; map `BodyBindingHalt` to the halt.
3. Update the two doc lines.
4. Run the targeted test (slow: it seed-builds the fixture network once; timeout generous).

Advisory size: 2-3 files, under 15 turns plus one slow test.

## 7. Commands

Setup once: `bun install --frozen-lockfile --backend=copyfile`

Targeted: `akrogon run-check --name u3-render -- bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts -t 'review binding'`

If time permits, also the no-regress leg: `akrogon run-check --name u3-render-green -- bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts -t 'renders all sites'` — do not run the whole file; A owns criterion-3 proof.

## 8. Done-when, evidence and report

Stale-body case green, docs updated, committed on worktree HEAD. Commit: `feat: body-binding check halts network-build on stale bodies (body-binding-floor U3)` — no test-file changes, no trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
