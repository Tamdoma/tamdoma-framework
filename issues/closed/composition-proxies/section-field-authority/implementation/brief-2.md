# Sub-brief U2 — gate lane removal and doc updates

## 1. Goal

Plan D4 (gate half) + D7 (docs): remove the alias-shadow check and the hero-H1 eyebrow machinery's call sites from `verify-composition-coverage.js`, delete `alias-shadow.js`, and update the five doc surfaces. Leaf `section-field-authority`, repo `framework`.

## 2. Numbered acceptance criteria

1. `verify-composition-coverage.js` no longer imports or calls `checkAliasShadowPatterns`; the `lib/composition/alias-shadow.js` file is deleted; the "Anti-Shadow Pattern Detection" block (~lines 1220-1235) is gone and header doc items 8 and 11 are updated (remove the alias check description; item 11 drops the hero H1 label-duplication clause, keeps the disclaimer check).
2. `componentSourceFor` (~lines 351-361), the `componentFileFor` import (line ~82), and the `--component-root` arg parsing plus its `componentRoot` variable are removed; the `componentSource:` argument is dropped at both `validateSectionContentPurity` call sites (~lines 680-700 custom, ~950-975 template). `--component-library-path` stays (it feeds `loadComponentMap` for atom validation).
3. `.claude/skills/dev-build-astro/verification-gates.json` — gate `composition-coverage` description drops the `HERO_H1_EYEBROW_DUPLICATION` sentence and the "hero H1s that repeat the same entry's eyebrow label" tail; `SECTION_DISCLAIMER_IN_NARRATIVE` stays.
4. `.claude/docs/validation.md` — line ~54 reworded: bound sections require `binding.shown` props (declared `binding.outside` props exempt); unbound sections keep the role `required_fields` check. Line ~56 drops the `HERO_H1_EYEBROW_DUPLICATION` sentence/clauses; the disclaimer paragraph stays.
5. `.claude/skills/dev-build-astro/kit/contracts.md:357` — reworded: required fields come from `binding.shown` when the section carries a binding (a `binding.outside`-declared prop may stay empty); unbound sections keep `required_fields`; bound props-only sections check `shown` only, unbound props-only keep the stats-item contract.
6. `.claude/skills/write-content/kit/contracts.md:274` — drop only the gate-enforcement clause naming `HERO_H1_EYEBROW_DUPLICATION` and the purity-check sentences tied to it; the H1-hygiene style rule ("the hero H1 is the bare canonical entity or title string… duplicating a label into the H1 is a defect") stays verbatim as writer guidance.
7. `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` — line ~197 (props-only: bound → `shown`; unbound → stats contract, `SECTION_FIELD_EMPTY` still named) and the Step 3c paragraph (~line 214, the "two required-field checks" text: bound sections check `binding.shown` with `outside` exemptions; unbound sections keep `required_fields`; malformed `outside` exempts nothing). `section-shape-contract.md` ~lines 59-61 gets one clause: the gate applies `required_fields` on unbound sections only.

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` — header, imports, `componentSourceFor`, call sites, anti-shadow block.
- `.claude/skills/dev-build-astro/scripts/lib/composition/alias-shadow.js` — deletion target; grep first for other importers (expected: only the gate).
- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js` — read `validateSectionContentPurity`'s planned new signature (no `componentSource`) from the brief's section 4 below, not the file (sibling worker U1 edits it).
- The five doc files at the named lines.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Owns: `verify-composition-coverage.js`, `lib/composition/alias-shadow.js` (delete), `verification-gates.json`, `validation.md`, `dev-build-astro/kit/contracts.md`, `write-content/kit/contracts.md`, `content-extraction.md`, `section-shape-contract.md`. Sibling U1 owns `section-contract.js` and lands the new `validateSectionContentPurity` signature (`componentSource` removed — call it without that key). Sibling U3 owns fixture dirs and the purity fixture runner. No shared test resource. No prerequisite blocking your edits — write the call sites for the post-U1 signature; A lands U1's commit before yours or cherry-picks them in order.

## 5. Do-not, reasons and exceptions

- Do not edit `section-contract.js`, `extract-template-family.ts`, or any test/fixture — owned by siblings or locked.
- Do not remove `--component-library-path` handling or `loadComponentMap` — atom validation and image-prop wiring consume it.
- Do not touch `checkN1DuplicateBodies`, `n1-source.js`, `META_KEYS` or `constants.js` — `N1_SOURCE_DUPLICATE_BODY` is a kept check (V2 P7).
- Do not rewrite docs beyond the named lines — minimal edits to stale text only.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. Grep for `alias-shadow`/`checkAliasShadowPatterns` importers; delete the file and the gate's import + detection block; update header items 8/11.
2. Remove `componentSourceFor`, `componentFileFor` import, `--component-root`/`componentRoot` plumbing, and the `componentSource:` argument at both call sites.
3. Edit the five docs and `verification-gates.json` per criteria 3-7.
4. Run the targeted command.

Advisory size: 8 files (mostly one-line doc edits), under 20 turns.

## 7. Commands

`node .claude/skills/dev-build-astro/scripts/verify-section-required-fields-fixtures.js` — after your change `pass-custom-alias-fallback` passes only if U1's signature is in place; in your worktree alone the gate may fail to require `componentSource` (harmless — it is a removed option, not a required one; the function signature change comes from U1's commit which A lands first, or verify on the lane after cherry-pick). What you must show: no `Alias-chain` violations in `pass-custom-alias-fallback`'s output, the script runs to its verdict, and `fail-custom-shown-*` violations still fire (U1's `shownFieldErrors` must be present — if your worktree predates it, run `bun run test:n1-content-source` instead to prove N1_DUPLICATE_BODY still fails: `fail-n1-duplicate-body-strict` must stay red).

## 8. Done-when, evidence and report

Alias shadow gone, eyebrow call sites gone, docs updated; committed. Report with kept command outputs.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
