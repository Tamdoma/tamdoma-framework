# Repair brief: review-B F1 — converted layout must keep layout-mounted overlays

## 1. Goal

Repair review finding B F1 for leaf `site-chrome-once`: `dev-build-emdash`'s `write-profile.ts` substitutes `kit/emdash/pattern-emdash-layout.astro` as the converted `src/layouts/BaseLayout.astro`, and that pattern mounts only `Header`/`MobileNav`/`Footer` — a static site whose layout mounts `ActionBar` (or `ContactPopup`, or another layout-mounted overlay) loses the mount on every converted page. The leaf's contract (contracts.md Layout Mount Contract, pattern comments) says the kit layouts mount the marked set.

## 2. Numbered acceptance criteria

1. `pattern-emdash-layout.astro` gains `import ActionBar from "../components/ActionBar.astro";` and `import ContactPopup from "../components/ContactPopup.astro";` beside the existing component imports, and mounts `<ActionBar />` / `<ContactPopup />` once at body end (after the `ANALYTICS_BANNER` line, before the lifecycle script) with a comment that overlay entries mount only where the source layout carried them. The header comment line naming `mount: "layout"` gains one clause: overlays the source layout did not mount are dropped by write-profile.
2. `write-profile.ts`, in the layout-substitution block (~line 398, where `const layout` is built by `.replace` chains), drops each overlay whose component import the source layout did not carry: for each name in `["ActionBar", "ContactPopup"]`, if the source `oldLayout` has no import of `../components/<Name>.astro` (regex tolerant of a `./` or sub-directory prefix), remove both the `import ... <Name>.astro` line and the `<Name />` mount line from the built layout string. `const layout` becomes `let layout`.
3. The committed regression case `a layout-mounted overlay component keeps its mount in the converted layout` in `test/write-profile.test.ts` turns green: converted layout contains `ActionBar` and does not contain `ContactPopup` (fixture has no ContactPopup import — the drop path is exercised too).
4. The whole `write-profile.test.ts` file stays green (56 other tests, ~60s+ total — run the file, not the suite filter).

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` — `oldLayout` read ~line 340, layout build ~398–406
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-layout.astro` — mount surface ~120–145
- `.claude/skills/dev-build-emdash/test/write-profile.test.ts` — the new case ~line 224; fixture `test/fixture/src/{components/ActionBar.astro,layouts/BaseLayout.astro}` already carries the overlay
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and needed interfaces

Owned paths:

- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` — the strip logic (keep it to ~8 lines; per-name `if` without shared helpers is fine — two names only)
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-layout.astro` — imports + mounts + comment clause

Chunks that must land first: A's test commit `af8f0c9b31` — your worktree HEAD `eee865c712` contains it plus my F4 commit. Shared test resource: none. Consumed output: none.

Interfaces: `oldLayout` is the raw source string (already read at ~341); overlay mount regexes — suggestion `new RegExp("import[^\\n]*components/(?:[^\\n]*?/)?" + name + "\\.astro['\"];")` for detection; strip `new RegExp("\\s*import\\s+" + name + "\\s+from[^\\n]*;")` for the import line and `"\\s*<" + name + " />"` for the mount (assert by reading the actual written lines after your pattern edit — use what you wrote, then escape accordingly). Typecheck: repo strict TS — type `let layout: string`.

## 5. Do-not, reasons and exceptions

- Do NOT touch the test file or fixture — the case is locked (A committed it); red/wrong expectations are a mismatch, never a test fix.
- Do NOT touch `convert-fit.ts`, `CHROME_FILES`, `rewriteChrome`, or `REPLACEMENT_ALLOWED_BASENAMES` — chrome rewriting is a separate mechanism; the fit check already allows either-kit imports.
- Do NOT widen the strip to other components, props, or data sources — the finding names exactly the two overlays the pattern mounts; no `mount:` map read exists at conversion time and none may be added.
- Do NOT mount overlays unconditionally in the written layout — a project without the component would import a missing file.
- Return a mismatch with evidence instead of changing scope (e.g., if `oldLayout` isn't in scope at the build site or the regex approach fails on the real substitution chain); exception = revised brief from A.
- Never run `git stash` (shared across worktrees); set aside work as WIP then `git reset --soft eee865c712` into one returned commit.
- You write and edit no test.

Restated: the case and the chrome-rewrite boundary are locked; the only exception is a revised brief from A.

## 6. Ordered steps

1. Read `write-profile.ts` ~330–410 and the pattern file; confirm `oldLayout` is in scope where `layout` is built.
2. Edit the pattern: imports + mounts + comment clause (criterion 1).
3. Edit `write-profile.ts`: `let layout` + the per-name strip loop after the existing `.replace` chain (criterion 2).
4. Run the targeted test (section 7): the new case green; then the whole file green (criteria 3–4).
5. One deliberate break to prove the new check catches the drop: temporarily change the strip condition (e.g., drop when the import IS present) — the case must go red; revert and re-run green. Keep both run-check lines.
6. Commit once: `fix(emdash): keep layout-mounted overlays in the converted BaseLayout`. No `Test-Change:` trailer (you change no test file).

Advisory size: 2 files, ~15 turns; each write-profile test run ~5s alone, ~60–90s the file.

## 7. Commands

```
akrogon run-check --name bf1-overlay-case -- bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts -t 'a layout-mounted overlay'
akrogon run-check --name bf1-write-profile-file -- bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts
akrogon run-check --name bf1-break -- <same targeted command>   # during the deliberate break
akrogon run-check --name bf1-overlay-post-break -- <same targeted command>  # after revert
```

Cite each `check <label>: <exit> <path>` line. Run no other test command.

## 8. Done-when, evidence and report

All 4 criteria met; new case green, file green, break-red/break-reverted-green evidence kept; one commit on your worktree HEAD. Report commit ID, the four check lines, and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
