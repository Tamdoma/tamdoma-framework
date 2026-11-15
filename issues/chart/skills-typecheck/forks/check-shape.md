# Check shape

## Question

Settled by the operator before this round (see Carries): `skills:typecheck` becomes `tsc --noEmit -p tsconfig.skills.json`, the 131-file list goes, tests, `fixtures/` and the dev-build-astro `kit/` pattern files stay out by one stated rule, and `test:migrate-deploy-workers:typecheck` and `test:redirect-continuity:tsc` go. What the one config holds is still open:

Q1. Compiler settings of `tsconfig.skills.json` beyond what it has today (`extends` `tsconfig.base.json`: target ES2022, strict, esModuleInterop, skipLibCheck, noEmit; own: module ESNext, moduleResolution bundler, forceConsistentCasingInFileNames, isolatedModules): which `lib` (base default, `ES2023` like `tsconfig.hooks.json`, or another set), `types: ["bun"]`, and do `isolatedModules` and `forceConsistentCasingInFileNames` stay?

Q2. The exact exclude rule that keeps tests, `fixtures/` and the dev-build-astro `kit/` pattern files out: which globs, and does it also name `*.spec.ts` and `*.playwright.ts`?

Q3. Where is each file checked once the list goes: `.claude/shared/**/*.ts` (3 files, already in `tsconfig.skills.json` `include`) and `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/build-slice-technical-pack.ts` (in today's list; `tsconfig.hooks.json` excludes `.claude/**/tests/**`)?

Q4. TS7016 (a `.ts` script importing an untyped `.js`/`.mjs` sibling or an untyped package such as `@babel/traverse`) and TS5097 (imports ending in `.ts`): config flags (`allowJs`, `allowImportingTsExtensions`), declaration files or `@types` packages, or edits to the importing files?

Q5. `ahrefs:typecheck` (`tsc --noEmit -p tsconfig.ahrefs.json`, run by no chain, red today): goes with its config, stays, or is fixed and wired?

### Carries

- Signposts: forks/signposts.md Taken 1a (fewer parts), 3a (replace a duplicated part with one simpler part), 4a (every change to what blocks is the operator's, needs sheet).
- Map: ../slots/map-merged.md.
- Related forks: [scope](scope.md) (taken), [backlog-and-leaves](backlog-and-leaves.md) (Q1 taken, Q2 open).
- Operator 2026-11-12, whole session: "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant."
- Operator 2026-11-14T08:38:23Z, door t3k, verbatim: "D3 yes", to the N4 late item for skills-typecheck in forks/signposts.md `## Needs` (whole-tree `tsconfig.skills.json`, list deleted, tests, fixtures and dev-build-astro kit pattern files out by one rule, real errors fixed before the switch with no exclusion list, and (b) the two merge-only tsc scripts go).
- Q3 and Q4 moved here from [scope](scope.md) on 2026-11-14 (A, reshape).

## Findings

Merged notes: ../slots/check-shape-merged.md (A,B,C,D blind notes check-shape-{A,B,C,D}.md); rebuttals check-shape-rebuttal-{B,C,D}.md. Corrections from the rebuttals: E2 "lib ES2023 alone" is 182 to 186 errors (A,B,C) and 94 (D, different exclude set); E4's casing measurement is C,D only (B measured `isolatedModules` only), and D measured the default as true in TypeScript 5.9.3 (`ts.optionDeclarations`); E8's two `dev-build-emdash/scripts` files dynamically import `chromium` from `@playwright/test` and are bun-run automation scripts, not runner suites (B); E9's 37-of-131 count is C's, the 4 `test/live` roots and "16 of 20" are B,D's. D R2: an `exclude` glob filters a named `include` path too, so a named hooks fixture line under a `.claude/**` fixtures exclude checks nothing.

Research: better-than-training throughout (scratch tsc 5.9.3 runs in the main checkout, 2026-11-14; TypeScript tsconfig reference pages for lib, types, exclude, allowJs, allowImportingTsExtensions, read 2026-11-14 by B,C). Consumer reach: `tsconfig.skills.json` reaches consumers through the generic release apply (`run-factory-update.ts:291` excludes only `root-files.ts` `SHARED_ROOT_PATHS`), A 2026-11-14.

## Taken

A's pick, 2026-11-14, under full autopilot (round printed in door t3k). Not operator words. Signposts 1a (fewer parts) and 3a (one simpler part) decided.

- Q1: 1a. `lib: ["ES2023", "DOM", "DOM.Iterable"]`, `types: ["bun"]`; `isolatedModules` and `forceConsistentCasingInFileNames` stay; no `resolveJsonModule` (bundler resolution sets it, C). Reason: browser-callback scripts need DOM, Bun runs ES2023, `types` removes TS2688 and pins TypeScript 6's default. Rejected: `lib: ["ES2023"]` alone (false DOM errors), no `lib` (ES2023 methods fail later), ESNext (diverges from hooks on shared files), `DOM.AsyncIterable` (no job today). Dissent: D would drop the casing flag as a restated default (kept: existing line, no cost).
- Q2: 2a. `exclude`: `node_modules` (existing line), `.claude/**/*.test.ts`, `.claude/**/test/**`, `.claude/**/tests/**`, `.claude/**/fixtures/**`, `.claude/skills/dev-build-astro/kit/**`. `*.spec.ts` and `*.playwright.ts` are not named. Reason: the operator's tests/fixtures/client-kit rule as folder globs; the dev-build-astro kit is client-site code compiled in client repos against their own Astro and EmDash versions, and the kit libraries framework scripts import stay checked by import (C R1). Rejected: `pattern-*.ts` only (B,D: keeps 3 passing modules but checks client-context code against the framework's installed versions, 402 more program files); naming `*.spec.ts` (only drops the bun-run `freeze-check.spec.ts`); all `kit/` folders (drops shipped fleet and placeholder-worker scripts). Dissent: B,D hold `pattern-*.ts`; D holds no `tests/` glob and no `node_modules` line.
- Q3: 3a. `.claude/shared/**/*.ts` stays in `include`. `build-slice-technical-pack.ts` leaves type checking under the operator's fixtures-out rule; cheap still runs it through `backlink-audit-spine/replay.ts`. Rejected: a named include line (a hooks path in the skills config is a new list's first entry, and the `.claude/**/fixtures/**` exclude would cancel it, D R2); `tsconfig.hooks-tests-fixtures.json` (TS1343 under commonjs). Dissent: C holds the named line.
- Q4: 4a. `allowJs: true` (no `checkJs`), `allowImportingTsExtensions: true`, devDependency `@types/babel__traverse`. Reason: 15 of 16 import errors go with no file edits, 9 import-reached JS files enter, no time cost; JS internals stay unchecked as today. Rejected: `.d.ts` sidecars, editing the 7 imports, converting JS, an ambient `declare module`, `checkJs`. Binding: the fix leaf runs the config after installing the package (shape unmeasured, D).
- Q5: 5a. `ahrefs:typecheck` and `tsconfig.ahrefs.json` are deleted in the switching leaf; not a change to what blocks (no chain runs it). Rejected: keep; fix and wire.
- Correction recorded (not a park): the approved rule takes 41 test and fixture files out of type checking (37 listed `skills:typecheck` roots and 4 `test/live` roots of `test:migrate-deploy-workers:typecheck`); 16 of the 20 merge-only roots move into cheap. All 41 are test or fixture files inside the operator's "Test files, `fixtures/` ... stay out" approval; appended to the N4 row in the signposts original.
