# Repair brief: review-B F6 — converted layout preserves overlay import path and prop bindings

## 1. Goal

Repair the remaining defect from review finding F6 (leaf `site-chrome-once`): the first fix emits the kit's fixed `../components/<Name>.astro` import and a bare `<Name />` mount. A real source layout mounts overlays from nested paths with props (Buffalo: `import ActionBar from '../components/overlays/ActionBar.astro'` + `<ActionBar phone={office.phone} phoneHref={office.phoneHref} />`). The converted layout must carry the source's own import specifier, the source's own mount element with its props, and every frontmatter binding those props reference — never a dead import or a mount whose identifiers are unbound.

## 2. Numbered acceptance criteria

1. In `write-profile.ts` (layout-substitution block ~line 400, where `let layout` is built), replace today's fixed-import/fixed-mount strip logic: for each overlay name in `["ActionBar", "ContactPopup"]`, find the source layout's import of a specifier ending `/<name>.astro` or `/<name>` in `oldLayout`, capture its imported local name, the full import line, and the first `<LocalName ... />` mount element in the source body.
2. When the source carries the import and the mount: emit the source import line verbatim (its own specifier — nested paths survive), emit the source mount element verbatim in place of the pattern's `<Name />` line (props retained), and hoist into the generated frontmatter every binding the mount element's expressions need, transitively: the source frontmatter statements (`const`/`let`/`function`/import statements) that bind each free identifier, plus the imports their own expressions need, recursively. Skip identifiers already bound by the emdash pattern's own frontmatter (`seo`, `siteName`, `nav`, `footerNav`, `chrome`, `favicon`, `lang`, `JSON_LD_BY_ROUTE`, `jsonLdBlocks`, `ANALYTICS_HEAD`, `ANALYTICS_BODY`, `ANALYTICS_BANNER`, `SOCIAL_IMAGE_ORIGIN`, `socialBase`, `socialImage`, and the pattern's imported locals `Header`, `MobileNav`, `Footer`, `ActionBar`, `ContactPopup`, `Fragment`, `SeoMeta`, `NavigationSpec`, `SiteChrome`) and ambient names (`Astro`, `URL`, `Date`, `process`, `console`, `JSON`, `Math`, `String`, `Number`, `Boolean`, `Array`, `Object`, `Promise`, `encodeURIComponent`, `Map`, `Set`, `RegExp`, `Error`, `Symbol`, `Intl`, `structuredClone`, `BigInt`, `NaN`, `Infinity`, `undefined`, `import`). Emit hoisted import lines after the pattern's last import and hoisted declarations before the closing `---`, each verbatim, deduplicated by bound name.
3. When the source has no import for the overlay name: remove the pattern's `import ... <Name>.astro` line and the pattern's `<Name />` mount line (today's behavior, kept). When the source imports it but the mount or a needed binding cannot be resolved from the source frontmatter (an identifier bound by neither a source statement nor the lists above): drop the overlay the same way and print `write-profile: dropped <Name> overlay: <one-line reason>` — never emit an unbound mount.
4. The locked case passes: converted fixture layout contains `import ActionBar from '../components/overlays/ActionBar.astro';`, `<ActionBar phone={barPhone} phoneHref={barPhoneHref} />`, `const barPhone = '555-0100';`, and no `ContactPopup` string. The whole `write-profile.test.ts` file stays green (57 tests).

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` — `oldLayout` read ~340, layout build ~398–418 (your edit replaces the current per-name strip loop)
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-layout.astro` — the two pattern mounts ~150
- `.claude/skills/dev-build-emdash/test/write-profile.test.ts` ~224 — the locked case (fixture: `test/fixture/src/layouts/BaseLayout.astro` mounts `<ActionBar phone={barPhone} phoneHref={barPhoneHref} />` from `../components/overlays/` with two frontmatter consts)
- `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-page-map-resolver.js` — `pageImports`/`localsOf` AST import parsing, reference only (your file already deps `typescript` via the repo; `convert-fit.ts` imports `ts` from `typescript`)
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/dev-build-emdash/scripts/write-profile.ts` only. The pattern file needs no further edit (the fixed mounts stay as the teaching shape your writer replaces line-for-line; its comment already records the drop rule — extend that comment only if your mechanism changes the rule, e.g., bindings now carry over).

Chunks that must land first: A's test commits `af8f0c9b31` + `10e0c227c8` — your worktree HEAD contains them. Shared test resource: none. Consumed output: none.

Mechanics guidance (bind loosely, keep it small):

- Split `oldLayout` frontmatter/body on the `---` fences (the file's `extractLayoutMarkup`/fixture shape guarantees one layout).
- Parse the source frontmatter with `typescript`'s `createSourceFile` (`ts.ScriptKind.TS`); `write-profile.ts` is TS with strict types — no `any`. If `typescript` is not yet imported in this file, add `import ts from "typescript";` (the dep is already in the repo via `convert-fit.ts`).
- Declared names: import default/local names, named import specifier `name`/`alias`, `const`/`let`/`var` binding names (walk `BindingName`s incl. destructured `ObjectBindingPattern`/`ArrayBindingPattern`), `function` names, `interface`/`type`/`enum` names.
- Free identifiers: for the mount element, extract the `{...}` expression texts and parse each as a TS expression (`createSourceFile` on `const __x = (<expr>)`); collect `ts.Identifier`s that are not property names of property accesses or object-literal keys. For the closure walk, recompute free identifiers on each hoisted statement's initializer/expression the same way.
- Keep insertion order stable: imports first (source order), then declarations (source order, topological by first-need is unnecessary — keep source order; `const` TDZ only bites if a decl references a later decl, and source order is already valid in the source file).
- Verbatim emission: splice by character ranges of the matched import line / mount element — keep the source's quoting and whitespace.

## 5. Do-not, reasons and exceptions

- Do NOT touch the test file or fixture — locked; a red/wrong expectation is a mismatch, never a test fix.
- Do NOT touch `convert-fit.ts`, `CHROME_FILES`, `rewriteChrome`, `route-families`, or any page/route writer — F6 names the layout substitution only.
- Do NOT hoist statements the mount does not reach (whole-frontmatter copying re-introduces `pageOffice`/shared-JSON machinery the conversion removed) and do NOT special-case Buffalo's `office`/`popupForm` — the closure must be generic.
- Do NOT emit a mount when a needed identifier resolves nowhere (criterion 3's drop is the answer — the converted layout must build).
- Return a mismatch with evidence instead of changing scope; exception = revised brief from A.
- Never run `git stash`; set work aside as WIP then `git reset --soft <creation HEAD>` into one returned commit.
- You write and edit no test.

Restated: locks stand because the case is A's proof and adjacent converters are out of scope; the only exception is a revised brief.

## 6. Ordered steps

1. Read `write-profile.ts` ~330–430 + the pattern mounts; confirm `oldLayout` scope.
2. Implement criteria 1–3 in `write-profile.ts` (one focused block replacing the current loop).
3. Run the targeted case (section 7) → green; run the whole file → green.
4. Deliberate break B asked for: "when the repaired output loses only the mount" — temporarily emit the import but not the mount (or strip the mount regex unconditionally), rerun the case → red; revert, rerun → green. Keep both run-check lines.
5. Commit once: `fix(emdash): preserve overlay import and mount bindings in converted layout`. No `Test-Change:` trailer (no test file touched).

Advisory size: 1 file, ~25 turns; each file run ~90s.

## 7. Commands

```
akrogon run-check --name bf6-overlay-case -- bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts -t 'a layout-mounted overlay'
akrogon run-check --name bf6-write-profile-file -- bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts
akrogon run-check --name bf6-break -- bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts -t 'a layout-mounted overlay'   # during the break
akrogon run-check --name bf6-overlay-post-break -- bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts -t 'a layout-mounted overlay'  # after revert
```

`bun install --frozen-lockfile --backend=copyfile` once if `node_modules` is absent. Cite every `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

All 4 criteria met; case green, file green, mount-only-loss break red, revert green; one commit on your worktree HEAD. Report the commit ID, the four check lines, the emitted fixture layout's ActionBar block pasted, and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
