# Brief U3: check-candidate-bindings.js — `mount: "layout"` replaces `composition.chrome`

## 1. Goal

Implement the leaf's one code change (plan D1–D3): `check-candidate-bindings.js` derives the mounted list from component-map entries carrying `"mount": "layout"` — the composition `chrome` object is read nowhere — and refuses a section whose `component` resolves to a layout-mounted entry, reporting `layout-mounted` per rendered page.

## 2. Numbered acceptance criteria

1. The mounted set (today built from `composition.chrome` values in the `--component-library` template pre-pass, ~line 470) gains every `components` key whose map entry carries `"mount": "layout"` (exact string match). `composition.chrome` stops being read entirely; a composition still carrying `chrome` parses and checks normally — no rejection added. Active-section components and `condition: "always"` atoms keep their existing membership rules.
2. The same set feeds fragment-anchor joining and `memberLooseIds` — a section consumer id colliding with an inner id of a layout-mounted component reports `id-collision` exactly as chrome components did today.
3. New refusal inside the existing per-page `active` loop: when `components[section.component].mount === "layout"` (the resolved component's own map entry, including one resolved through `variant: image` `imageVariant`), report once per rendered page `<page> <consumer> layout-mounted <component> design-create-compositions` via the existing `report(page, consumer, rule, target)` helper and `continue` before binding/action checks, like `authorityError`. It runs in both single-page and template modes (reads the map, never `--component-library`). Only `section.component` is checked — `content_atoms[].atom`, `binding.component`, `binding.props`, `background.component_owned` are untouched.
4. Doc comments in the script updated to say the mounted set comes from the component map's `mount: "layout"` components (the `--component-library` block comment naming `composition.chrome`).

## 3. Read-first list

- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` — the file you own; `mounted` set ~line 470, `authorityError` refusal pattern in the per-page `active` loop, `report` helper
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` — `checkBinding`, `buildInventory`, finding `rule` vocabulary
- `.claude/skills/design-create-compositions/scripts/lib/comp-section-scan.js` or wherever `looseIds`/member ids come from — the set semantics you reuse
- `.claude/skills/design-create-compositions/test/verify-action-check-fixtures.js` — the fixture runner (case.json shape)
- `.claude/skills/design-create-compositions/test/action-check-fixtures/cases/` — the 10 committed cases below
- `ponytail.md` in the implement-issue skill folder — lazy-senior mode

## 4. Change list and needed interfaces

Owned paths:

- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` — your only edit.

Chunks that must land first: U1 (landed; your worktree HEAD is `0763522b67`): component-map entries may carry `"mount": "layout"`; the contract teaches it. Your worktree already contains U1's and U2's commits plus the earlier test commit `a70abad440` holding all 10 cases.

Shared test resource: the action-check fixture runner (only your unit uses it). Consumed output: none.

Case inventory (already committed — DO NOT EDIT; wrong/red expectations return as mismatch):

- `template-anchor-pass` — composition without `chrome`, map `comp-header-main` with `mount: "layout"`; `#site-nav` fragment must still resolve via header inner ids. Expect exit 0.
- `layout-id-collision` — template case, links section `consumer: "site-nav"` colliding with a header inner id; expect `id-collision site-nav` per member, exit 1.
- `layout-mounted-refused` — single-page composition binding `comp-header-main`; expect `home nav layout-mounted comp-header-main design-create-compositions`, exit 1.
- `template-anchor-{conditional-absent,orphan-member,unmounted,wrapper-only,when-present}` — keep identical expected findings/exits (each `ownHref`/`sectionHref` was repointed to `#site-nav` during planning; with `mount` implemented the expected sets hold — read each case.json).
- `template-anchor-{routeless-heading,single-page-flag,missing-library}` — unchanged.
- Every non-template case — unchanged.

## 5. Do-not, reasons and exceptions

- Do NOT edit any file under `test/` — cases are locked; a wrong or red expectation is a mismatch returned with evidence, never a test fix.
- Do NOT read `composition.chrome` for any purpose — the whole point is deleting that read; a composition carrying `chrome` must behave as if the key were absent (no new rejection — the lock forbids adding one).
- Do NOT add flags, rename rules, or touch `candidate-binding.js`/`comp-section-scan.js`/`verify-action-check-fixtures.js` — reuse the existing `report`/`rule` vocabulary and loop structure; the finding line is `layout-mounted` (new rule name, added to no shared list — it's a literal like `authorityError` unless the file keeps a rule-constant pattern; follow the file's own convention).
- Do NOT change exit semantics, output ordering, or finding sort — the runner compares sorted stdout byte-exact.
- Return a mismatch with evidence instead of changing scope (e.g., if the `active` loop structure doesn't allow a `continue` like `authorityError` in one mode); the exception is a revised brief from A authorizing that change.
- Never run any `git stash` subcommand: every worktree of the repo shares one stash; to check behaviour on the base, use a second worktree of the base. To set work aside: commit as WIP and, before returning, `git reset --soft 0763522b67` into one returned commit.
- You write and edit no test; planned tests are already in the diff.

Restated: exclusions stand because fixtures are locked proofs and the file is the leaf's single code surface; the only exception is a revised brief from A.

## 6. Ordered steps

1. Read `check-candidate-bindings.js` fully; find where `composition.chrome` values join `mounted` (~line 470, inside the `--component-library` pre-pass) and where the per-page `active` loop runs `authorityError`-style continues.
2. Replace the `chrome`-values loop: `mounted` gains every `components` key with `entry.mount === "layout"`. Keep the existing active-section/always-atom membership additions.
3. Add the refusal: inside the per-page `active` loop (before binding/action checks, same guard shape as `authorityError`), when `components[section.component].mount === "layout"` → `report(page, consumer, "layout-mounted", section.component, "design-create-compositions")` and `continue`. Confirm `report`'s argument order by reading its definition and existing call sites — match the emitted line `<page> <consumer> layout-mounted <component> design-create-compositions`.
4. Update the `--component-library` doc comment to name `mount: "layout"` map entries as the mounted source.
5. Run the targeted check (section 7) — green when all cases pass including the two new ones and the eight rewritten ones. If a case fails and the failure is your code, fix it; if the failure is a wrong expectation, return a mismatch.
6. Commit once: `feat: bind layout-mounted components via mount:"layout", refuse section bindings` (no `Test-Change:` trailer — you changed no test file).

Advisory size: 1 file, ~15 turns. Clearly beyond → mismatch with evidence.

## 7. Commands

Targeted test command (keep output through run-check and cite the `check <label>: <exit> <path>` line):

```
akrogon run-check --name u3-fixtures -- node .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js
```

Run no other test command; A runs `akrogon verify` and the criterion proofs.

## 8. Done-when, evidence and report

All 4 criteria met; the targeted run prints every case PASS including `layout-mounted-refused`, `layout-id-collision`, and all `template-anchor-*`; one commit on your worktree HEAD. Report the commit ID, pasted runner summary lines, and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
