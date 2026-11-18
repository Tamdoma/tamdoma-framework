# Sub-brief U10 — fixture non-test files + lesson retirement

## 1. Goal

Zero `strict` errors under the new `tsconfig.hooks.json` in the owned fixture files, and retire the two lessons this leaf stops (plan D6, brief criterion 7).

## 2. Acceptance criteria

1. Zero `tsc` errors in owned files.
2. No added `as` cast, `as any`, `as unknown as`, `@ts-ignore`, `@ts-expect-error`.
3. `learnings/LESSONS.md` loses exactly the two active lines (the `- 2026-09-13:` fixture-helper-consumer-view line and the `- 2026-09-14:` test-type-import line, ~lines 79 and 83).
4. `learnings/history/2026-09-13-fixture-helper-consumer-view-type.md` and `learnings/history/2026-09-14-test-type-import-unverified-export.md` each gain one appended line `Applied <YYYY-MM-DD> by <commit or file>: hook tests compile under hooks:typecheck` (use today's date and a file or commit reference; do not rewrite the historical case text).
5. Any OTHER `tests/fixtures/` `.ts` file that still errors after your edits (47 kept files at base — the data trees under `browser-policy`, `composition-spine/stage11-site`, `internal-gate-function/recordings`, `reader-consistency/project`, `schema-spine/fixture-site`, `schema-spine/recordings` are excluded from the program) also reaches zero.

Owned files (base errors):
- `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/no-network.ts` (7 — TS1375 top-level await in a moduleless file: add `export {}`; TS2352 `as typeof fetch` on the fail arrow at ~10: restructure without a cast, e.g. type the function as `typeof fetch` via a declared signature or assign through a typed wrapper — a new `as`/`as never`-style escape is not allowed)
- `.claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts` (3)
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts` (2)
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-topic-facts.ts` (1)
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-stage-4-pitch.ts` (1)
- `.claude/hooks/tests/fixtures/client-voice-spine/review-plants.ts` (1)
- `.claude/hooks/tests/fixtures/composition-spine/scripts/capture-landing-composition.ts` (1)
- `.claude/hooks/tests/fixtures/context-acceptance/scratch-hook.ts` (1)
- `learnings/LESSONS.md`, `learnings/history/2026-09-13-fixture-helper-consumer-view-type.md`, `learnings/history/2026-09-14-test-type-import-unverified-export.md`

## 3. Read-first list

Owned files; `learnings/LESSONS.md` lines ~75–90; `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`. Per-line errors: `akrogon log /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-tests-typecheck/hook-tests-typecheck/implementation/check-tsc-leaf-program-baseline-1794997534308-1406886.log | grep "fixtures"`.

## 4. Change list and needed interfaces

Owned paths: the files above plus any still-erroring `tests/fixtures/*.ts` not in a data tree. Prerequisite: U1. No shared test resource. Worktree creation commit: filled by A at spawn.

## 5. Do-not

- Do not edit `.test.ts` files, other units' files, or anything outside `tests/fixtures/` and `learnings/`; a cause in an imported module is a mismatch.
- Do not edit data-tree files (the five excluded paths) — they are outside the program; errors there are a mismatch.
- `no-network.ts`: `export {}` makes it a module (the design-sanctioned fix); the fetch-override must end up cast-free — a valid move is `const failFetch: typeof fetch = (async () => { throw ... })` or assigning via `Object.defineProperty` typed helpers; pick the smallest legal form.
- Do not change runtime behavior of the fixtures (they are loaded as preloads/scripts by real tests).
- Do not run `git stash`; WIP commit then `git reset --soft <creation commit>` into one commit.
- No `akrogon verify`/`akrogon phase`/framework:verify.
- Restated: fixture files + the 3 learnings paths; else mismatch.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`.
2. `npx tsc --noEmit -p tsconfig.hooks.json 2>&1 | grep "tests/fixtures"` for the live list; fix every non-data-tree file.
3. Edit the two learnings lines + two history files.
4. Run section-7.
5. One commit. Fixture `.ts` files are not `.test.ts`; add a `Test-Change:` trailer for each owned fixture file only if `src/test-files.ts`'s path rule matches it (check the rule before committing — `.claude/hooks/tests/fixtures/**` files under `tests/` may match `*.ts under tests/`; name the file and reason if so).

Advisory size: ~11 files, ~16 errors, under 40 turns.

## 7. Commands

- `akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-tests-typecheck/hook-tests-typecheck/implementation --name u10-tsc -- npx tsc --noEmit -p tsconfig.hooks.json` — cite check line; owned-error count must be `0`.
- `akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-tests-typecheck/hook-tests-typecheck/implementation --name u10-fixture-grep -- sh -c 'npx tsc --noEmit -p tsconfig.hooks.json 2>&1 | grep "tests/fixtures" | grep -v "browser-policy\|stage11-site\|internal-gate-function/recordings\|reader-consistency/project\|schema-spine/fixture-site\|schema-spine/recordings" | wc -l'` — must print `0`.

## 8. Done-when, evidence and report

Zero owned errors, learnings edits done, check lines cited, one commit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
