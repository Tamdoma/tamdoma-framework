# Brief U5: dev-build-emdash + dev-build-astro

## 1. Goal

Plan decisions D11, D12, D13, D14. Clear all 7 program errors in `dev-build-emdash/scripts/write-profile.ts` (3), `dev-build-emdash/scripts/add-offer.ts` (1), `dev-build-astro/scripts/extract-template-family.ts` (2), `dev-build-astro/scripts/verify-variant-parity.ts` (1).

## 2. Acceptance criteria

1. Under the scratch config in §7, no error in the four owned files.
2. `write-profile.ts` binds `HTMLElement` to `node-html-parser`'s type file-wide.
3. `runAddOfferRoutes` accepts input without `deployEvidenceDir`.
4. `CompositionSection` accepts `image`/`variant`; the verify-variant-parity context spread types.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` lines 36 (import), 138–147 (`extractConsentBanner`), 159–185
- `node_modules/node-html-parser/dist/nodes/html.d.ts` (`export default class HTMLElement`, `parentNode: HTMLElement` non-nullable in node.d.ts)
- `.claude/skills/dev-build-emdash/scripts/add-offer.ts` lines 93–107 (`AddOfferInput`/`AddOfferCheckInput`/`AddOfferSchemaInput`), 729–740 (`runAddOfferRoutes` — confirm it never reads `deployEvidenceDir`), 1069–1080
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` lines 106–119 (`CompositionSection`), 559–573
- `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts` lines 269–274

## 4. Change list and interfaces

- `write-profile.ts` (D11): `lib: DOM` makes bare `HTMLElement` resolve to the DOM interface; this file means the parser's. Change `import { parse } from "node-html-parser";` to `import { parse, type HTMLElement } from "node-html-parser";` — every `HTMLElement` annotation in the file then binds the parser's class (`querySelectorAll` returns its `HTMLElement`, `parentNode` is non-nullable `HTMLElement` with `tagName`, `body` narrows to it, `extractConsentBanner` compiles). Also drop the now-redundant `as HTMLElement` at line 141 (`let el = markers[0];`). Keep `el.parentNode !== null` runtime check as-is (detached nodes).
- `add-offer.ts` (D12): `runAddOfferRoutes` never reads `deployEvidenceDir` — change its parameter type `AddOfferSchemaInput` to `Omit<AddOfferSchemaInput, "deployEvidenceDir">`. The CLI route at 1078 then needs no extra guard.
- `extract-template-family.ts` (D13): add to `CompositionSection`: `image?: unknown;` and `variant?: string;` (the composition file can carry both; `isRecord(section.image)` and `section.variant === 'image'` then compile).
- `verify-variant-parity.ts` (D14): annotate the destructured list as `[string, { reducedMotion: "reduce" } | { javaScriptEnabled: false }][]` so the `...ctxOpts` spread is over a named union (TS2698). If the annotation alone doesn't fix inference, split into two `newContext` calls with inline literals — same behavior; report which you used.

## 5. Do-not, reasons and exceptions

- Ban list: no `@ts-*`, `as unknown as`, non-null `!`, `any`. `unknown` in D13's `image?: unknown` is required — `any` is banned but `unknown` is not.
- Do not add a `--deploy-evidence-dir` requirement to the `routes` subcommand (it would change CLI behavior for a value the function ignores).
- write-profile.ts has a sibling leaf (emdash-routes) editing lines 60 and 419–534 — touch ONLY lines ~36, 141–143; leave the loop body and everything else byte-identical.
- Write/edit no test. Mismatch if D11's import shadows something the file needs from DOM globals (it shouldn't — check `document`/`window` usage first; if found, return a mismatch).
- Restating: return a mismatch with evidence rather than changing scope.

## 6. Ordered steps

1. Check `write-profile.ts` for DOM-global usage (`document`, `window`, `Element`, `Node` unqualified) before the import change.
2. Write `tsconfig.plan-scratch.json` per §7; baseline grep.
3. Apply §4 edits.
4. Re-run; confirm clean.
5. Delete scratch. Commit: `git commit -am "U5: parser HTMLElement import, routes input omit, section fields, ctx spread union"`.

Advisory: 4 files, under 18 turns.

## 7. Commands

Scratch config `tsconfig.plan-scratch.json`:

```json
{ "extends": "./tsconfig.base.json", "compilerOptions": { "lib": ["ES2023", "DOM", "DOM.Iterable"], "module": "ESNext", "moduleResolution": "bundler", "forceConsistentCasingInFileNames": true, "isolatedModules": true, "allowJs": true, "allowImportingTsExtensions": true, "types": ["bun"] }, "include": [".claude/skills/**/*.ts", ".claude/shared/**/*.ts"], "exclude": ["node_modules", ".claude/**/*.test.ts", ".claude/**/test/**", ".claude/**/tests/**", ".claude/**/fixtures/**", ".claude/skills/dev-build-astro/kit/**"] }
```

- Baseline: `node_modules/.bin/tsc --noEmit -p tsconfig.plan-scratch.json 2>&1 | grep -E 'write-profile|add-offer|extract-template-family|verify-variant-parity' | wc -l` → expect 7.
- Proof: `akrogon run-check --name u5-verify -- sh -c 'node_modules/.bin/tsc --noEmit -p tsconfig.plan-scratch.json 2>&1 | grep -E "write-profile|add-offer|extract-template-family|verify-variant-parity"; test $? -eq 1'` → exits 0, empty grep.
- Report `node_modules/.bin/tsc --noEmit -p tsconfig.plan-scratch.json 2>&1 | grep -c 'error TS'` (≤69; flag any new site).

## 8. Done-when, evidence and report

Files clean, commit landed. Report commit ID, counts, run-check line, and for write-profile the DOM-globals check result.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
