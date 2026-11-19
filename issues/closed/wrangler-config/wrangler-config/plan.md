# Plan: wrangler-config

Plan synthesis, slot A, 2026-11-18. Source: brief.md + design.md (Taken 1a/2a plus the 2026-11-18 final-shape correction adopting slots B–E and leaf-review B–E), fork `issues/chart/seo-audit-pipeline/forks/wrangler-config.md`. The brief and the design agree; no design-vs-brief conflict to note for review.

## Decisions

- **D1 (parse by extension, taken 1a).** `validateWrangler` becomes a config resolver plus a per-extension parser: `.toml` via `smol-toml` `parse`, `.json`/`.jsonc` via `jsonc-parser` `parse(content, [], { allowTrailingComma: true })` with a non-empty `ParseError[]` a failure; any other extension is an `errors[]` entry naming the path. `stripJsonComments` is deleted. `smol-toml@1.8.0` and `jsonc-parser@3.3.1` are declared in `package.json` `dependencies` (already hoisted at exactly those versions via astro; `bun install` refreshes the workspace block of `bun.lock`, no version moves).
- **D2 (every config failure is a report error, not a throw).** Read failure, parse failure, a parse result that is `null`, an array or a scalar, and an unknown extension each push one `errors[]` entry naming the config path (and the parser message where one exists). A parsed object with no `assets` table pushes an error naming the required `[assets] directory` shape. The three kept field rules — `main` present, `assets.directory` resolving to `distRoot`, `assets.run_worker_first === true` — keep their existing error texts.
- **D3 (selection, taken 2a).** Explicit `wranglerConfigPath` wins. Without it, `verifyRedirectContinuity` scans `path.dirname(distRoot)` for `wrangler.json`, `wrangler.jsonc`, `wrangler.toml`: zero found records `{ status: "skipped", reason }` on the report and pushes nothing into `errors[]`; one is validated; more than one pushes an `errors[]` entry naming the files and leaves `wrangler_config` absent. Selection failure (two found, or an explicit path that does not exist — explicit-missing stays the existing `Declared Wrangler config is missing` error but the field is absent because no config was selected) leaves `wrangler_config` off the report; the field is `{ status: "checked", path }` for every selected config, pass or fail. Absent-ness is built by conditional spread so `JSON.stringify` omits the key entirely.
- **D4 (contract surfaces).** `CoverageReport` gains `wrangler_config?: { status: "checked" | "skipped"; path?: string; reason?: string }`; `redirect-coverage-report.schema.json` gains the same optional root property (object, `status` enum `["checked","skipped"]`, optional `path`/`reason` strings, `additionalProperties: false`) so `validateCoverageReport` admits every written report. `VerifyInputs.wranglerConfigPath` stays optional.
- **D5 (docs).** `extension.yaml` `redirect-continuity-verify` drops the `wrangler_config_path: website/wrangler.jsonc` input line; the step's other inputs are untouched. `subroutines/verify/redirect-continuity.md` makes `--wrangler-config` conditional on `wrangler_config_path` being given and states the verifier discovers `wrangler.json`/`.jsonc`/`.toml` beside `dist_root` otherwise. `test-verify/SKILL.md` and `AREA.md` name no flag or path and stay unchanged.
- **D6 (proof surface, interpretation of the standing design).** New cases are added to the existing `verify-redirect-continuity-fixtures.ts` runner, executed through `bun run test:redirect-continuity:fixtures` and invoked at the real CLI boundary by `spawnSync(process.execPath, [VERIFY_SCRIPT, ...])` matching the file's existing `spawnSync` convention; criterion 4 parses `.claude/extensions/redirect-continuity/extension.yaml` with `js-yaml` `load` (repo convention). No new harness, no model call, no network.
- **D7 (serial-solo).** Every owned surface is one unit U1; disjoint-path splits would be artificial because the verifier, schema and docs are one feature change. implement-issue's serial-solo rule applies: slot A implements the plan itself.

## Read-first paths

