# Implementation report: pinned-package-check

Serial-solo run (plan waves each hold one unit, shared file). Base `f1e713afee933317098c3cc25ae49815dcc7286c` (= origin/main at refresh, no move), committed head `7ff8a83641`.

## Changed files and why

- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — extracted `spawnFrozenBundle` (one spawn + stderr-JSON-to-SiteRenderHalt + stdout-line parse shared with `runFrozenBundle`) and added exported `runFrozenPrepare(version, siteId, siteRoot)` writing a `{mode:'prepare'}` request under the given root's `07-build/.prepare-request.json` (D4, implementation note: request path mirrors runFrozenBundle's layout).
- `.claude/skills/_shared/scripts/check-site-design.ts` — after live checks: read `00-network/renderer-upgrade.json` (D8 shape check, `RENDERER_UPGRADE_INVALID` on malformed), `resolveRendererVersion({siteRoot, siteId, upgrade})` (D1), source label = upgrade path | record path | `RENDERER_VERSION` (D7), floor gate `versionLt(PACKAGE_MIN_RENDERER)` before any copy (D6), byte copy excluding `06-images`/`07-build` + `stagePersonasFor` on the copy + `runFrozenPrepare` (D3), every error through `haltToViolation` into `rule: detail` lines suffixed `(renderer <v|unresolved> via <source>)` (D5/D9). Pin violations appended to live violations, so `--network` and every live rule stay identical.
- Docs (D11): `.claude/skills/AREA.md`, `design-satellite-homepage/subroutines/{units/site-design.md,repairs/site-design-repair.md}` (Final gate paragraph, not inside the rules block — `design-instructions.test.ts` asserts that block equals `SITE_PACKAGE_RULES` verbatim), `dev-render-satellite/kit/quickref.md`.
- `.claude/skills/_shared/scripts/check-site-design.test.ts` — the six criterion cases, committed at planning (`223dafc453`, `Test-Change:` trailer, no existing case changed).

## Commands and results

- `check criterion-tests: 0 implementation/check-criterion-tests-1793798287675-2098734.log` — `bun test` on all four check-site-design suites: 51 pass / 0 fail on head `7ff8a83641`.
- `check consumer-sweep: 0 implementation/check-consumer-sweep-1793798320457-2103362.log` — `site-design.test.ts` + `design-instructions.test.ts` + `package-output-signatures.test.ts`: 48 pass / 0 fail (first run failed 2 doc-verbatim tests; doc line moved out of the rules block, amend, rerun green).
- `check typecheck: 0 implementation/check-typecheck-1793798221309-2096827.log` — `tsc --strict` on `render-sites.ts` clean. Note: `check-site-design.ts` has a pre-existing literal-violation type error present on base (file is not in the `skills:typecheck` set); untouched.
- `check lint: 0 implementation/check-lint-1793798227123-2097238.log` — biome lint on both edited files clean after removing an unused import.
- `akrogon verify` on head `7ff8a83641`: **green** (full cheap suite on fresh checkout).

## Criterion → proof

- C1 (pin refusal names rule/version/source; same package at 1.15.0 passes): `bun test ./.claude/skills/_shared/scripts/check-site-design.test.ts` case "a site pinned to 1.12.0 fails on the frozen contact rule; the same package at 1.15.0 passes" — pass on `7ff8a83641`, red at planning (`check-criterion-tests-1793797979972-2070649.log`, exit 0).
- C2 (pass under pin + byte-identical root incl. 06-images/07-build sentinels): case "a 1.12.0-pinned package valid under both rule sets passes and writes nothing to the site root" — pass.
- C3 (upgrade > record > default; listed vs unlisted): case "resolution order: upgrade file over build record over RENDERER_VERSION" — pass.
- C4 (malformed upgrade/record, floor via upgrade and record, untested runtime → one violation line): cases "a malformed upgrade file…", "a malformed build record…", "a resolved version below the package floor…", "an untested runtime…" — all pass.
- C5 (no live-rule regression): all 33 pre-existing cases in `check-site-design.test.ts` plus the other three suites and the consumer sweep green unchanged.

## check.fix additions (2026-11-04)

B handed A two items: F2 (same-network proof for criterion 3) and a proof-command record.

### F2 — same-network criterion-3 proof

- `commit c87e8e806e` rewrote the resolution-order case: both sites stage under one artifact root sharing one `00-network/renderer-upgrade.json`; site-1's record pins 1.12.0 (fails on the frozen contact rule naming the record), the file lists only site-1 at 1.13.0 (passes), and unlisted site-2's own record pin to nonexistent 1.16.0 fails `RENDERER_VERSION_UNAVAILABLE` naming `1.16.0` and the record — a resolver that applies the file to every site would put site-2 on 1.13.0 and pass.
- Deliberate-break red: `check f2-break-red: 1 implementation/check-f2-break-red-1793798844927-2165071.log` — with membership forced true in `check-site-design.ts`, the unlisted leg fails at `toContain(recordTwo)` (the violation names the upgrade file instead of the record). Reverted immediately; `check f2-test-green: 0 implementation/check-f2-test-green-1793798852304-2165776.log` on the real code.
- Test committed with `Test-Change:` trailer citing the criterion line and B's F2.

### Proof-command record (criterion 5 commands)

- Old command (plan.md C5): `bun test .claude/skills/_shared/scripts/check-site-design.test.ts .claude/skills/_shared/scripts/check-site-design-content.test.ts .claude/skills/_shared/scripts/check-site-design-network.test.ts .claude/skills/_shared/scripts/check-site-design-reachability.test.ts` and the same unprefixed form for the consumer sweep.
- New command: identical file selections with each path prefixed `./` (`bun test ./.claude/skills/_shared/scripts/check-site-design.test.ts ./.claude/skills/_shared/scripts/check-site-design-content.test.ts ./.claude/skills/_shared/scripts/check-site-design-network.test.ts ./.claude/skills/_shared/scripts/check-site-design-reachability.test.ts`; consumer sweep same three files prefixed).
- Reason: Bun 1.4.4 treats bare `.claude/...` arguments as test-name filters, matching no files (`check criterion-tests: 1 implementation/check-criterion-tests-1793797966689-2069646.log`, "filters did not match any test files"). The unprefixed command departs from the repo's `bun test` runner semantics.
- Equivalence guard evidence: the `./`-prefixed criterion run (`check-repair-B-criterion-tests` → `check criterion-tests: 0 implementation/check-criterion-tests-1793798287675-2098734.log` and `check-repair-B-criterion-tests: 0 implementation/check-repair-B-criterion-tests-1793798674319-2152071.log`) ran all 51–52 tests across the same four files — same cases, plus the F1/F2 additions; a deliberate product break still fails under the corrected command (`check f2-break-red: 1 implementation/check-f2-break-red-1793798844927-2165071.log`).

## Known limitations

- `check-site-design.ts` carries a pre-existing `tsc --strict` error at the `SITE_PACKAGE_PINNING` literal push (present on base; the file is outside `skills:typecheck`). Left untouched — out of scope.
- Criterion 1's pinned refusal text is the 1.12.0 validator's `missing field name` (its fixed `CONTACT_FIELDS` vs the `split_message` form), not `missing field email` — matches the plan's review note; the criterion only locks rule + version + source.
- `--network` mode has no pin logic by design (no renderable roots there).
