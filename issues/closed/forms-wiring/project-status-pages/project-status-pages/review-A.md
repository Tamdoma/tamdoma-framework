# check.review — slot A

- Base: `5319be6502399d03d1aa668cfd3b963a0cb1afb2` (origin/main at refresh)
- Reviewed head: `e0a0976f8`
- Diff: 8 files, +410/−77 (generator, scan-helpers, finalize doc, distinct-ga4
  fixture data, new `scan-helpers-check2.test.js`)

## Verification evidence

- `git diff origin/main...HEAD` read in full.
- `package.json:105` `test:sb-scan-helpers` names only
  `scan-helpers-check5.test.js`; `scan-helpers-check2.test.js` is reachable by
  no printed checks command — `akrogon verify` never runs it.
- `generate-status-pages.mjs` `readJson` (`:189`) returns `null` for both
  missing and unparseable files; confirmed a malformed authored file parses to
  `null` while `fs.existsSync` is true.
- Live-surface probe: `checkInlineHtmlInPages` on the planted
  `f3-first-form-status` site → `{"ok":true,...}`; `checkPageImports` ok.
- Checks logs read: generator self-test 41 checks, scan-check2 10/10,
  check5 6/6, lead-trigger green, `akrogon verify` green; live proof
  `status-pages-emitted` PASS, `post-build-gate-clean` red (see N3).

## Findings

### F1 (Fix) — Seeding overwrites an authored data file that fails to parse

`generate-status-pages.mjs` `:316`: `if (unsatisfied.length > 0 && data ===
null)`. `readJson` returns `null` for a missing file **and** for a file whose
JSON is malformed (`:189-195`). A project-authored
`src/data/pages/<route>.json` containing a syntax error therefore enters the
seed branch: the authored file is overwritten in place with seeded copy, the
page builds on seeded data, and `written_data` lists it as produced — while
the file was authored.

- Realistic source: a real project build where an author edited the data file
  by hand and left a syntax error (the file is hand-authored JSON; the
  finalize doc now instructs authors to author it at that path).
- Consequence today: silent data loss of the authored file plus a page that
  builds on `TODO`/seeded copy instead of being skipped with
  `STATUS_PROP_UNSATISFIED`, directly contradicting design D3/§1 "authored
  data files are never mutated" and the file header contract "project-authored
  files are never rewritten". Criterion 3 (project-authored assets kept).
- Smallest repair: gate seeding on file absence — `data === null &&
  !fs.existsSync(dataPath)` — leaving the malformed authored file untouched
  and the page skipped.

### F2 (Fix) — New Check-2 test is wired into no printed checks command

`scan-helpers-check2.test.js` is new; `test:sb-scan-helpers`
(`package.json:105`) still names `scan-helpers-check5.test.js` alone. `akrogon
verify` ran green at `3e2093ef9` without ever executing the criterion-4 test.

- Consequence today: `verify` (the merge gate) cannot catch a future
  regression in `stripNonMarkupText` or its Check-2 consumers; the only green
  run of this file is a manual `run-check`.
- Realistic source: any later edit to `scan-helpers.js` breaks criterion-4
  behavior undetected.
- Smallest repair: append `./.claude/skills/dev-build-astro/test/scan-helpers-check2.test.js`
  to the `test:sb-scan-helpers` script.

### N1 (Nit) — Required layout prop colliding with a copy key overwrites real seed copy

`seededProps` (`:329`) sets every required layout prop to `'TODO'` on the
seeded object, including `hero`, `block`, `home`, and `meta` itself. A layout
requiring `hero` (a prop name this build produces in practice: required props
are whatever the layout destructures) gets `seeded.hero = 'TODO'`, so the
panel renders a literal "TODO" where seeded copy would have served; `meta`
ends the page skipped after its data file was already written. Rare and
self-consistent enough to defer; promoting evidence: a real layout requiring
one of those names.

### N2 (Nit) — `post-build-gate-clean` red on pre-existing fixture noise

The live run fails the post-build gate on five owners this leaf does not touch
(Check 16/18 slug/component naming, `_navigation-spec.json` shape, `/about`
href, `/contact/` trailing slash, CSP_STALE) — identical failures in the
merged `forms-capture-cases` evidence. Criterion 5's status-relevant scope is
met (assets produced, Check 2 admits them, no status row in the gate
failures), but a strict reading of "admitted by the post-build gate" is
unproven. Deferred: whether the residual noise gates the leaf is a merged-leaf
judgment, not a defect of this diff.

### N3 (Nit) — `STATUS_COPY` covers only the two kinds

`target.kind` is `thank-you`/`form-error` today; `STATUS_COPY[target.kind]`
would `TypeError` on a third kind. No current emission path produces another
kind; defer.

## Doc checks

- `page-assembly-finalize.md` Step 8/`outputs_written`/Step 11 updated;
  produced asset paths (`src/data/pages/<route>.json`,
  `src/components/StatusPanel.astro`) match the code.
- No other doc page describes the scanner's tag-scan semantics; the only
  behavioral doc touched is the finalize step. No dead pointers.
- `AREA.md`: none in the reviewed diff.

## Verdict: fix

Two fixes (F1 data-loss overwrite, F2 unwired criterion test); nits recorded.