- `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts` — `validateWrangler`, `verifyRedirectContinuity`, `CoverageReport`, `VerifyInputs`, `stripJsonComments`, the CLI arg block.
- `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` — `createFixture`/`scratchSite` helpers, the `test`/`testAsync` runner shape, `spawnSync` conventions, existing wrangler cases at ~:605 and ~:615.
- `.claude/skills/test-verify/schemas/redirect-coverage-report.schema.json` — closed root schema the `wrangler_config` property joins.
- `.claude/skills/test-verify/subroutines/verify/redirect-continuity.md` — frontmatter `inputs` and the command block.
- `.claude/extensions/redirect-continuity/extension.yaml` — `redirect-continuity-verify.inputs` (the `wrangler_config_path` line to drop).
- `package.json` + `bun.lock` — dependency declaration and lockfile workspace block.
- `learnings/LESSONS.md` — consulted; relevant: a red-baseline criterion can't be proven (2026-09-13), `Test-Change:` single-line trailers (2026-10-24), `bun test` ignores `process.on('exit')` (2026-10-15, n/a — this runner is a plain script), a must-fail fixture needs its failure verified on the real parser (2026-11-05 — the broken-TOML input uses an unconditionally-rejecting shape).
- `issues/chart/seo-audit-pipeline/forks/wrangler-config.md` — probes P1 (`jsonc-parser` `parse` never throws, returns `ParseError[]`; `smol-toml` throws on bad TOML) and the crash reproduction.

## Needed interfaces

- `verifyRedirectContinuity(inputs: VerifyInputs): CoverageReport` — unchanged signature; gains internal selection/discovery and populates `wrangler_config`.
- `CoverageReport.wrangler_config?: { status: "checked" | "skipped"; path?: string; reason?: string }` — new optional field, schema-mirrored.
- CLI flags — unchanged: `--wrangler-config` optional, remains the explicit winner.
- Fixture helper (new, file-local): `runVerifyCli(args: string[], reportPath: string)` returning `{ status, stdout, stderr, report }` — spawn + read-back, same pattern as `runEmit`.

## Units

### U1 — wrangler config parsing, discovery, schema and docs

**Owns:** `verify-redirect-continuity.ts`, `redirect-coverage-report.schema.json`, `subroutines/verify/redirect-continuity.md`, `.claude/extensions/redirect-continuity/extension.yaml`, `package.json`, `bun.lock`, plus the committed test additions in `verify-redirect-continuity-fixtures.ts` (tests committed first on the leaf branch).
**Shared test resources:** none (all fixtures are `mkdtemp` per case).
**Depends on:** nothing.

## Waves

- **Wave 1:** U1. Serial-solo run.

## Criterion proofs

### C1 (done-criterion 1) — valid TOML, JSON and trailing-comma JSONC each write a checked report

- **Mechanical behavior:** `.toml` routes to `smol-toml`, `.json`/`.jsonc` to `jsonc-parser` with trailing commas allowed; a valid config yields `verdict` from the redirect evidence and `wrangler_config: { status: "checked", path }`.
- **Observation:** real CLI boundary — `spawnSync(process.execPath, [VERIFY_SCRIPT, …])` per format: TOML discovered beside `dist/` (no flag), JSON and JSONC via `--wrangler-config`; assert exit 0, the report file exists and parses, `wrangler_config.status === "checked"`, `verdict === "PASS"`. Before: TOML and trailing-comma JSONC exit 1 with no report (`JSON.parse` throw).
- **Command:** `akrogon run-check --name wrangler-criteria -- bun run test:redirect-continuity:fixtures`.
- **Size:** seconds. Rerun trigger: `verify-redirect-continuity.ts`, either parser dep, the fixtures file.
- **Condition trace:** "TOML routes to smol-toml not JSON.parse" — the discovery case is the violation on current code (throws at `JSON.parse`); "JSONC accepts comments and a trailing comma" — asserted by the JSONC case (breaks red when the option is absent since the same input then reports a ParseError). Both decisions' violations are today's behavior, so the case fails red at planning with no temporary edit.

### C2 (done-criterion 2) — every bad config shape writes a FAIL report naming the path

