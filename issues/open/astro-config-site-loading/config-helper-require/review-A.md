# Review A — config-helper-require

Base: aac40283dedd0dc1d965e7de6b30d4ea018ca723
Reviewed head: c9833dd4091907ea7822f48e76df7cf93b1bad0a
Evidence: implementation/report.md run table (19 green run-check logs), `akrogon verify` receipt d7b164b3; emdash-conversion known-red judged by identical base reproduction (stated in report, matches the recorded logs).
Diff reviewed: `aac40283d..HEAD` (98 files, +4092/−101).

## Verdict: fix

## Fixes

### F1 — stepHelperLoading classifies ESM helper imports the rewriter cannot consume, then emits a false `applied`

`.claude/skills/dev-build-astro/scripts/migrate-to-baseline.js` — `classifyHelperLoadingShape` (~line 218) matches ESM helper imports with `HELPER_IMPORT_RE`, which is not anchored to line shape. `stepHelperLoading` (~line 561) removes lines only when they match the stricter `^import <name> from './<helper>.cjs';$` regex.

Realistic source: an operator-authored or hand-edited `astro.config.mjs` carrying `import buildOrigin from './build-origin.cjs'; // keep for later` (trailing comment), a line without the semicolon, or an indented import — ordinary edits of a config the migrator consumes.

Consequence today, reproduced by tracing both regexes:

- `classifyHelperLoadingShape` returns `state: 'esm'` on `import buildOrigin from './build-origin.cjs'; // keep me`, while `stepHelperLoading`'s per-line match consumes 0 lines. Verified: classifier sees 1 ESM import, rewriter matches 0.
- With no `const require = createRequire(...)` bound, `keep.splice(insertAt, 0, ...)` runs with `insertAt === -1`, splicing the createRequire block before the last line (not at the first import site); with `bindingLines` empty the output keeps the ESM import and gains a stray `const require = createRequire(import.meta.url);` — report says `applied` while the config still carries the buggy ESM form.
- The candidate `astro build` then fails `MIGRATION_CANDIDATE_UNBUILDABLE` with the masked `require is not defined` error this leaf exists to remove, instead of the designed `PREFLIGHT_UNRECOGNIZED_SHAPE` refusal; or, in the mixed-shape case (canonical line plus a commented/semicolon-free duplicate of the same name), the emitted config declares the identifier twice (ESM import kept + `const <name> = require(...)` added) and fails at build with a duplicate-declaration SyntaxError.

Criterion hit: decision 2a — the migrator auto-rewrites the ESM form and refuses what it cannot recognize; here it reports `applied` while leaving the stale shape in place, the silent-rewrite-into-broken-output outcome the refusal contract is designed to prevent. Fix direction (either is sufficient): make `classifyHelperLoadingShape` count only the canonical line the rewriter consumes (non-canonical spellings become `unrecognized` and halt), or make `stepHelperLoading` rewrite any line matching `HELPER_IMPORT_RE`. A red-first case in `version-migration/run.js` (e.g. trailing-comment ESM origin expecting `PREFLIGHT_UNRECOGNIZED_SHAPE` or a clean rewrite) should come with the repair.

## Nits

### N1 — `analyzeHelperLoading` reports every finding at `line: 1`

`helper-loading-check.js` `finding()` hardcodes `line: 1`, matching the house style of `site-url-check.js` and `sitemap-finalizer-check.js` but less precise than an AST node position would allow. Deferred: consistent with existing consumers (`{file, line, detail}` shape preserved); promotion evidence would be a gate consumer needing true line numbers.

### N2 — `bindingCount` in `classifyHelperLoadingShape` accepts only the exact spelling `createRequire(import.meta.url)`

`createRequire( import.meta.url )` or other whitespace variants count as zero bindings, so a config with `const require = createRequire( import.meta.url )` plus `require` calls classifies as bare-require → `unrecognized` → refused. Deferred: the refusal is the safe direction (no silent wrong output), the kit emits the canonical spelling, and an unusual hand spelling landing in `PREFLIGHT_UNRECOGNIZED_SHAPE` is honest. Promotion evidence: a real origin carrying the spaced form being refused.

## Doc pass

Changed-behavior docs opened: `kit/README.md` step 3, `subroutines/finalize/page-assembly-finalize.md` step 2, `subroutines/phases/environment-check.md` 3B-2/3C-3, `subroutines/phases/post-build-gate.md` checks 26–28 lines, `subroutines/phases/version-migration.md` preflight/step lists — all consistent with the landed code; no dead pointers found. No `AREA.md` in the diff.

## Checks/commands rerun

None — no code change this pass, and the report's proof table is complete and current against head `c9833dd4` (each proof's inputs committed before the run that logged it).
