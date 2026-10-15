# brief-3 — W2-U2 direct-launch wrappers (D5)

## 1. Goal

Route every direct `chromium.launch(...)` call under `.claude/` through the
wave-1 wrapper `launchTestBrowser(chromium, opts)` so each browser carries the
owner/run env tags — plan decision D5.

## 2. Numbered acceptance criteria

1. These call sites use `launchTestBrowser(chromium, <same options object>)`
   with options unchanged:
   - `.claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts` :638/:640
     (keep the `try/catch` fallback: `try { pw = await launchTestBrowser(chromium, { channel: 'chromium', headless: true }) } catch { pw = await launchTestBrowser(chromium, { executablePath: '/usr/bin/chromium', headless: true }) }`)
   - `.claude/skills/dev-render-satellite/test/variant-geometry.test.ts` :136/:290
   - `.claude/skills/test-verify/scripts/measure-text-contrast.ts` :379
   - `.claude/skills/dev-build-astro/scripts/migrate-to-baseline.js` :883 (CJS —
     `require('../../_shared/libraries/browser-owner/index.mjs')` if bun's
     require resolves the ESM module, else `await import()` at the call site;
     verify whichever you keep actually runs)
   - `.claude/skills/dev-build-astro/scripts/motion-runtime-fixtures.js` :97 (CJS, same rule)
   - `.claude/workflow/scripts/e2e/mockup-video-playback.spec.mjs` :375
   - `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` :750
   - `.claude/skills/arch-create-analytics-config/scripts/verify-offer-tracking.ts` :131
   - `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts` :190
   - `.claude/skills/dev-build-emdash/scripts/add-offer.ts` :810
   - `.claude/skills/dev-build-emdash/scripts/admin-session.ts` :354
   - `.claude/skills/dev-build-emdash/scripts/freeze-check.spec.ts` :90
   - `.claude/skills/dev-build-emdash/scripts/setup-claim.playwright.ts` :143
   - `.claude/skills/dev-build-emdash/scripts/spine.ts` :730
   - `.claude/skills/dev-build-emdash/test/client-acceptance.test.ts` :192/:283
2. Import style matches each file's existing style: ESM files
   `await import(<rel>/browser-owner/index.mjs)` beside their existing playwright
   dynamic imports or a top-level static import where the file already statically
   imports libraries; CJS files `require`/dynamic-import as above. Compute each
   relative path from the file to `.claude/skills/_shared/libraries/browser-owner/index.mjs`.
3. `bun test ./.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts -t adoption`
   reports zero `chromium.launch(` offenders (the other clauses — configs,
   run-test-changed, leaf wiring — are other units' and may be red at your HEAD;
   your clause is the offenders list only).
4. `deploy-core.test.ts` :7569 (`chromium.launch.bind` mock) and files under
   `fixtures/` or `kit/pattern-*` stay untouched — the adoption scan exempts
   them and they are not launch sites.
5. `skills:typecheck` still passes for the `.ts` files you touched
   (`index.d.ts` ships the helper's types); if any file lacks an existing
   typecheck path, run `bun run skills:typecheck` and paste failures that name
   only your files.

## 3. Read-first list

- `.claude/skills/_shared/libraries/browser-owner/index.mjs` — the wrapper's
  signature: `launchTestBrowser(chromium, options) => Promise<Browser>`;
  options pass through except `env` which merges `{...process.env, ...(options?.env ?? {}), ...tags}`.
- The 15 files listed above (open each before editing; line numbers are from
  the base revision — find the real call).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern: `site-nav-e2e-run.ts`'s try/catch fallback is the only non-mechanical case.

## 4. Change list and needed interfaces

Owns exactly: the 15 files listed. Nothing else. Interface:
`launchTestBrowser(chromium, options)` from
`.claude/skills/_shared/libraries/browser-owner/index.mjs` — `chromium` is the
same `chromium` object each file already destructures from `@playwright/test`.

## 5. Do-not, reasons and exceptions

- Do not change launch options, channels, args, or surrounding try/catch logic —
  the swap is `chromium.launch(` -> `launchTestBrowser(chromium, ` with the
  options object moved inside, nothing more.
- Do not touch `*.test.ts` expectations, `deploy-core.test.ts`'s launch mock,
  `page-measure.mjs`, playwright configs, `package.json`, or `browser-owner/*` —
  other units own them; variant-geometry.test.ts and client-acceptance.test.ts
  are call-site edits only, never expectation edits.
- Do not touch files under `fixtures/` or `kit/pattern-*` — exempted.
- Do not add comments, refactors, or reformatting beyond the swap.
- Do not stop processes by pattern.
- Restated: scope violations return as a mismatch with evidence, exceptions
  only via a revised brief from A.

## 6. Ordered steps

1. Read the helper export; swap the 13 ESM sites (files with `import`). ~14 turns.
2. Swap the 2 CJS sites with the require-or-import rule. ~4 turns.
3. Run the adoption clause and `skills:typecheck`; repair your edits. ~6 turns.

## 7. Commands

- `bun install --frozen-lockfile --backend=copyfile` (once)
- `bun test ./.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts -t adoption`
- `bun run skills:typecheck`

## 8. Done-when, evidence and report

All section-2 criteria hold with pasted output; the adoption offenders list is
empty; commit on this worktree's HEAD.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