- **Mechanical behavior:** broken TOML, broken JSON, `null`, `[]`, unknown extension and a config with no `assets` table each become `errors[]` entries naming the config path; the missing-assets entry names `[assets] directory`; the report is still written, verdict `FAIL`, `wrangler_config.status === "checked"`.
- **Observation:** same CLI spawn per case; assert exit 1, written report parses, `verdict === "FAIL"`, some `errors[]` entry contains the config path, and for the no-assets case contains `[assets] directory`. Broken-TOML input is `assets = [\n` (unclosed inline table — unconditionally rejected, per the 2026-11-05 lesson's real-parser check).
- **Command:** same as C1.
- **Size:** seconds. Rerun trigger: `validateWrangler`/`resolveWranglerConfig`.
- **Condition trace:** "`null`/`[]` is a path-specific error" — the parse-result plain-object check; the array case is a reachable violation on current code (error lacks the path) and the null case is the crash path, both failing red at planning. "Any other extension" — a `wrangler.yaml` explicit path case. Each case's violation is current behavior; no temporary edit is possible on code that does not yet produce these branches.

### C3 (done-criterion 3) — discovery: skip, checked, ambiguous, explicit wins

- **Mechanical behavior:** zero configs beside `dist_root`'s parent → `{ status: "skipped", reason }`, `errors[]` empty, `verdict` follows the redirect evidence (`PASS` on the clean fixture); exactly one → checked; two or more → FAIL error naming the files, `wrangler_config` absent; explicit `--wrangler-config` wins over whatever lies beside dist.
- **Observation:** CLI spawns: (a) no config in `dist` parent — `status === "skipped"`, non-empty `reason`, `errors` empty, `verdict === "PASS"`; (b) one `wrangler.toml` — covered by C1's discovery case; (c) `wrangler.toml` + `wrangler.jsonc` together — FAIL, the error names both filenames, `wrangler_config` absent; (d) explicit flag pointing at a valid JSONC while a TOML sits beside dist — checked with the explicit path, no ambiguity error. Plus (e) explicit path to a missing file — `Declared Wrangler config is missing` error, `wrangler_config` absent.
- **Command:** same as C1.
- **Size:** seconds. Rerun trigger: the discovery branch.
- **Condition trace:** "a skip never enters `errors[]`" — asserted by `errors.length === 0` on the clean fixture in (a); "more than one is an error naming the files" — asserted naming both basenames in (c); "explicit wins" — (d) fails red today only through the flag being ignored (it is not ignored today: traced — today's code honors the flag but cannot discover, so (d) fails today on the TOML sibling only if discovery ran first; the case is written so discovery alone decides). Selection-failure field absence — (c) and (e) assert the key absent, breakable only by a `path: undefined`-shaped emit, which the conditional-spread decision (D3) makes unrepresentable; no pre-implementation break exists, recorded as traced.

### C4 (done-criterion 4) — the extension step's own invocation shape discovers TOML

- **Mechanical behavior:** `extension.yaml` `redirect-continuity-verify.inputs` carries no `wrangler_config_path`; the command built from those inputs therefore omits `--wrangler-config`; run offline on a fixture site whose only config is `wrangler.toml` beside `dist/`, the report is `wrangler_config.status === "checked"`.
- **Observation:** the test `load`s `extension.yaml` via `js-yaml`, asserts `wrangler_config_path` absent from the step's `inputs`, builds argv mapping `existing_url_inventory_path → --inventory`, `approved_redirect_map_path → --approved`, `public_redirects_path → --public-redirects`, `dist_root → --dist-root`, `redirect_coverage_report_path → --report`, and conditionally `--wrangler-config` iff `wrangler_config_path` is present — then runs the real CLI on a `wrangler.toml`-only fixture and asserts `checked` + `verdict === "PASS"`. Asserts the flag is absent from the built argv.
- **Command:** same as C1.
- **Size:** seconds. Rerun trigger: `extension.yaml`, the subroutine doc, `parseArgs`, the discovery branch.
- **Condition trace:** "`--wrangler-config` only when the key is given" — the argv assertion; red at planning because `extension.yaml:66` still declares `wrangler_config_path`. The subroutine-doc wording is the human-read contract; the test's command construction is the mechanical proof and a stale doc sentence asserting an unconditional flag is caught by review of the doc diff (prose assertions avoided per the 2026-10-01 lesson).

### C5 (done-criterion 5) — every written report passes the schema

- **Mechanical behavior:** the CLI calls `validateCoverageReport` before `writeFileSync`; the schema admits `wrangler_config` in all three emits (checked, skipped, absent) under `additionalProperties: false`.
- **Observation:** structural — every C1–C4 spawn reads the written report back and `validateCoverageReport` runs inside each spawned CLI; a report the schema rejects would exit 1 with `Coverage report schema validation failed` before writing. Plus the kept test `coverage report requires coverage_basis` still pins schema strictness.
- **Command:** same as C1 (schema check rides the same spawns).
- **Size:** seconds. Rerun trigger: the schema file, `validateCoverageReport`.
- **Condition trace:** the schema-change risk is a report the closed schema rejects — C1–C4's checked/skipped/absent variants cover all three emit shapes, so no separate case; the schema change forgetting `wrangler_config` fails C1–C4 red at the schema-validation throw.

## Planned tests to write before implementation

All in `verify-redirect-continuity-fixtures.ts` (one `Test-Change:` trailer citing it):

1. `wrangler config parses TOML discovered beside dist and JSON/JSONC by explicit flag` — C1.
2. `wrangler config failures are report errors naming the path` — C2 (five sub-cases).
3. `wrangler discovery skips, checks one and refuses many` — C3 (cases a–e).
4. `the redirect-continuity-verify step discovers wrangler.toml without a flag` — C4.

Red before implementation: TOML/JSONC crash with no report (exit 1, no file); null/array/unknown-extension emit wrong errors; skip/ambiguous/explicit-wins and the extension-shape case fail because discovery and the input removal do not exist.

## Doc checklist

- `.claude/skills/test-verify/subroutines/verify/redirect-continuity.md` — command block: `--wrangler-config` conditional on `wrangler_config_path`; discovery-beside-dist sentence (D5).
- `.claude/extensions/redirect-continuity/extension.yaml` — drop `wrangler_config_path` input line (D5; machine-read contract).
- `verify-redirect-continuity.ts` — `validateWrangler` callersites and the resolver get accurate comments where touched (in-code only).
- `.claude/skills/test-verify/SKILL.md` — checked: `wrangler_config_path` stays a declared optional input; no wording change needed.
- `.claude/skills/AREA.md` — checked: no redirect-continuity or wrangler-config claim; unchanged.
- No other agent or human doc names the flag, `stripJsonComments`, or the report shape (`contracts-verify.ts` reads the yaml structurally; the pretool/handoff tests pass explicit paths which keep winning).

## Environment / blockers

`akrogon status wrangler-config`: `env_names: []`, `grants: []`, no `Missing:` lines. The design names no credential; all proofs are local `spawnSync` runs of the repo's own script. No paid, live or network operation anywhere (`bun install` reads the npm registry only to materialize already-locked versions).

## Run log

- `bun install --frozen-lockfile --backend=copyfile` — worktree deps (not a proof run; the worktree shipped without `node_modules`).
- `check baseline-fixtures: 0` — `implementation/check-baseline-fixtures-1795041772523-2753558.log`. Kept-green baseline: 79 passed, 0 failed on `AKROGON_BASE` 1f1bd84c before any leaf edit.

## Red-run log

Tests committed on the leaf branch before product code: `73a30157e`.

- `check wrangler-criteria: 1` — `implementation/check-wrangler-criteria-1795042062190-3012205.log`. Expected red, all four cases; 79 siblings still pass:
  - C1: `TOML discovery should report checked, got undefined` — no discovery/report field exists yet (the report writes only because the explicit-flag path was skipped; the `JSON.parse` crash is shown by C2).
  - C2: `report must be written … SyntaxError` at `validateWrangler` `JSON.parse` — the verbatim #700 crash on the first (broken-TOML) sub-case.
  - C3: `skip should carry a reason, got undefined` — no `wrangler_config` emit exists.
  - C4: `extension.yaml must not declare wrangler_config_path` — the hard-coded input is still at `extension.yaml:66`.
- Deliberate breaks: every new assertion asserts post-change state over pre-change code, so no reachably-violating temporary edit exists to stage before the test commit; each condition's red is current behavior (recorded per criterion under Condition trace; C3 explicit-missing is kept-green on old code by design — the field-absence half is post-change state).
- `check baseline-fixtures: 0` — kept-green control over the 79 existing cases.
