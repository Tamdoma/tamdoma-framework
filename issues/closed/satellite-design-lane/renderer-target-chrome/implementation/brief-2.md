# Brief 2 — check-chrome-set renderer/source on refusal lines (U2)

## 1. Goal

Implement plan decision D4 and the D6 doc line for `renderer-target-chrome`: each `CHROME_SET_INVALID` line produced by a `ChromeCopyHalt` (nav contract refusal) names the resolved renderer version and where it came from.

## 2. Acceptance criteria

- C6: a `ChromeCopyHalt` failure line carries `renderer=<version> source=<upgrade_intent|build_record|current>` matching `resolveRendererVersion`'s precedence: `upgrade_intent` when `upgrade.site_ids` lists the site, else `build_record` when `07-build/build-record.json` exists, else `current`.
- Non-nav failure rows (`ArtifactLoadStop`, missing file, JSON `SyntaxError`, version-resolution errors) print unchanged, with no renderer/source fields.
- The committed end-to-end test in `chrome-gate.test.ts` ("a below-floor site design-prep admits is upgraded and its migrated chrome passes the gate") passes once U1's product lands — it depends on U1's migration writing `nav_routes`; this unit's own work makes it pass only in combination. If it stays red on your worktree because U1's commit is not present, that is expected — verify the gate's half: with a hand-written `renderer-upgrade.json` listing the site plus a migrated chrome (use `writeUpgrade(repo, ['site-1'])` and `writeChrome(...)`), the run exits 0. The new source-name test is fully yours to green.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/check-chrome-set.ts` — the file you own (107 lines); `checkSite` :36-75, `formatFailure` :30-32, `ChromeSetFailure` :24-29.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` :185-206 — `resolveRendererVersion` precedence you mirror for `source`.
- `.claude/skills/_shared/libraries/chrome-copy.ts` — `ChromeCopyHalt`.
- `.claude/skills/write-satellite-content/test/chrome-gate.test.ts` — committed criterion tests; read the two new tests at the bottom of the describe block.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/write-satellite-content/scripts/check-chrome-set.ts`, `.claude/skills/write-satellite-content/subroutines/phases/prep.md`. No shared test resource; no prerequisite unit (shares wave W1 with U1, disjoint paths).

1. `ChromeSetFailure` gains `renderer?: string` and `source?: 'upgrade_intent' | 'build_record' | 'current'`.
2. In `checkSite`, after `const version = await resolveRendererVersion(...)`, compute `source` in one expression: `upgrade?.site_ids.includes(siteId) === true ? 'upgrade_intent' : existsSync(join(siteRoot, '07-build', 'build-record.json')) ? 'build_record' : 'current'`. Keep both in locals.
3. The `ChromeCopyHalt` failure return (last `catch` in `checkSite`) includes `renderer: version, source`.
4. `formatFailure` appends `' renderer=' + failure.renderer + ' source=' + failure.source` only when `failure.renderer !== undefined` (source is set alongside).
5. `subroutines/phases/prep.md` :56 — extend the sentence so a `CHROME_SET_INVALID` line also names `renderer=` and `source=` on nav-contract refusals.

## 5. Do-not, reasons and exceptions

- Do not write or edit any test — committed tests are the contract; a red or wrong test returns a mismatch to A.
- Do not add renderer/source to non-refusal rows — criterion 6 scopes it to nav contract refusals and adding fields to other rows widens the line format past the brief.
- Do not change `resolveRendererVersion` or its result — source is derived from the same facts, not by changing the resolver.
- Do not touch `design-prep.ts` or `design-prep.test.ts` — U1 owns them.
- Reason for each: locked design D4 and minimal-diff scope; the exception is a revised brief from A. If a planned expectation looks wrong, return a mismatch with evidence.

## 6. Ordered steps

1. Read `check-chrome-set.ts` and the new tests.
2. Apply changes 1-4.
3. Apply doc edit 5.
4. Run the targeted test; iterate until the source-name test and the existing suite are green. The e2e prep test's remaining red is acceptable only when its failure is the missing U1 migration (`nav_routes` undefined in prep output) — say so in the report.

Advisory size: about 2 files and under 8 turns.

## 7. Commands

- `bun test ./.claude/skills/write-satellite-content/test/chrome-gate.test.ts`

## 8. Done-when, evidence and report

16 of 17 tests pass (all but possibly the U1-dependent e2e) — or all 17 if U1's commit lands meanwhile. Commit product+docs changes only.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
