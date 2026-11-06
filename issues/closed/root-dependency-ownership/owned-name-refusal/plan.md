# Plan: owned-name-refusal

Single-source change: the two `refuse` calls for a consumer value on a release-declared name in `planPackage` share one reason builder. Serial-solo.

## Decisions

- **D1** — One reason builder in `root-files.ts`. Add `ownedNameReason(key: string): string` beside `pkgValueOf`:
  `key + " is a name the release owns at the repo root; " + (dep route or scripts route)`.
  - `dep.` key routes: "move the site's own dependencies into the site folder's own package.json, or set the root value to the release value."
  - `scripts.` key routes: "rename the consumer script, or set the release value."
  Route picks on the `dep.`/`scripts.` key prefix; `collectKeys` only ever produces those two prefixes, so no third arm. Both existing `refuse` calls (markerless "consumer value never shipped", marker-backed "newly claimed consumer name") pass the same builder output. Nothing else in `planPackage` changes: exit stays 1, `--overwrite` still does not apply, `refuse()` and the runner's `refusal: package.json <reason>` line format are untouched.
- **D2** — Exact literal text is the implementer's contract through the fixture constants `OWNED_NAME`, `DEP_ROUTES`, `SCRIPT_ROUTES` in `fixture-harness.ts`; tests assert `refusal: package.json <key> <reason>` startswith plus the ownership fragment and the correct route fragment. Wording inside those fragments is free so long as the fragments are matched.
- **D3** — No docs touched. `SKILL.md` carries no refusal-text claims (design exclusion); the printed refusal carries the route.

## Read-first

- `.claude/skills/admin-factory-update/scripts/root-files.ts` — `planPackage` key loop (lines ~250-330), `keyToField`, `collectKeys`, `refuse`.
- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (~lines 905-915) — shared exit-1 stops print as `refusal: <path> <reason>`; key lives inside reason for package.json.
- `.claude/skills/admin-factory-update/test/fixture-harness.ts` — `setupPair`, `runRunner`, `runRunnerWithGenesis`, `OWNED_NAME`/`DEP_ROUTES`/`SCRIPT_ROUTES`.
- `.claude/skills/admin-factory-update/test/root-package-owned-name-markerless.fixtures.ts`, `root-package-owned-name-marker-backed.fixtures.ts` — new criterion cases.
- `.claude/skills/admin-factory-update/test/root-package-conflict.fixtures.ts` Case B, `root-markerless.fixtures.ts` never-shipped-key case — extended assertions.
- Leaf `brief.md`, `design.md` — done-criteria 1-5, binding decision 1a + correction.

## Interfaces needed

- `refuse(a, p, reason)` — existing; unchanged.
- `keyToField(key)` — prefix contract `dep.`/`scripts.`; reused by the builder or an inline `key.startsWith("dep.")` ternary.
- `SharedStop.reason` — plain string; no schema change.

## Waves

### Wave 1 — serial-solo (one unit)

**U1 — owned-name reason text**
- Owns: `.claude/skills/admin-factory-update/scripts/root-files.ts` (the two `refuse` reason strings + the `ownedNameReason` builder).
- Uses no shared test resource; no prerequisites. Only unit, so serial-solo: A implements inline.

File checklist: `root-files.ts` above. Tests already committed in ece03a1f: `root-package-owned-name-markerless.fixtures.ts`, `root-package-owned-name-marker-backed.fixtures.ts` (new); `fixture-harness.ts`, `root-package-conflict.fixtures.ts`, `root-markerless.fixtures.ts` (extended). No agent or human doc affected.

## Criterion → observation map

### C1 (brief 1): markerless run, differing never-shipped values on release dep names exit 1, one refusal per key naming key + ownership + dep routes

- Proof: `bun .claude/skills/admin-factory-update/test/root-package-owned-name-markerless.fixtures.ts` Case 1 — synthetic framework v0/v1/v2 chain, consumer root pkg declares `astro ^5.7.0` + `@astrojs/sitemap ^3.3.0` vs release `^7.3.3`/`^3.7.4`; asserts exit 1, exactly two `refusal:` lines, each `refusal: package.json dep.<name> …` containing "name the release owns at the repo root" and the dep routes; tree and marker untouched.
- Boundary: real runner process (`runRunnerWithGenesis`) over git fixture repos; observes printed stdout and exit code — the product surface the reporter hit.
- Catches: missing key name, missing cause/routes, missing per-key line, wrong exit.
- Red at planning: `dep.@astrojs/sitemap refusal missing key, ownership or routes: "refusal: package.json dep.@astrojs/sitemap consumer value never shipped"` — check `markerless-owned-name` exit 1 (`implementation/check-markerless-owned-name-1793898499649-176069.log`).
- Conditions checked: "for each such key" → asserted by `lines.length === 2` on a consumer holding two differing names; "exit stays 1" and "tree unchanged" → asserted; `--overwrite` not applying on the markerless path → covered by `markerless-consumer-authored.fixtures.ts` and `markerless-key` refusing identically pre-change (traced: `refuse` ignores `overwrite`).
- Size: seconds. Rerun trigger: any change to `planPackage` or the runner's refusal printing; inputs = committed fixture manifests, replay = same command, consumers = this suite.

