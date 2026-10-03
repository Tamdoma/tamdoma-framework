# Brief R5: language-aware label expectations (B-F7)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-launch-ur5` (all paths below are relative to it).

## 1. Goal

Derive the admin label-check expectations from the actual converted project
(language + approved schema) instead of hardcoded Croatian strings, so English
and smaller-schema sites can pass.

## 2. Numbered acceptance criteria

1. New exported pure function `deriveExpectedLabels(projectRoot)` in
   `acceptance-labels.playwright.ts` (or a sibling lib file it imports) returns
   `{ blockLabels, fieldLabels, collections, selectOptions }` derived from live
   project inputs: working language (same resolution the conversion uses —
   follow `build-seed.ts` language selection, not a guess), the kit label
   catalog for that language, the seed/collection slugs actually generated, and
   the block registry / seed option lists actually generated (including any
   readable project-kind options beyond an initial pair).
2. `checkAdminLabels` uses the derived expectations; hardcoded Croatian arrays,
   the mandatory locations collection, the five-block-type requirement, and the
   exactly-two-options assertion are gone. Dropdown, selected-value, and list
   assertions run against derived values; trace on + sign-out behavior unchanged.
3. A committed unit test proves the derivation on two fixtures: the English
   `fixture-simple-banner` project (expects English labels, its real collections
   and options) and a Croatian-content case (expects the current hr strings where
   the project actually generates them). No browser in this test.
4. `default-browser-policy` still passes.

## 3. Read-first list

- This brief; `scripts/acceptance-labels.playwright.ts` (current hardcoded lines
  ~34-36, 63-66, 90-116); `scripts/build-seed.ts:506-507` (language selection)
  and `:559-569` (readable options); `scripts/lib/labels.ts` (catalog loaders);
  kit `labels/en.json` (+ sibling language files); `ponytail.md` in the
  implement-issue skill folder.

## 4. Change list and needed interfaces

Owned paths: `scripts/acceptance-labels.playwright.ts` (expectations only),
optionally `scripts/lib/label-expectations.ts` (new, if extraction is cleaner),
one unit test file for AC 3 (new; name it `acceptance-labels.test.ts`).
Lands first: none. No shared resources. Do not touch browser flow, trace,
sign-out, or other tests.

Binding facts: conversion writes collection/block/field labels in the client's
working language; `loadLabelCatalog(lang)` resolves catalogs; the seed
(`seed/seed.json`) lists generated collections; the block registry lists
generated block types. If a needed input does not exist on disk for some project,
derive from the closest generated artifact and record the choice in the return;
never guess strings.

## 5. Do-not, reasons and exceptions

- Do not hardcode any language's strings as expectations (the defect being fixed).
  No exception.
- Do not change the browser ceremony, trace, screenshots, or sign-out. No exception.
- Do not add static `import ... playwright` lines (policy gate). No exception.
- Do not change scope or an interface on a conflict; return a mismatch naming the
  conflicting requirement, the actual code, and the smallest brief correction.
  Exception: a revised brief from A authorizing the change.
- Reasons restated: hardcoded strings reintroduce the defect; ceremony changes
  risk the live proof; policy violations fail the battery. Exceptions restated:
  only an A-revised brief authorizes scope or interface changes.

## 6. Ordered steps

0. `bun install` in the worktree (AC all).
1. Write the derivation unit test red against two fixtures (AC 3).
2. Implement `deriveExpectedLabels` + rewire `checkAdminLabels` (AC 1, 2); green.
3. Re-run the policy test (AC 4) + section 7 command; commit only owned paths
   (`emdash-launch R5: language-aware label expectations`); return the commit id.

Advisory size: about 3 files, under 20 turns. Work clearly beyond it returns a
mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
export AKROGON_BASE=e756948db7c46ca57e353214c46ecd2ec0225ef2
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC 1-4 hold with pasted green runs of the new unit test, the policy
test, and the section 7 output, plus the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
