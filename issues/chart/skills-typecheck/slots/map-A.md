# Map A: skills-typecheck (#621)

HEAD 25067ae595. Commands run read-only from the repo root; scratch lists under /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/f26be65d-2120-40eb-9ef2-bdcdb0de89c0/scratchpad/. tsc 5.9.3.

## Findings

- F1 Reproduced. `skills:typecheck` (package.json) passes 131 explicit files to `tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun`. One listed file is not under `.claude/skills` (`.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/build-slice-technical-pack.ts`). Neither reported file (`arch-create-ia/scripts/check-keyword-duplicates.ts`, `write-content/scripts/map-unit-types.ts`) is listed. The current run takes 4.3 s and exits 0.
- F2 `git ls-files '.claude/skills/**/*.ts'`: 1106 files = 713 non-test sources, 371 tests (`*.test.ts` or under `tests/`), 20 under `fixtures/`, 2 `.d.ts`. 976 are unlisted: 613 sources, 343 tests.
- F3 With the list's flags over all 713 non-test sources: 267 errors in 65 files, 7.2 s. By folder kind: `scripts/` 89 errors in 27 files (setup-core.ts 30, `_shared/scripts/batch-lane.ts` 11, `_shared/scripts/inject-context.ts` 7, extract-template-family.ts 5, ...), `test/` helper and fixture-site files that are not `*.test.ts` 155 in 30, `kit/` templates 20 in 6, other 4 in 2 (one is `integrations/_internal/registry.ts`, pulled in by import). Main classes: TS2307 33 (mostly `astro:content`, `astro:middleware`, `@emdash-cms/cloudflare/worker`: consumer-site templates and fixture sites that only compile inside an Astro project), TS2322 32, TS2339 30, TS18048 27, TS7006 19, TS2345 18. So shipping dispatch scripts (batch-lane.ts, inject-context.ts) carry real latent strict-mode errors today.
- F4 Tests: the same flags over the 371 test files: 604 errors in 101 files. `tsconfig.hooks.json` excludes `.claude/**/tests/**`; `tsconfig.tests.json` checks hooks tests with `strict: false`. Precedent: tests are not strict-checked in `framework:verify:cheap`.
- F5 `tsconfig.skills.json` (include `.claude/skills/**/*.ts`, `.claude/shared/**/*.ts`) is referenced by no script or doc outside issues/. `tsc -p tsconfig.skills.json` stops on TS2688 `'@types'`: the cause is the symlink `node_modules/@types/@types -> node_modules/@types`. With no `types` option tsc loads every folder under `node_modules/@types` as an automatic type package, and the `@types` folder has no index. `"types": ["bun"]` in the config removes it (TypeScript docs, tsconfig `types`: "By default all visible @types packages are included"; https://www.typescriptlang.org/tsconfig/#types, read 2026-11-14).
- F6 Other skill coverage: `test:migrate-deploy-workers:typecheck` lists its own deploy files (runs in rest-d at merge); `tsconfig.hooks.json` includes `dev-render-satellite/scripts/ambient.d.ts`. Two lists over the same tree.
- F7 Blocking: `issues/config.yaml` `checks.cheap` is `bun run framework:verify:cheap`, which runs `skills:typecheck`. Widening it changes what blocks for every leaf: signpost 4a puts that on the needs sheet (N4).
- F8 Collisions: the type fixes touch `_shared/scripts/batch-lane.ts` and `inject-context.ts` (used by every batch skill) and `write-satellite-content/scripts/predeploy-dilutor-swap.ts` (open leaf deployed-dilutor-swap is in check.review on that skill). File overlap never orders work; a rebase handles it.
- F9 The source carries lesson history `learnings/history/2026-11-13-skills-typecheck-fixed-list.md`; the leaf that removes the fixed list owns the complete stop and needs a retirement criterion naming that path.
- F10 No external operation is involved. Every proof is a local `tsc` run.

## Forks

- Q1 What does the check cover, and what owns the file set? O1 (recommended) one config: `tsconfig.skills.json` with `types: ["bun"]`, include `.claude/skills/**/*.ts`, exclude tests, `fixtures/`, `kit/` templates and the Astro fixture-site trees; `skills:typecheck` becomes `tsc --noEmit -p tsconfig.skills.json`; the 131-file list is deleted (and the deploy list folds in if its flags match, `resolveJsonModule` aside). O2 keep the list and add a scan that fails when a skill script is unlisted (two parts, the list stays a second record). O3 shell glob in package.json (no config, flags stay duplicated).
- Q2 What happens to today's 267 errors? O1 (recommended) the same leaf fixes the 89 `scripts/` errors and the `test/` helper errors that are real code, and excludes trees that only compile inside a consumer Astro project; no exclusion list of failing files. O2 an exclusion list of today's failing files that may only shrink (a third record, invites never shrinking). O3 `// @ts-nocheck` per file.
- Q3 Tests in or out? O1 (recommended) out, matching `tsconfig.hooks.json`; 604 errors in 101 files is its own job. O2 in under `strict: false` like `tsconfig.tests.json`.
- Q4 How are consumer templates checked (`kit/`, fixture sites)? O1 excluded with the reason that they compile in the consumer's Astro build; O2 a second config with Astro's types. Needs a check on whether any existing test builds those sites.
- Q5 Leaves: O1 one leaf (config, fixes, list deletion, retirement) since the fixes and the switch only prove together; O2 fixes first, switch second.

## Pitfalls

- Fixing 267 errors by casts (`as any`, `!`) hides real bugs: the leaf fixes types at the source; casts only where an outside shape is parsed.
- Behavior change while fixing types in dispatch scripts: the leaf's proof is the existing tests of those scripts staying green.
- Run time: +3 s on cheap (4.3 s to about 7 s measured).
- Consumers vendor `.claude/`: tsconfig.skills.json ships to them; it changes nothing at runtime.

## Split

One chart, one leaf (Q5 O1), waiting on an N4 late item for the block change.
