# Brief 2: `check-writing-pages.ts` shared split + stricter blank rule (plan D2, unit W2-U2)

## 1. Goal

Make `check-writing-pages.ts` `structureIssues` use the new shared module for its section split and the `section is blank` finding, so a section holding only its heading (comments and `---` lines allowed) reports `<id>: section is blank` — leaf criterion 1's writer half (plan D2).

## 2. Numbered acceptance criteria

1. `structureIssues` keeps its exact finding shapes: `{ check:'section-missing', kind:'missing_sections', detail:'<id>: section is blank' }` for a blank section; all other structure checks unchanged (missing marker, unexpected marker, order, METADATA presence/order, frontmatter, hero H1).
2. The blank check fires when `hasSectionBody` is false — heading-only sections now report, exactly like whitespace-only ones did before.
3. The marker scan and `sectionBody` helper are replaced by `splitSections` from `.claude/skills/_shared/libraries/page-sections/index.ts`; `[\w-]+`/`matchAll` marker code and `sectionBody` are deleted, not wrapped.
4. Dedupe-by-id behavior preserved: a repeated marker id produces one blank finding, same as today's `new Set(pageOrder)` order.
5. The raw `lastIndexOf('<!-- section: ')` metadata-order scan and `frontmatterIssues` stay byte-for-byte unchanged.
6. The planned tests go green: `bun test ./.claude/hooks/tests/check-writing-pages.test.ts` — 47 pass, 0 fail (two new blank cases currently red on base).

## 3. Read-first list

- `.claude/skills/test-verify/scripts/check-writing-pages.ts` — `structureIssues` ~line 300, `sectionBody` ~line 320, `PageIssue`/`missingSection`/`structure` helpers at file end.
- `.claude/skills/_shared/libraries/page-sections/index.ts` — the module you import (`splitSections`, `hasSectionBody`, `PageSection`).
- `.claude/hooks/tests/check-writing-pages.test.ts` "structure and section coverage" — the cases that must pass, including the two new blank-rule tests (~line 168-195).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/test-verify/scripts/check-writing-pages.ts` (structureIssues section only; keep the diff inside it and its `sectionBody` removal).
- Consumes: `splitSections`, `hasSectionBody` from `../../_shared/libraries/page-sections/index.ts` (already committed — resolve the relative import like `readLandingCensus` is imported today).
- Prerequisite landed: commit `2aca451308` (page-sections module) is in this worktree's HEAD.
- Shared test resource: none.
- Worktree created at commit `2aca45130886f4bcd449d4d0bc4c18d6b024ebf4` — base for this unit's single returned commit.

Mapping notes: `splitSections` returns `{id, body}` where `body` is raw text up to the next start marker or `<!-- METADATA -->` — identical bounds to today's `sectionBody`. `markers` = `sections.map(s => s.id)`; `specOrder`/`pageOrder` derivations stay; blank line becomes `sections` filtered to spec-order ids whose `!hasSectionBody(body)`; the hero check keeps `!/^# \S/m.test(sectionBody)` where `sectionBody` is now the split section's `body` field.

## 5. Do-not, reasons and exceptions

- Touch only `check-writing-pages.ts`: the sibling checker and tests are owned elsewhere/locked. A planned test that is wrong or stays red once your code is right is a mismatch returned to A, never a test edit.
- Do not change finding text, kind, check name, or dedupe semantics — consumers (`content-writing-coverage.md`) pin them.
- Do not alter the `<!-- METADATA -->` before/after marker rules or the `unexpected section marker` check — they stay on raw marker scans.
- Never run `git stash` — stashes are shared across worktrees; set work aside as a WIP commit and `git reset --soft 2aca45130886f4bcd449d4d0bc4c18d6b024ebf4` before returning so one commit carries the unit.
- No `pkill`/`killall`/`pgrep|kill` — stop runs only via `akrogon stop-run <run-id>`.
- Watch out: `splitSections` keeps `<!-- /section -->` inside `body`, so the hero `# ` check and the order check semantics must match today's exactly; `pageOrder` is still built from markers present in `sections` (spec order join), identical to today.

Restating: one file, same findings, narrower blank rule, delete the dead local helpers, one commit.

## 6. Ordered steps

1. Import `splitSections`/`hasSectionBody`; rewrite `structureIssues` to derive `markers`, `specOrder`, `pageOrder` and the blank list from the split; delete `sectionBody` and the `matchAll` marker scan; update the hero-H1 check to read the split body.
2. Run `bun test ./.claude/hooks/tests/check-writing-pages.test.ts` — expect the two new blank cases green, everything else unchanged.
3. Commit the single file.

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `bun install --frozen-lockfile --backend=copyfile` once if `node_modules` is absent.
- `bun test ./.claude/hooks/tests/check-writing-pages.test.ts`
- `bun run skills:typecheck`

Keep command output only through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Done when: the two new blank tests pass, no other test regresses, `structureIssues` derives its split from the shared module, and one commit holds the change.

Worker report fill-in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
