# Brief fix-r1: repair review findings F1, F2, N1

## 1. Goal

Repair the three check.review findings against reviewed head `a9f0bcc4b` without weakening any criterion or failing any test: stale doc claims (F1, both seats), astro fail-fast (F2, seat A), swallowed read errors (N1, seat A).

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-anonymize-dom/subroutines/validation/post-anonymization.md` line 31 reads: `` | `astro_references_absent` | Fails when `_astro/` or `data-astro` remains in HTML, CSS, JS, or SVG. | ``
2. `.claude/skills/dev-anonymize-dom/kit/quickref.md` line 25 names `data-astro` beside `_astro/`, e.g. "residual fingerprints, residual `_astro/`/`data-astro`, primitive class names, and ledger collision evidence".
3. `run-legacy-scoped-style.ts` `runAstroBuild` resolves `node_modules/.bin/astro` under the repo root, throws a clear error naming `bun install` in the repo root when absent, and invokes that local binary instead of `bunx astro`. Demonstrate the fail-fast: with the binary temporarily moved aside (trap-restore in one command), the runner fails fast with the clear message; binary restored afterwards.
4. `walkDistText` in the same file no longer swallows read errors (remove `.catch(() => "")` so a failed read throws).
5. `bun run test:legacy-scoped-style` exits 0 with all 10 PASS lines after the repair.

## 3. Read-first list

- `.claude/skills/dev-anonymize-dom/subroutines/validation/post-anonymization.md` (Checks table)
- `.claude/skills/dev-anonymize-dom/kit/quickref.md` (targets table)
- `.claude/skills/dev-anonymize-dom/test/run-legacy-scoped-style.ts` (`runAstroBuild`, `walkDistText`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the runner's existing `fail(name, error)` + clear-message style for the missing-binary error.

## 4. Change list and needed interfaces

- Edit exactly three files: the two docs above (one line each) and `run-legacy-scoped-style.ts` (astro resolution + `walkDistText`).
- `REPO` const already holds the repo root; `existsSync` is already imported. Suggested resolution: `const astroBin = path.join(REPO, "node_modules", ".bin", "astro"); if (!existsSync(astroBin)) throw new Error("astro binary missing: run `bun install` in the repo root so the pinned astro dev dependency is available");` then `spawnSync(astroBin, ["build", ...])` with unchanged args.
- No interface changes; no other behavior changes.

## 5. Do-not, reasons and exceptions

- Do not touch any other file: the repair is scoped to the three findings. Exception: none.
- Do not reword surrounding doc text: one line per doc keeps the repair diff reviewable. Exception: none.
- Do not weaken any acceptance criterion or leave a failing test: repair only. Exception: none.
- Do not leave the astro binary moved aside: the fail-fast demo restores it via trap in the same command. Exception: none.
- Do not change scope or interfaces: return a mismatch with evidence to the plan author instead. Exception: a revised brief from B authorizing that change.
- Restated: three files only because scoped repair; no rewording because reviewable diff; no weakened criteria because repair round; binary restored because clean tree; mismatches go back to B unless B revises the brief.

## 6. Ordered steps

1. Apply the two doc-line edits (criteria 1, 2).
2. Apply the astro-resolution edit and the `walkDistText` edit (criteria 3, 4).
3. Demonstrate criterion 3's fail-fast with a trap-restore move-aside run; confirm the binary is back afterwards (`ls node_modules/.bin/astro`).
4. Run `bun run test:legacy-scoped-style` to green (criterion 5).
5. Run the section 7 command.

Advisory size: 3 files, under 8 turns.

## 7. Commands

```bash
export AKROGON_BASE=c537b316dc603a61bf259a506c3009df3b5bb916; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-5 hold and the section 7 command passes. Paste the fail-fast demo output, the full runner PASS output, and the command result.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
