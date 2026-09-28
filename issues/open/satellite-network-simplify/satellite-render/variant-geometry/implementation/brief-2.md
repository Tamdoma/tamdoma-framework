# Brief U2: network spread assignment + pre-pass + proof

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/variant-geometry-u2`
Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-render/variant-geometry/plan.md`

## 1. Goal

Implement plan D4 (network spread assignment + orchestrator pre-pass) and D6 (fixture-network distinct-pairs case). Delivers AC3 and the AC5 test (final AC5 proof on 1.0.2 runs after U3's freeze).

## 2. Numbered acceptance criteria

- A1: New pure `assignNetworkPairs(sortedSiteIds, networkSeed, headerIds, heroIds, occupied)` in `variant-assignment.ts`, no fs. Preferred index is the site's position in the sorted full-config list rotated by `hash(network_id|renderer_version)`; collisions against the same-version recorded set probe forward to the next free pair; past 9 sites the least-used pair from the preferred index is taken. Pair key is `header|hero`. Reuse `sha256Hex` from `hooks/infrastructure/hash-canonical` (already imported by the module).
- A2: New `ensureNetworkAssignments({networkId, configSiteIds, targets})` in `variant-assignment.ts`, returns written site ids. Groups missing-file targets by renderer version, reads recorded assignments of all config sites for occupancy (same version only; unparseable or missing files count as unoccupied, never fatal), writes missing files only with `source: 'seed'` (base from `seededAssignment`, pair slots overridden), never touches recorded files.
- A3: `renderSites` calls `ensureNetworkAssignments` after target resolution and upgrade-intent logging, before the per-site loop, on both frozen and dev-source paths, with `configSiteIds` as `config.sites` sorted by `site_id` and each target's resolved version. All existing render tests pass.
- A4: `test/variant-assignment.test.ts` gains spread cases proving distinct pairs for N<=9, full coverage before reuse for N in 10..18, rerun identity, and recorded-file preservation. `test/run-render-sites.test.ts` gains one case rendering all four fixture sites through the real `renderSites` path, asserting distinct `(header_nav, hero)` pairs read from the written `variant-assignment.json` files on the child run root plus a passing comparison. No changes to `render-fixture-run.ts` per N2.
- A5: The `RENDERER_VERSION` line, `modules.json`, `renderers/`, and expectation fixtures are untouched; no freeze is run. Existing `seededAssignment`/`resolveVariantAssignment`/`parseVariantAssignment` behavior is unchanged.

## 3. Read-first list

- `.claude/skills/dev-render-satellite/scripts/variant-assignment.ts` (seeded, resolve, parse)
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (resolveRendererVersion, upgrade-intent logging, render loop start)
- `.claude/skills/dev-render-satellite/test/variant-assignment.test.ts` (siteRoot/writeAssignment helper pattern to copy)
- `.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` (runChild + siteDir helpers, one existing case)
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts` (siteRootOf)
- Plan D4, D6 and N2; this skill folder's `ponytail.md`
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths (no other unit touches these): `scripts/variant-assignment.ts` (additive only), `scripts/render-sites.ts` (pre-pass call only; the `RENDERER_VERSION` line is forbidden), `test/variant-assignment.test.ts` (append cases), `test/run-render-sites.test.ts` (append one case). Chunks that must land first: none. Shared resources: none. Consumed output: none.

Needed interfaces:

```text
assignNetworkPairs(sortedSiteIds: string[], networkSeed: string, headerIds: readonly string[], heroIds: readonly string[], occupied: ReadonlySet<string>): Map<string, {header_nav: string; hero: string}>
ensureNetworkAssignments(input: {networkId: string; configSiteIds: string[]; targets: Array<{siteId: string; siteRoot: string; rendererVersion: string}>}): Promise<string[]>
```

`networkSeed` is `${networkId}|${rendererVersion}` built by the caller per version group. Occupied keys use the same `header|hero` form. Frozen-bundle behavior is unchanged: pre-written files are honored verbatim by the existing resolve path.

## 5. Do-not, reasons and exceptions

- Do not touch the `RENDERER_VERSION` line, `modules.json`, `renderers/`, or expectation fixtures, and do not run freeze: U3 owns the version step and freeze must see final sources. Exception: none, return a mismatch instead.
- Do not touch `render-page.ts`, `styles.ts`, or geometry tests: U1 owns them; concurrent edits conflict at pick time. Exception: none.
- Do not change `render-fixture-run.ts`: the new case reads assignment files off the run root per N2. Exception: a revised brief from B.
- Do not weaken existing assignment or render tests. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Reasons restated: the version line and freeze stay ordered last, picks stay conflict-free, and existing contracts hold; the only way past any exclusion is a revised brief from B.

## 6. Ordered steps

1. Write `assignNetworkPairs` unit tests first (A1); run red, implement, run green (A1).
2. Write `ensureNetworkAssignments` tests (missing-only, recorded-kept, version grouping) (A2); run red, implement, run green.
3. Wire the pre-pass call in `renderSites` (A3); rerun the assignment tests plus one fast existing render test file.
4. Append the four-site distinct-pairs case to `run-render-sites.test.ts` (A4); run it once by name filter (it spawns full builds, minutes).
5. Run section 7 commands; verify `git status` shows only the four owned paths.
6. Commit only this unit's four paths.

Advisory size: 4 files, under 16 turns (4 per file for read, edit, test).

## 7. Commands

Run in the worktree. First `bun install`. Then with the base exported:

```text
export AKROGON_BASE=172cdc14cff486b9c2025d1d3c31dfb508b5d625
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun test ./.claude/skills/dev-render-satellite/test/variant-assignment.test.ts
bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts -t "<new case name>"
bun run skills:typecheck
```

## 8. Done-when, evidence and report

Done when A1-A5 hold with pasted red/green runs for the new unit tests, the new fixture case passes by name, section 7 commands pass, and the commit touches only the four owned paths. Note the pre-bump caveat: the fixture case proves spread mechanics on the current frozen version; AC5 on 1.0.2 is proven after U3's freeze in B's full suite.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
