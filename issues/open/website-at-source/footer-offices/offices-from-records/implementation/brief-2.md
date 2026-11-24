# Brief 2: Check 31 — recorded office addresses in built `<footer>` (U2)

## 1. Goal

Add Check 31 to `dev-build-astro/scripts/verify-astro-architecture.js` plus new module `scripts/lib/architecture/footer-offices-check.js`: every recorded office `Address` under the resolved business lane must appear in at least one built `<footer>`; each miss is a named blocking violation (plan D5; brief DC3).

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/dev-build-astro/test/footer-offices-check.test.ts` passes (3 tests, committed at synthesis — do not edit). Cases: `with-business` → `[PASS]` inside the `--- Check 31` block; `missing-address` → exit 1, `[FAIL]` naming `niagara-falls-ny`; `no-lane` → `[SKIP]` inside the Check 31 block.
2. The check is dist-gated like checks 21/29: without `--dist-root` it contributes a counted `[SKIP]`; it runs under both STANDARD and `--strict`.
3. Violation lines name the office id; each missing address produces its own violation (not a collapse).
4. `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js <fixture-project> --dist-root <dist>` prints `--- Check 31` between Check 30 and the summary.

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` — `main()` sequence: checks 21 (line ~1600) and 29 (~1655) show the `distRoot === null ? null : checkX(...)` + `[SKIP]` + `skips++` pattern; Check 30 is the last; the summary violation list near the end gets one `footerOfficesCheck` line; `checkX()` returns `{ok, message, files}`.
- `.claude/skills/dev-build-astro/scripts/lib/architecture/raster-image-check.js` — module conventions: `require('node-html-parser')` `parse`, `walkFilesCached` from `../walk-files.js`, exported `checkX(projectPath, distRoot, opts)` returning `{ok, message, files}`.
- `.claude/skills/test-audit-live-site/scripts/evidence/records.ts` — `factBullets` (line 15): the `## Facts` bullet parse + `(source: ...)` strip to mirror in CJS.
- `.claude/skills/_shared/business-data-discovery.md` + `.claude/workflow/skill-dependencies.yaml` — lane candidates `.spec/shared/business/` → `.spec/test/business/` → `.spec/blueprints/<name>/business/`; `canonical_paths` names `/.spec/shared/business/` as primary.
- `.claude/skills/dev-build-astro/test/footer-offices-check.test.ts` + `test/fixtures/footer-offices/` — committed contract and fixture layout (the test renames `business/` → `.spec/shared/business/` at materialize).
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

New file `.claude/skills/dev-build-astro/scripts/lib/architecture/footer-offices-check.js` (CJS, `module.exports`):

```js
checkFooterOffices(projectPath, distRoot) → { ok, message, files } | null
// null = skip (no lane resolved, or lane resolved but no locations dir).
// files: [{ file, office, detail }] per missing address; file = the html
// file where evidence was sought or '-' when none held the address.
```

Rules:
- Resolve the lane by walking `path.resolve(projectPath)` ancestors for first existing `.spec/shared/business/`, then `.spec/test/business/`, then `.spec/blueprints/*/business/` (mirror the canonical order; stop at filesystem root). Implement inside the new module (self-contained; do not import TS).
- For each `<lane>/locations/<id>/` read `info.md`; extract the `## Facts` `- Address:` bullet value, stripping a trailing `(source: ...)` note and collapsing whitespace. Skip offices with no recorded address. No `locations/` dir → `null` (skip); zero recorded addresses after parsing → `{ok: true, message: 'no recorded office addresses'}`.
- Walk `dist/**/*.html` via `walkFilesCached`; `parse` each; take the first `<footer>` element's `textContent`, collapse whitespace; union across pages. node-html-parser `textContent` decodes entities.
- Every recorded address must appear verbatim (whitespace-collapsed) in the union. Per missing office: `{file: <page checked or first page>, office: <id>, detail: 'recorded address not found in built <footer>: <address>'}`.
- `ok` false → `message` like `N recorded office address(es) missing from built <footer>`; ok → `Recorded office addresses render in built <footer>`.

In `verify-astro-architecture.js`:
- `require` the module at top with the other check requires.
- After Check 30, before `// Summary`, add the numbered block:

```js
  // Check 31: Recorded office addresses in built <footer> (BLOCKING)
  console.log('--- Check 31: Recorded Office Addresses in Built Footer ---');
  const footerOfficesCheck = distRoot === null ? null : checkFooterOffices(projectPath, distRoot);
  if (footerOfficesCheck === null) {
    console.log('[SKIP] ...');
    skips++;
  } else if (!footerOfficesCheck.ok) {
    console.log(`[FAIL] ${footerOfficesCheck.message}`);
    for (const v of footerOfficesCheck.files) {
      console.log(`   - ${v.office} - ${v.detail}`);
    }
    failures++;
  } else {
    console.log(`[PASS] ${footerOfficesCheck.message}`);
  }
  console.log('');
```

- Add one line to the summary violations list (near `markdownGuardCheck`): `if (footerOfficesCheck !== null && !footerOfficesCheck.ok) console.log('   - Recorded office addresses missing from built <footer>');`
- The test slices the block from `--- Check 31` to the next `--- ` or `PASSED`; Check 31 must be the last numbered check, immediately before the summary `====` line. A `null` result prints `[SKIP]` — a lane-missing skip and a no-dist skip share the counted skip path (any `[SKIP]` inside the block satisfies the test).

Chunks that must land first: none (fixtures and test already committed). Paths this unit owns: `verify-astro-architecture.js`, new `lib/architecture/footer-offices-check.js`. Worker worktree created at commit `19cb6c4ecc`.

## 5. Do-not, reasons and exceptions

- Do not modify `verification-gates.json` or add gate args — the check resolves the lane itself (plan D5); a gate-arg change would break undeclared bindings.
- Do not touch `test/fixtures/` or the test file; a red that persists once code is correct returns a mismatch.
- Do not add self-test flags — proof is the committed external test.
- Do not renumber existing checks; Check 24's number is skipped by design, stay last after Check 30.
- Never run `git stash`; set work aside as a WIP commit, `git reset --soft 19cb6c4ecc` before the final commit so one cherry-pick carries the unit.
- Return a mismatch instead of changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. Write `lib/architecture/footer-offices-check.js` (AC 1–3).
2. Wire Check 31 + summary line in `verify-astro-architecture.js` (AC 2, 4).
3. `bun install` in the worktree, then run the section-7 command (AC 1).

Advisory size: about 2 files, under 10 turns.

## 7. Commands

- `bun test ./.claude/skills/dev-build-astro/test/footer-offices-check.test.ts`

Keep output via `akrogon run-check --name footer-offices-u2 -- <cmd>` and cite the printed `check footer-offices-u2: <exit> <path>` line.

## 8. Done-when, evidence and report

AC 1–4 green with cited check lines; one commit carrying the module + wiring edit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
