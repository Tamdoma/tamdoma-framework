# Plan: fidelity-role-source

`verify-mockup-fidelity.js` loads its role set from `.claude/skills/_shared/schemas/section-shape-contract.ts` instead of its own 12-role copy; the scanner drops its `=== 13` count check. Fixes #642: a client map declaring `consumes_shape: ["hero"]` was refused by the drifted copy.

Base: `7f223c53515b5c6fa9a3f1530c0864e7220264e1`. Worktree: `/home/ivan/.akrogon/worktrees/framework/fidelity-role-source` (deps installed with `bun install --frozen-lockfile --backend=copyfile` — without it `bunx` resolves a wrong biome, 0.3.3 vs pinned 2.5.13).

## Read-first

- `issues/open/fidelity-role-source/fidelity-role-source/brief.md`, `design.md`, `readiness.yaml` — authoritative leaf folder; readiness holds four base proofs (contract loads by `require` from foreign cwd, `sections:scan` green, #642 reproduced on a hero fixture, recorded replay + lint green).
- `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js` — `SECTION_SHAPE_ROLES` at ~line 63 (12 entries, missing `hero`); the membership test at ~line 372 `role === 'unknown' || !SECTION_SHAPE_ROLES.includes(role)`; `path` is already required at line 15.
- `.claude/skills/_shared/schemas/section-shape-contract.ts` — the one source; `SECTION_SHAPE_BY_ROLE` own keys are the 13 roles ending `hero`. No imports, so CJS `require` works in client repos.
- `.claude/hooks/scripts/scan-section-shape-alignment.ts` — `SECTION_SHAPE_VOCABULARY` import (~line 30) used only by `validateContract` (~line 282); "wrong 13-role vocabulary" wording in the header prevented-outcomes list (~line 22).
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js:81` — precedent for Bun `require` of a `.ts` file from a `.js` script.
- `.claude/hooks/tests/internal-gate-function.test.ts` — recording-replay lane: copies `fixtures/internal-gate-function/recordings/fidelity/project` to temp, replays argv against the live verifier; the new test reuses this fixture and spawn shape.
- `.claude/hooks/tests/fixtures/internal-gate-function/recordings/fidelity/project/` — complete valid scratch site (mockup, library, map, components); its map declares `comp-section-hero` `consumes_shape: ["section-intro"]`.
- `.claude/skills/dev-build-astro/subroutines/phases/fidelity-gate.md` — pinned by recording hash `f337bb77…`; never edited (design D).
- `learnings/LESSONS.md` — relevant history: git-negative scratch must sit outside repositories; env-pinned cwd guards broke fixture tests that never `chdir`. Both reinforce spawning the gate with cwd in `os.tmpdir()`.
- `issues/chart/single-source-contracts/forks/fidelity-role-source.md` — fork record, `## Taken` decisions.

## Decisions

- **D1** — Delete `SECTION_SHAPE_ROLES` from `verify-mockup-fidelity.js`; add `const { SECTION_SHAPE_BY_ROLE } = require(path.resolve(__dirname, '..', '..', '_shared', 'schemas', 'section-shape-contract.ts'));` beside the other consts (`path` already imported). Membership test becomes `!Object.hasOwn(SECTION_SHAPE_BY_ROLE, role)` replacing `role === 'unknown' || !SECTION_SHAPE_ROLES.includes(role)` — `hasOwn` rejects `'unknown'` equally; the `=== 'unknown'` clause was dead weight against `includes` and stays dead under `hasOwn`. Design locks `Object.hasOwn`, never `in` (`'toString' in SECTION_SHAPE_BY_ROLE` is true). Error message and `[FAIL]` report path unchanged.
- **D2** — In `scan-section-shape-alignment.ts`: `validateContract` keeps the `missing_contract` existence check and drops the `SECTION_SHAPE_VOCABULARY.length === 13` branch; drop `SECTION_SHAPE_VOCABULARY` from the import (biome flags unused imports → `bun run lint` must stay green, design C); rewrite the header's scanner_errors line from "a missing contract, wrong 13-role vocabulary, missing fixture or unparsable JSON" to "a missing contract, missing fixture or unparsable JSON" (removes the "13-role" wording, design C). `SectionRole`, `ShapeKind`, `SECTION_SHAPE_BY_ROLE` imports stay — `roleExists` and type positions use them.
- **D3** — Criterion-1 test is a new file `.claude/hooks/tests/fidelity-role-source.test.ts` (picked up by `hooks:selftest` folder glob). It copies the recorded fidelity project to `os.tmpdir()`, rewrites `comp-section-hero`'s `consumes_shape` per case, and spawns `process.execPath` (= bun) on the verifier with `cwd` = the temp root, so the gate's only path to the contract is `__dirname`-relative. Three cases: `["hero"]` → exit 0 and no `COMPONENT_SHAPE_UNDECLARED` (proves contract sourcing — no copy with 12 roles can pass); `["not-a-contract-role"]` → non-zero + `COMPONENT_SHAPE_UNDECLARED` + `"not-a-contract-role"`; `["toString"]` → non-zero + same markers (own-key membership). No role count or names pinned beyond the criterion's own tokens — standing-design interpretation.
- **D4** — The scratch site reuses the committed recording fixture, not a hand-built site: it is already proven to exit 0 through this exact argv (recorded `expect_exit: 0`), holds a `_component-library.html` + co-located map (the only path that reaches `consumes_shape` validation), and `internal-gate-function.test.ts` keeps it honest. Changing only `consumes_shape` per case isolates the role source as the variable.
- **D5** — Design's exclusions stay untouched: `fidelity-gate.md` (hash-pinned), `section-shape-contract.md`, `design-create-compositions/kit/contracts.md` and `template-composition.md`'s stale role lists are out of scope (recorded only).

## Waves

1 unit, 1 wave — serial-solo. The three owned paths form one criterion: the test pins D1's behavior, and D1/D2 are the whole leaf.

### Unit 1 — contract-sourced role membership

Owns:
- `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js` — apply D1.
- `.claude/hooks/scripts/scan-section-shape-alignment.ts` — apply D2.
- `.claude/hooks/tests/fidelity-role-source.test.ts` — new test, already written and committed on the leaf branch ahead of product code (no trailer needed for a new file).

No agent or human doc is affected: `fidelity-gate.md` is hash-pinned and unchanged; the two edited files carry their own comments; design-recorded exclusions cover the stale doc role lists.

## Criteria → proofs

### Criterion 1

*Run with its working folder outside the repo, the gate exits 0 on a complete valid scratch site whose component map declares `consumes_shape: ["hero"]`, and the same site with only that role changed to an undeclared one exits non-zero with `COMPONENT_SHAPE_UNDECLARED` naming the role.*

- Boundary: the real `verify-mockup-fidelity.js` spawned by bun, cwd in `os.tmpdir()`, args `project --mockup-path project/mockup.html --component-library-path project/_component-library.html --strict` (the recorded replay argv).
- Test: `.claude/hooks/tests/fidelity-role-source.test.ts` (new, this leaf).
- Observation: process exit code and `[FAIL]`/`COMPONENT_SHAPE_UNDECLARED` lines on stdout. Before: stale 12-role copy rejects `hero` (`exit 1`). After: contract supplies `hero` (`exit 0`); undeclared and prototype-key roles still rejected.
- Product failure caught: gate role list drifts from the contract — a declared role blocks live client builds (#642); an `in` check admits prototype keys as declared roles.
- Proof command: `bun test --isolate ./.claude/hooks/tests/fidelity-role-source.test.ts` — one direct invocation; runner exists at base, test file new in the test commit.
- Size: seconds. Rerun trigger: edits to `verify-mockup-fidelity.js`, `section-shape-contract.ts`, the recording fixture tree, or the test itself; runs under `hooks:selftest`.
- Red evidence:
  - `check criterion-1-red: 1` — log `implementation/check-criterion-1-red-1795002723000-4087694.log`: 2 pass / 1 fail; the `hero` case fails with `Expected: 0 / Received: 1`, gate output `COMPONENT_SHAPE_UNDECLARED: _component-map.json "comp-section-hero" has unresolved consumes_shape "hero"` — the #642 failure verbatim.
  - `check criterion-1-red-in-flip: 1` — log `implementation/check-criterion-1-red-in-flip-1795002728450-4090281.log`: temporary violation edit (contract `require` + `role in SECTION_SHAPE_BY_ROLE`) → `toString` case fails `Expected: not 0 / Received: 0` (admitted as declared, exit 0); `hero` and `not-a-contract-role` cases green, which also proves the `__dirname`-relative `.ts` `require` loads under a foreign cwd. Edit discarded with `git checkout` before the test commit.

**Conditions traced (each decision vs the criterion):**

| Condition | Decision | Case or traced reason |
|---|---|---|
| `hero` accepted | D1/D3 | `gate accepts consumes_shape "hero"` — red at plan (stale copy). |
| Undeclared role rejected naming the role | D1 | `gate rejects a role the contract does not declare` — holds at base, regression guard; `hasOwn` returns false for absent keys. |
| Membership is own-key, never prototype | D1 | `gate rejects the prototype key "toString"` — shown red by the `in`-flip temporary edit above. |
| Contract resolved from `__dirname`, not cwd or a local copy | D1/D3 | spawn `cwd` is `os.tmpdir()`; passing `-C`/relative resolution would fail — the `in`-flip run's green `hero` case exercises exactly this path. |
| `require` works in a client repo with no framework packages | D1 | contract file has zero imports (verified live); Bun transpiles the `.ts` on `require` — proven green in the `in`-flip run and by `check-extracted-entries.js` precedent. |
| Gate output still names the rejected role | D1 | message template unchanged; both reject cases assert the quoted role in output. |
| Only `consumes_shape` changes between cases | D4 | same copied site per case; every other validation dimension held constant. |

### Criterion 2

*The section scanner and lint stay green and the recorded fidelity gate run still matches.*

- Observation: `sections:scan` exit 0 with the same fixture/legacy/error counts; biome on the scanner file reports no diagnostics beyond base (1 warning = `noPrototypeBuiltins` on `roleExists`, 2 infos = `useNodejsImportProtocol`, 0 errors); `internal-gate-function.test.ts` 21 pass including the fidelity replay and the `fidelity-gate.md` hash check.
- Product failure caught: removing the count check or the import in a way that errors the scanner or lint; any drift that breaks the recorded gate replay.
- Proof commands (all exist at base, criterion names them verbatim):
  - `bun run sections:scan` — seconds.
  - `bunx biome lint .claude/hooks/scripts/scan-section-shape-alignment.ts` — seconds (biome does not lint the `.js` gate).
  - `bun test --isolate ./.claude/hooks/tests/internal-gate-function.test.ts` — seconds.
- Rerun trigger: edits to `scan-section-shape-alignment.ts`, scanner fixtures, `verify-mockup-fidelity.js`, `fidelity-gate.md`, recording fixtures.
- Base results recorded at plan: `sections:scan` → `COMPLIANT`, `fixtures=6 violations=0 legacy_findings=1 scanner_errors=0` (`check plan-base-sections-scan: 0`); biome → `Found 1 warning / Found 2 infos`, `Checked 1 file`, exit 0 (`check plan-base-biome3: 0`); internal-gate → 21 pass 0 fail (`check plan-base-internal-gate: 0`).
- Conditions traced:
  - `bun run lint` stays green (design C) → D2 removes the only newly-unused import; the scanner-file lint proof above is the canary (an unused `SECTION_SHAPE_VOCABULARY` import would add a diagnostic over base); repo-wide `lint` runs inside `framework:verify:cheap` (`checks.cheap`) at implement end.
  - Scanner still catches a missing contract → D2 keeps the `existsSync` branch; fixture `expected_violations` cover the finding families — no fixture asserts scanner_error counts, so removing the count branch cannot trip `FIXTURE_EXPECTATION_MISMATCH`.
  - Recorded replay still matches → the replay copies the project and runs the live verifier; D1/D4 keep `section-intro`, `child-listing`, `body-prose` resolvable so `expect_exit: 0` and `[FINDING]` marker hold; `gate_file` hash target `fidelity-gate.md` is not edited.

## Env / grants

No `Missing:` lines in `akrogon status fidelity-role-source`; `env_names: []`, `grants: []`. No paid or model launches — no count lines needed.

## Notes for review

- Brief vs design: no conflict found.
- Serial-solo: every wave holds one unit, so implement-issue's rule has A implement the plan itself.
- Commit order: test file committed first (red at branch tip), product edit second.
- The `in`-flip run also supplies the design's "contract loads by require" check in-situ — kept as run evidence, not a separate criterion.
