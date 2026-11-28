# Map rebuttal B: emdash-launch-fleet

Disagreement only. Tiers: **BT** = read on main 7197f08c06 on 2026-11-28, **MK** = model knowledge.

## Charting observations by A

No disagreement.

## Shared causes and proposed picks

**D1. S2 #902, line "the path plan's authed probe for the `/_emdash/api` allow path targets `/_emdash/api/health`".**

- Objection: P5 shows the route only in EmDash 1.0.1. The path plan is used by the upgrade (BT `.claude/skills/dev-build-emdash/scripts/run-upgrade.ts:1346,1378`, `scripts/libraries/upgrade-plan.ts:63`), and the proof runs against the site on its old version, before the upgrade. Nothing observed says the old version serves `/_emdash/api/health`.
- Evidence: BT `node_modules/emdash/package.json:3` is 1.0.1, the only version on this machine. BT `node_modules/emdash` ships no changelog (`ls`: dist, src, package.json, README.md, LICENSE). BT `grep -rn "api/health" .claude/skills` finds one test stub in dev-build-astro and no script that relies on the route today.
- Consequence if built as proposed: on a site whose EmDash predates the route, the authed probe answers 404, the "below 400" rule fails it, and every upgrade of that site halts `ACCESS_PROOF_FAILED` with a working gate and a working token.
- Ask: before the leaf is written, name the oldest version the upgrade accepts and show the route in it (the published package source at that version is a read-only check). If it cannot be shown, the leaf needs another target for that allow path.

**D2. S1 #906, line "health-site reads it by path with launch's existing reader moved to `_shared/libraries/secret-env`".**

- Objection: the two readers are not equivalent. `resolveSecret` registers the value for redaction. Launch's `readEnvFileValue` does not.
- Evidence: BT `.claude/skills/_shared/libraries/secret-env/index.ts:49-56` (`readSecret` calls `registerSecret`), `:58-62` (`resolveSecret` goes through it). BT `.claude/skills/dev-build-emdash/scripts/launch-core.ts:468-487` returns the value with no `registerSecret`. BT `.claude/skills/admin-emdash-fleet/scripts/libraries/health-checks.ts:6` imports `redact`, and `health-site.ts` writes each check's `observed` text to the health record and the alert (`health-site.ts:121-125`).
- Consequence if built as a plain swap: the site admin token is no longer in the redaction set during health. A response or error text that echoes the bearer then lands unredacted in the R2 health record and the alert mail.
- Ask: the moved reader registers the value it returns, and the leaf's done-criterion includes a test that a check output containing the token is redacted. A missing token must still halt with the variable name and the file path, as `MISSING_ENV` does today.

**D3. S1 runner, line "so a repo root cannot be passed", and the pitfall "removed by the signature".**

- Objection: overstated. `{ account, appRoot: repoRoot }` type-checks, and the map itself has the drill pass `{account, appRoot: worktree}`. The signature removes the accident, not the possibility. I accept the signature over my wrapper.
- Evidence: BT the script `main` functions that built the wrong root are not under test (`admin-emdash-fleet/scripts/health-site.ts:128-146`, `write-heartbeat.ts:23-32`, both behind `import.meta.main`). BT `test/wrangler-pin.test.ts:72-94` passes roots by hand.
- Consequence: without a test on a subfolder fixture site, the recurrence cause named under signpost 6a (no proof at the script boundary) stays, and a later script can build the object literal with the repo root.
- Ask: keep the subfolder-site test as a done-criterion (Wrangler cwd is `<repo>/website` when the context comes from `resolveSite`).

No disagreement with the other picks: `--repo` removal, #901 explicit `8760h`, the #902 "below 400" rule itself, #903, #904, S3, S4, S5, #907, #908, #911, #891.

## Proposed split

**D4. Line 4, `launch-checks-fit-site` (#899 #908 #909 #911).**

- Objection: #911 is a three-line test deletion and the only red test on main. The leaf pairs it with #908 and #909, the two largest changes in the chart, each with new fixtures.
- Evidence: BT ran `bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts -t "go-live-ready doc"` on 2026-11-28: 1 fail at line 1194. Signpost 9a ordered this chart early because it holds that red test.
- Consequence: main stays red until the first-boot fixture and the acceptance revert both pass review. A Fix verdict on either holds the red test with it. Leaf 3 also edits `launch-sequence.test.ts` (the `proveGate` stubs behind `LaunchDeps`), so it works on a file with a known failing test until leaf 4 lands.
- Ask: #911 as its own leaf, or moved into the smallest leaf that lands first. No dependency changes.

No disagreement with lines 1 to 3.

## Pitfalls

No disagreement beyond D3.
