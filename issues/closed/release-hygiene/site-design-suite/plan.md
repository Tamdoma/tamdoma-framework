# Plan: site-design-suite

Brief: `/home/ivan/Work/infra/tamdoma/framework/issues/open/release-hygiene/site-design-suite/brief.md`
Design: `design.md` same folder. No `Open for the plan:` questions; Q1 below is the design's taken answer carried into decisions.

## Decisions

- D1 — Wire both files into the existing `test:homepage-design` script, keeping `--isolate` (design Q1; new script rejected at charting).
  - `package.json` `test:homepage-design`: `bun test --isolate ./.claude/skills/design-satellite-homepage/test/ ./.claude/skills/_shared/libraries/site-design.test.ts ./.claude/skills/_shared/scripts/check-site-design.test.ts`
  - The unwired pair moves to an explicit-arg list (directory arg + two file args in one invocation) so `expandScriptFiles` covers them by name; a directory arg over `.claude/skills/_shared/` would sweep in foreign test files (recording-*.test.ts and others live there and sit under other scripts — the twice-reached guard would fire).
- D2 — Rename the stale contact case and assert the current rule (design Q1, B F6). In `site-design.test.ts`, `the contact rule: ... action allowed` becomes `the contact rule: exactly one form with name/email/message; action refused` and the `/sent` block asserts `hasRule(violations, 'SITE_PACKAGE_CONTACT_FORM', 'action')`. Validator detail at `site-design.ts:483` is `contact.html: form must have no action attribute`.
- D3 — Delete `check-site-design CLI > a valid site exits 0` from `site-design.test.ts`; its synthetic package fails the CLI's page-render stage (8027c954b). Cover: `design-instructions.test.ts` "published generic, list and chrome bindings pass the real save check" stages complete committed site inputs (criterion 3). The `writeSite` helper stays — the two remaining CLI cases use it. (Deletes a false expectation per the test rule: expectation contradicts the real CLI boundary.)
- D4 — New unwired-test guard inside the verify-aliases closure test (design Q1 + correction):
  - Candidates: `git ls-files` in the worktree (tracked test paths, staged-but-uncommitted included — a leaf's planted file must be added to commit, so it is tracked at verify time), under `.claude/` or `integrations/`, named by existing `isTestFileName` (specs included), absent at the same path in `baseTree` (rename counts as new).
  - Refused when absent from `coreCoverage(current, 'framework:verify', worktreeTree)` keys and not in the existing `allowedOrphans` set. Failure message names the file, matching `findOrphaned` output shape.
  - `AKROGON_BASE` unset → the new check contributes `[]` (no-op), per correction. akrogon sets `AKROGON_BASE=<merge-base>` for every run-check and pane env (config.ts:392, next.ts:572), so the guard is live in leaf worktrees and `akrogon verify`, and inert under a bare `bun run framework:verify`.
  - New helpers beside the existing ones: `listTrackedFiles(root)` (spawnSync `git ls-files`, throw on failure like `baseTree`) and `unwiredNewTests(candidates, base: TreeAccess | null, coverage, allowedOrphans)`. Guard reads package.json and trees only through `coreCoverage`/`baseTree`/`worktreeTree`/`isTestFileName` — no hand-copied script or file lists.
  - The closure test gains an `unwired` key in its `{ missingCheap, orphaned, missingNames }` expectation.
  - `allowedOrphans` stays inside the closure test; the unit test passes its own set, isolating the guard mechanism from the live list.

## Read-first

- `.claude/skills/_shared/libraries/site-design.test.ts` — stale contact case (line ~292), CLI describe + `writeSite` (line ~300+).
- `.claude/skills/_shared/libraries/site-design.ts:476-489` — `checkContactForm`, the action rejection detail text.
- `.claude/skills/_shared/scripts/check-site-design.test.ts` — unchanged; wiring-only consumer (criterion 3's cover lives here: "the committed packages pass the save check silently").
- `.claude/skills/_shared/scripts/check-site-design.ts` — CLI: validateSitePackage + checkPackageRender + checkPackagePagesRender; why the synthetic case is obsolete.
- `.claude/hooks/tests/verify-aliases.test.ts` — `manifestAt`, `coreCoverage`, `baseTree`, `worktreeTree`, `findOrphaned`, `isTestFileName`, `allowedOrphans` (line ~390).
- `package.json` — `test:homepage-design`, `framework:verify:rest-c` (the step's lane).
- `.claude/skills/design-satellite-homepage/test/design-instructions.test.ts:123` — the named criterion-3 cover.
- `docs/reference-index.md`, `learnings/LESSONS.md` — grounding; no applicable lesson this leaf.

## Interfaces

- `unwiredNewTests(candidates: string[], base: TreeAccess | null, coverage: Map<string, string[]>, allowedOrphans: Set<string>): string[]` — in `verify-aliases.test.ts`.
- `listTrackedFiles(root: string): string[]` — in `verify-aliases.test.ts`; `git ls-files`, `cwd: root`, `maxBuffer` 64 MiB, throws on non-zero like `baseTree`.
- package.json `test:homepage-design` — explicit path list above.

## File checklist — serial-solo (one unit, A implements; implement-issue single-unit rule)

Test edits committed at plan.synthesis: `2d288cbf6`.

- U1 (the only unit):
  - `.claude/skills/_shared/libraries/site-design.test.ts` — rename contact case + action-refused assertion (D2); delete "a valid site exits 0" (D3). Committed at plan.synthesis.
  - `.claude/hooks/tests/verify-aliases.test.ts` — D4 helpers, closure `unwired` key, new scratch-repo unit test. Committed at plan.synthesis.
  - `package.json` — `test:homepage-design` arg list (D1). The only implement-phase edit; no test files touched.
  - `.claude/skills/_shared/scripts/check-site-design.test.ts` — no content change; wired by the script (criterion 3 proof lives in its existing green tests).
  - Shared test resources: none beyond repo fixtures (scratch git repo is per-test in os.tmpdir).
  - Docs: none affected — the closure test names itself; no agent or human doc describes verify file coverage.

## Criterion verification

Each criterion's proof command is run through `akrogon run-check`. Red evidence recorded inline.

### C1 — Both site-design test files run green inside `framework:verify`, each reached by one step

- Observation: `expandScriptFiles(current, 'test:homepage-design', worktreeTree)` covers both paths exactly once across the verify closure (closure test `no test file is reached twice` guards the "one step" half); the script itself exits 0 reaching both files.
- Before: `bun run test:homepage-design` never touches either file (files unreached since 2026-10-26, issue #447). After: both run, 0 failures.
- Product failure caught: a test file silent outside verify — exactly this leaf's defect class.
- Command: `akrogon run-check --name c1-homepage-design -- bun run test:homepage-design` (seconds). Rerun trigger: any change to `package.json` scripts or the two test files.

### C2 — Contact form with `action` rejected as SITE_PACKAGE_CONTACT_FORM on the action detail

- Observation: renamed case asserts `hasRule(violations, 'SITE_PACKAGE_CONTACT_FORM', 'action')` after `validateSitePackage`. Before: the case asserted `action` allowed (red since 773deea1a). After: refused naming action.
- Command: `akrogon run-check --name c2-contact-action -- bun test --isolate ./.claude/skills/_shared/libraries/site-design.test.ts` (seconds).
- Deliberate-break red (recorded): scratch edit removing the `hasAttribute('action')` push at `site-design.ts:482` turned the renamed case red — `check c2-contact-action: 1 .../check-c2-contact-action-1793221971609-1986859.log` (`Expected: true / Received: false` at the action assertion); edit reverted, file green — `check c2-contact-action: 0 .../check-c2-contact-action-1793221978203-1987128.log`.
- Rerun trigger: any edit to `site-design.ts` contact handling or the contact case.

### C3 — Valid package with complete site inputs still passes the save CLI inside framework:verify

- Observation: existing `check-site-design.test.ts` "the committed packages pass the save check silently" (real staged site-1/site-2 roots + committed packages, exit 0 silent) and the named cover `design-instructions.test.ts` "published generic, list and chrome bindings pass the real save check" — both inside `test:homepage-design` after D1.
- Command: same as C1 (`c1-homepage-design`); rerun trigger: same.
- No new test; the deleted synthetic case is replaced by these real-input proofs.

### C4 — New unwired tracked test file fails the guard naming it; allowed-orphans entry passes; no base = no-op

- Observation (scratch-repo unit test, real git boundary): `git init` fixture; base commit; `git add` a new `.claude/x/unwired.test.ts`; `unwiredNewTests` names it with coverage `{}`; same file in `allowedOrphans` → `[]`; `base: null` (no AKROGON_BASE) → `[]`. Ancillary: file covered by a verify step → `[]`; unwired test outside `.claude/`/`integrations/` → `[]`; `.spec.` names count as candidates; `docs/` does not.
- Live side: closure test `unwired` key must equal `[]` on this branch (this leaf adds no new test file).
- Command: `akrogon run-check --name c4-unwired-guard -- bun test --isolate --test-name-pattern "unwired" ./.claude/hooks/tests/verify-aliases.test.ts` plus the full file run `akrogon run-check --name c4-verify-aliases -- bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts` (seconds each).
- Deliberate-break red (recorded): missing-helper red — `ReferenceError: listTrackedFiles is not defined`, `check c4-unwired-guard: 1 .../check-c4-unwired-guard-1793221950519-1975498.log`; break red — `unwiredNewTests` returning `[]` unconditionally turned the planted-file refusal red (expected the two names, got `[]`), `check c4-unwired-guard: 1 .../check-c4-unwired-guard-1793221963777-1985491.log`; reverted, green — `check c4-unwired-guard: 0 .../check-c4-unwired-guard-1793221960840-1984746.log` and full file `check c4-verify-aliases: 0 .../check-c4-verify-aliases-1793221978112-1987130.log` (29 pass).
- Rerun trigger: edits to the guard helpers, `coreCoverage`, or package.json coverage-changing script edits.

## Condition checks (decisions × criterion conditions)

- D4 refusal (must refuse unwired new file): case = planted `unwired.test.ts`, coverage `{}` → names the file. Red by `return []` break — recorded.
- D4 orphan exemption (must not refuse a listed file): case = planted file in `allowedOrphans` → `[]`. Same break shows red.
- D4 no-base no-op (must not refuse when base unset): case = `base: null` → `[]`. Same break shows red.
- D4 directory bound (must not refuse outside `.claude/`/`integrations/`): case = planted `docs/notes.test.ts` unwired → `[]`. Same break shows red.
- D2 action detail (assertion must observe the action rejection, not the form-count rejection): `hasRule` needle `'action'`; a bare valid form + `action` produces detail `form must have no action attribute` only from the action branch — the form-count branch can't reach it (exactly one form). Red by deleting the action push — recorded.
- D1 single-step reach (each file under exactly one step): existing `no test file is reached twice across cheap+core scripts` reuses `coreCoverage`; a double reach cannot survive it — no new case (traced reason).
- D3 deletion cover: cover named in brief/plan and asserted by its own existing test — traced, no case.
