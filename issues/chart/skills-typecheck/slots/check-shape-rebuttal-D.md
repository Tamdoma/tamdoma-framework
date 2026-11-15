# check-shape rebuttal: slot D

HEAD c511720e62, tsc 5.9.3, 2026-11-14. All evidence below is measured today in the main checkout with scratch configs unless marked.

## R1. E2 attributes a number to D that D did not measure

Point: "`lib: ["ES2023"]` alone: 182 to 186 errors, about 95 false TS2304/TS2584 (A,B,C,D)".

Position: my figure is 94 errors in 29 files (91 plus 3), re-run for this rebuttal with `types: ["bun"]` and the kit patterns out. The 3 are TS2339 `Headers.entries` in `dev-build-emdash/scripts/verify-go-live.ts` and TS2488 twice in `test-verify/scripts/measure-text-contrast.ts`. I see no TS2304 or TS2584. I cannot explain the 182 to 186 from the merged notes alone. The pick does not change. Write the E2 line as "94 (D) to 186 (A,B,C)" or drop D from it.

## R2. Missing pitfall: a named hooks `include` line is cancelled by the `.claude/**` exclude scope

Point: Q3 "one named `include` line (A,C)" together with Q2 "glob scope `.claude/**` (A,B)".

Position: `exclude` filters `include` entries, named paths too. With `.claude/**/fixtures/**` in `exclude` and the hooks fixture file named in `include`, the file is not in the program (`--listFilesOnly`: 0 matches). With the `.claude/skills/**` scope it is (1 match). So A's two picks contradict each other: the line would sit in the config and check nothing. If the named include wins, the scope must be `.claude/skills/**`. The `.claude/**` scope changes nothing else: the two programs differ by that one file only.

## R3. Kit glob: still `pattern-*.ts`

Point: "whole `dev-build-astro/kit/**` (A,C), covers a future non-`pattern-` client file".

Position: the whole-folder glob drops 3 clean non-pattern modules that no checked script imports: `kit/section-content.ts`, `kit/emdash/site-settings.ts`, `kit/emdash/sitemap-builder.ts`. Both globs give the same 91 errors in 27 files. These 3 are plain TypeScript that compiles here, so excluding them removes a check with no failure behind it. A future client-only file without the prefix fails cheap on the leaf that adds it, with a TS2307 naming `astro:*`, and the fix is the prefix. That is the check working, not a gap.

## R4. Hooks fixture file: still drop

Point: "it passes and is not redundant" (A,C).

Position: it passes, and `test:backlink-audit-spine` in cheap executes it on every run through `replay.ts:226`. Its 52 sibling fixture files have never been type-checked. A named hooks path in the skills config is the first entry of a new list, which is the part this chart removes. I agree it belongs in the operator line with the other 40 files (E9).

## R5. `node_modules` exclude line: still drop, with a sharper reason

Point: "stays (A,B,C)".

Position: the entry `"node_modules"` resolves to the root folder only. The root folder is outside both `include` globs, so the line excludes nothing. It also would not catch a nested `node_modules` under a skill, which is the only case that could matter. Tier for the root-only resolution: documentation from memory (tsconfig `exclude` patterns resolve relative to the config file), not re-measured. Low stakes: if A keeps it, nothing breaks.

## R6. `forceConsistentCasingInFileNames`: still drop, confidence now high

Point: E4 marks my default claim low confidence.

Position: measured now. `ts.optionDeclarations` in the installed TypeScript 5.9.3 reports `defaultValueDescription: true` for this option. The line restates the default. Low stakes: keeping it changes no result.

## Now agree

- `**/tests/**` and `*.spec.ts`: no change, I stay with C.
- `DOM.AsyncIterable` (C): no objection, same error set per E2. I would leave it out as a part with no job today.
- Consumer reach: E13 answers my Q8.