### C2 (brief 2): marker-backed run, consumer value on a name the incoming release newly declares exits 1 with the same reason text

- Proof: `bun .claude/skills/admin-factory-update/test/root-package-owned-name-marker-backed.fixtures.ts` Case 1 — installed manifest lacks `astro`, incoming declares `astro ^7.3.3`, consumer has `astro ^5.7.0`; asserts the same `dep.astro` line (identical fragments as C1, same key+routes ⇒ same reason), `--overwrite` still exit 1, consumer value kept.
- Boundary/catches: same as C1, plus catching a diverged second reason text or a regained overwrite path.
- Red at planning: `dep.astro refusal missing key, ownership or routes: "refusal: package.json dep.astro newly claimed consumer name"` — check `marker-backed-owned-name` exit 1 (`implementation/check-marker-backed-owned-name-1793898502701-176365.log`).
- Conditions checked: "same reason text" → identical constants asserted against both file's lines; "–overwrite still does not apply" → `--overwrite` run asserted exit 1 and value kept.
- Size: seconds. Rerun trigger/consumers as C1.

### C3 (brief 3): same two cases on a scripts key print key + ownership + script routes

- Proof A (markerless): `bun .claude/skills/admin-factory-update/test/root-markerless.fixtures.ts` never-shipped-key case — asserts `refusal: package.json scripts.build` line contains ownership + script routes.
- Proof B (marker-backed): `bun .claude/skills/admin-factory-update/test/root-package-conflict.fixtures.ts` Case B — `scripts.lint` line contains ownership + script routes; and `root-package-owned-name-marker-backed.fixtures.ts` Case 2 asserts the same plus `--overwrite` refusal.
- Red at planning: `"refusal: package.json scripts.build consumer value never shipped"` (check `markerless-script-owned` exit 1, `implementation/check-markerless-script-owned-1793898507656-177063.log`) and `"refusal: package.json scripts.lint newly claimed consumer name"` (check `conflict-owned-script` exit 1, `implementation/check-conflict-owned-script-1793898504820-176633.log`); Case 2 of the marker-backed file is red behind Case 1's failure.
- Conditions checked: script routes (not dep routes) on a `scripts.` key → asserted via `SCRIPT_ROUTES` fragment; routes not leaking to dep keys → C1/C2 assert `DEP_ROUTES`.
- Size: seconds each. Rerun trigger/consumers as C1.

### C4 (brief 4): every other outcome unchanged

- Proof: existing fixtures — `root-package-conflict.fixtures.ts` Case A (both-changed exit 2, `--overwrite` takes incoming), `root-markerless.fixtures.ts` success-mix + verbatim cases (shipped overlap takes release, equal kept, consumer-only stays), `root-package-keep.fixtures.ts` (keep/remove paths). Command: `bun .claude/skills/admin-factory-update/test/run-fixtures.ts` (whole suite covers C4+C5).
- Boundary: same runner-level fixtures; catches a behavior change outside the reason string (e.g., a stop becoming exit 2, a take becoming refuse). The decision's only mutation point is the reason argument of two `refuse` calls; exit codes and decision flow are untouched by construction, and the suite red-tests it anyway.
- Size: minutes (single lock-staged case runs bun install against a local registry). Rerun trigger: any change in `root-files.ts`; replay = committed fixtures.

### C5 (brief 5): existing factory-update fixtures pass

- Proof: `bun .claude/skills/admin-factory-update/test/run-fixtures.ts` — all `*.fixtures.ts` files, "all N fixture files passed".
- Size: minutes. Rerun trigger: any change in the skill's scripts or test dir; replay = the committed glob.

## Launch counting

No paid or live operations; no grants consumed. All proof commands are local bun runs against fixture repos in `os.tmpdir()`.

## Env

`akrogon status` lists no `Missing:` env for this leaf; the fixture registry is a `Bun.serve` loopback (`root-registry.ts`), no credentials.

## Open limitation

None beyond the design's accepted cost: a consumer with a root site must move its dependencies into the site folder or adopt release versions; the refusal now says so.
