# Brief 5: Repair round 1 — transform defects F1 + F2 (check.fix)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/astro-baseline-migration`
Review findings: `issues/open/astro-currency/astro-baseline-migration/review-B.md` (F1, F2 — both reproduced; nits N1–N7 are out of scope).

## 1. Goal

Fix two transform defects in `.claude/skills/dev-build-astro/scripts/migrate-to-baseline.js` where a shape preflight classifies as migratable (`legacy`) is corrupted by the transform, producing a misattributed `MIGRATION_CANDIDATE_UNBUILDABLE` halt instead of either a correct migration or an honest `PREFLIGHT_UNRECOGNIZED_SHAPE` halt. Add fail-first fixture coverage proving both repairs.

## 2. Numbered acceptance criteria

1. `transformLayout` correctly rewrites `document.addEventListener('astro:page-load', () => { init(); });` (braced arrow body containing `);`) into the `__mpaInit` + DOMContentLoaded/pageshow contract with no truncation or trailing garbage.
2. `transformLayout` still rewrites identifier handlers (`() => init()`, bare `init`) exactly as before.
3. A `document.addEventListener('astro:page-load', ...)` call the transform cannot safely rewrite (e.g. a third options argument, or an unparseable handler) leaves the `astro:page-load` marker in the output, so `classifyLayoutShape` returns `unrecognized` and preflight halts `PREFLIGHT_UNRECOGNIZED_SHAPE` naming the file — never a corrupted candidate build.
4. `stepZImport` rewrites only the `astro:content` import statement(s) whose specifier list contains `z`; a file with `import { defineCollection } from 'astro:content'` on one line and `import { z } from 'astro:content'` on the next produces exactly one `import { z } from 'astro/zod'` and no duplicate `z` binding.
5. `stepZImport` output is unchanged for the single-import case (`import { defineCollection, z } from 'astro:content'` → `import { defineCollection } from 'astro:content'` + `import { z } from 'astro/zod'`).
6. `bun run test:version-migration` is green with the extended fixtures (see step 3): both positives apply, all three negatives halt byte-identical.
7. `AKROGON_BASE=bb020aacf48ecc6b84f452ce777a9d4b6efe067d bun run hooks:parity && bun run contracts:verify` green.

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/migrate-to-baseline.js` — `transformLayout` (~line 501), `classifyLayoutShape` (~249), `stepZImport` (~549), `classifyContentConfig` (~271), `balancedEnd` (~140).
- `.claude/skills/dev-build-astro/test/version-migration/run.js` — fixture assertions.
- `.claude/skills/dev-build-astro/test/version-migration/origin-astro5/src/layouts/BaseLayout.astro` and `origin-astro6/src/content.config.ts` — fixtures to extend.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

**`scripts/migrate-to-baseline.js`** — two repairs:

- F1: In `transformLayout` step 4, replace the lazy-regex handler extraction (`/document\.addEventListener\(\s*(['"])astro:page-load\1\s*,\s*([\s\S]*?)\)\s*;/g`) with `balancedEnd`-based extraction: locate each `document.addEventListener('astro:page-load'` occurrence, find the `(` after `addEventListener`, scan to its balanced `)`, and take the handler as the text between the event-name comma and the close paren. If a second top-level comma exists inside the parens (a third argument like `{ once: true }`) or the parens don't balance, leave the call untouched so the `astro:page-load` marker survives and `classifyLayoutShape` reports `unrecognized`. Keep the existing identifier-vs-inline-handler output logic unchanged. `balancedEnd` is string-aware; reuse it, do not write a second scanner.
- F2: In `stepZImport`, iterate every `import { ... } from 'astro:content'` statement (the classifier already parses per-import specifier lists — reuse that shape or an equivalent loop) and rewrite only statements whose specifier list contains `z` (including `z as <alias>` — preserve the alias in the new `astro/zod` specifier). Emit exactly one `import { z } from 'astro/zod'` line (or merge into an existing `astro/zod` import if one is already present); drop the `astro:content` line when `z` was its only specifier.

**Fixtures (fail-first coverage):**

- `origin-astro5/src/layouts/BaseLayout.astro`: add a `<script>` block containing a function plus `document.addEventListener('astro:page-load', () => { <fn>(); });` — a braced arrow body containing `);`. Before the repair this corrupts the candidate build (fail-first); after, it migrates cleanly. Keep the rest of the layout unchanged.
- `origin-astro6/src/content.config.ts`: split the single `import { defineCollection, z } from 'astro:content'` into two lines — `import { defineCollection } from 'astro:content'` then `import { z } from 'astro:content'`. Before the repair this produces a duplicate `z` binding (fail-first); after, one `astro/zod` import.
- `run.js`: no assertion changes expected — the extended fixtures still expect `applied` with the same `changedFiles` lists (the layout/content files are already in `changed`).

## 5. Do-not, reasons and exceptions

- Do not change halt codes, the transaction structure, or any other transform — the review found exactly these two defects; widening scope invalidates the review.
- Do not weaken the byte-unchanged-on-halt guarantee or any run.js assertion.
- Do not address nits N1–N7 — they are recorded nits, not fix findings.
- Do not add dependencies or new files beyond the fixture edits above.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Restated: only the two named transforms plus the two fixture edits; anything else is a mismatch return, not an edit.

## 6. Ordered steps

1. Reproduce both defects with `node -e` against the current exports (`transformLayout`, `stepZImport`) — paste the corrupted outputs as fail-first evidence (criteria 1, 4).
2. Extend the two fixtures (section 4), then run `bun run test:version-migration` — expect `origin-astro5` and `origin-astro6` to FAIL (candidate build errors). Paste output (fail-first).
3. Repair `transformLayout` step 4 (criterion 1–3). Verify with `node -e` on: braced arrow handler, `() => init()`, bare `init`, and a third-arg call (must leave the marker).
4. Repair `stepZImport` (criteria 4–5). Verify with `node -e` on the split-import case and the single-import case.
5. Run `bun run test:version-migration` — all green (criterion 6).
6. Run `AKROGON_BASE=bb020aacf48ecc6b84f452ce777a9d4b6efe067d bun run hooks:parity && bun run contracts:verify` (criterion 7).

Advisory size: 3 files, under 30 turns.

## 7. Commands

```bash
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/astro-baseline-migration
AKROGON_BASE=bb020aacf48ecc6b84f452ce777a9d4b6efe067d bun run hooks:parity && bun run contracts:verify
bun run test:version-migration
```

## 8. Done-when, evidence and report

All seven criteria green with pasted outputs: fail-first reproductions, corrupted-then-clean transform results, green `test:version-migration`, green parity+contracts. Report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
