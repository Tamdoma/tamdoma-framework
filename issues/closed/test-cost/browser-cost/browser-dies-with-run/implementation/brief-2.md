# brief-2 — W2-U1 playwright lanes + leaf wiring (D4, D8)

## 1. Goal

Tag every Playwright-test lane so its browsers carry the owner/run env tags the
wave-1 helper spawns, and wire the new leaf script — plan decisions D4 and D8.

## 2. Numbered acceptance criteria

1. Every `playwright.config.ts` below calls `ensureBrowserOwner()` at config
   load and sets `use.launchOptions.env = { ...process.env, ...launchOptionsEnv() }`:
   - `.claude/skills/_shared/subroutines/validation/fixtures/formspark/playwright.config.ts`
   - `.claude/skills/dev-build-astro/test/action-activation/playwright.config.ts`
   - `.claude/skills/dev-build-astro/test/hero-small-h1/playwright.config.ts`
   - `.claude/skills/dev-build-astro/test/lead-trigger/playwright.config.ts`
   - `.claude/skills/dev-build-astro/test/mpa-navigation/playwright.config.ts`
   - `.claude/skills/test-audit-design-impeccable/test/motion-probe/playwright.config.ts`
   - NEW `.claude/skills/dev-build-astro/test/declared-surfaces/playwright.config.ts`
   - NEW `.claude/skills/dev-build-astro/test/emdash-kit/playwright.config.ts`
   - NEW `.claude/skills/dev-build-emdash/test/playwright.config.ts`
   - NEW `.claude/workflow/scripts/e2e/playwright.config.ts`
2. Helper resolution in every config:
   `const helperPath = process.env.TAMDOMA_BROWSER_HELPER ?? fileURLToPath(new URL(<relative path>, import.meta.url))`
   then `const { ensureBrowserOwner, launchOptionsEnv } = await import(pathToFileURL(helperPath).href)`.
   Relative path per config:
   - fixtures/formspark: `../../../../libraries/browser-owner/index.mjs`, and the
     import is guarded — wrap the helper load + `ensureBrowserOwner()` so a
     missing helper file leaves `launchOptionsEnv` undefined and the config
     still loads (consumer repos copy this fixture without `_shared`); when
     undefined, `launchOptions.env` gets `{ ...process.env }` only.
   - dev-build-astro/test/*: `../../../_shared/libraries/browser-owner/index.mjs`
   - dev-build-emdash/test: `../../../_shared/libraries/browser-owner/index.mjs`
   - test-audit-design-impeccable/test/motion-probe: `../../../_shared/libraries/browser-owner/index.mjs`
   - workflow/scripts/e2e: `../../skills/_shared/libraries/browser-owner/index.mjs`
3. New configs are minimal copies of the sibling configs' shape (defineConfig,
   `testDir: '.'`, `testMatch` matching the lane's spec names
   (`e2e.spec.ts`/`*.spec.mjs` as fits the dir), `workers: 1`, `reporter: [['list']]`,
   `use.launchOptions.env` as above, `projects: [{name: 'chromium'}]`). Do not
   copy trace/output flags — scripts already pass `--trace`/`--output`.
4. `package.json`: `test:e2e:satellite-live-replay`,
   `test:e2e:satellite-update-replay`, `test:e2e:emdash-kit`,
   `test:e2e:declared-surfaces`, `test:e2e:emdash-conversion` each gain
   `--config <dir>/playwright.config.ts`; add
   `"test:browser-owner": "bun test --timeout=240000 ./.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts"`
   and append `test:browser-owner` to `framework:verify:cheap`'s sequential list.
5. `.claude/workflow/scripts/test-changed-ownership.json` gains
   `"test:browser-owner": ".claude/skills/_shared/libraries/browser-owner/"`.
6. `run.js` files that spawn `playwright` export the helper env var:
   - `dev-build-astro/test/{action-activation,hero-small-h1,lead-trigger,mpa-navigation}/run.js`:
     `TAMDOMA_BROWSER_HELPER: path.resolve(sourceDir, '../../_shared/libraries/browser-owner/index.mjs')`
   - `test-audit-design-impeccable/test/motion-probe/run.js`: same resolution
     pattern through its own `sourceDir`.
7. `bun run test:changed-paths:write` regenerates
   `.claude/workflow/scripts/test-changed-paths.json`; commit whatever it emits.
8. The adoption case of the planned test goes green on your owned surface:
   `bun test ./.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts -t adoption`
   fails only on wave-2-U2 launch sites (chromium.launch offenders list), not on
   config, run-test-changed, or leaf-wiring clauses — verify by reading the diff
   of its expectations: your clauses (badConfigs, ensureRunOwner in
   run-test-changed, package.json scripts, ownership) must all be satisfied.
   NOTE: run-test-changed.ts is W1-U1's, not yours; if `ensureRunOwner` is not
   yet present when you run, that clause stays red and is recorded in
   `Unverified criteria`, not repaired by you.

## 3. Read-first list

- `.claude/skills/_shared/libraries/browser-owner/index.mjs` (wave-1 landed;
  read its exports before writing configs — if absent at your HEAD, the rebase
  you start on already has it)
- The six existing `playwright.config.ts` files listed above.
- `.claude/skills/_shared/libraries/fixture-install/index.mjs` — why
  TAMDOMA_BROWSER_HELPER exists (fixture copies can't reach `_shared` relatively).
- `dev-build-astro/test/hero-small-h1/run.js` (env-injection pattern for spawn env).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns exactly: the ten `playwright.config.ts` (6 edits + 4 new), `package.json`,
`.claude/workflow/scripts/test-changed-ownership.json`,
`.claude/workflow/scripts/test-changed-paths.json` (regenerated), the five
`run.js` files. Nothing else.

Helper exports used: `ensureBrowserOwner(): void`, `launchOptionsEnv(): Record<string,string>`.

## 5. Do-not, reasons and exceptions

- Do not touch any `*.spec.*` or `*.test.*` file — tests are planned by A; a
  spec needing changes is a mismatch.
- Do not touch `run-test-changed.ts`, `page-measure.mjs`, `browser-owner/*`, or
  any `chromium.launch` call site — other units own them.
- Do not add `trace`, `video`, `screenshot`, `outputDir`, `webServer`, or
  `use.baseURL` to the four NEW configs beyond what's listed — the leaf's
  sibling decisions (trace-on CLI flags, fixed-port sweep) are unchanged and
  belong to other leaves/units.
- Do not weaken or reformat existing config fields you don't need to touch.
- Do not stop processes by pattern; only pids you spawned.
- Restated: scope violations return as a mismatch with evidence, exceptions
  only via a revised brief from A.

## 6. Ordered steps

1. Read `browser-owner/index.mjs` exports; edit the six existing configs. ~8 turns.
2. Write the four new configs; update `package.json` scripts (5 `--config` +
   `test:browser-owner` + `framework:verify:cheap`). ~8 turns.
3. Update the five `run.js` env injections. ~6 turns.
4. Update `test-changed-ownership.json`; run `bun run test:changed-paths:write`;
   commit. ~4 turns.
5. Run the targeted command in section 7; repair your code until your clauses
   are green. ~4 turns.

## 7. Commands

- `bun install --frozen-lockfile --backend=copyfile` (once)
- `bun test ./.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts -t adoption`
- `bun .claude/workflow/scripts/test-changed-reads.ts` (reference check on your
  regenerated paths map)

## 8. Done-when, evidence and report

All section-2 criteria hold with pasted command output; the adoption case's
your-clauses are green; commit on this worktree's HEAD.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
