# Unit 2: cover union keys on (section, state) + two doc wordings (leaf thin-state-in-capture, plan D3+D5)

## 1. Goal

`minimalCover`'s member key set covers each section name paired with its declared `state`, so a thin member and a full member of the same (file, template) unit are both looked at. Plan decision D3; doc wording per D5.

## 2. Numbered acceptance criteria

1. In `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts`, `namesOf(route)` returns a `Set<string>` of `section` for entries without `state` and `section + "\n" + state` for entries carrying `state`. A missing `state`, and only that, keys bare `section`. Domination, `covers`, exhaustive k and greedy logic stay unchanged.
2. The same file's header comment ("the smallest member set showing every section name in `structure_signature`") and `minimalCover`'s comment are reworded to name (section, declared state) pairs.
3. `.claude/skills/test-verify/scripts/run-site-capture.ts`'s header comment gets the same rewording where it describes the selection ("every section name" → (section name, declared state) pairs).
4. Planned tests pass: `bun test --isolate ./.claude/skills/test-verify/test/site-capture-by-unit.test.ts -t "union keys"` and `-t "demotes the prior member"`.

## 3. Read-first list

- `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts` — `minimalCover`/`namesOf` (~L545–610), `preferredRoutes`, `lightKey`, header comment.
- `.claude/skills/test-verify/test/site-capture-by-unit.test.ts` — committed describe "thin-state-in-capture: …" (read-only).
- `.claude/skills/test-verify/scripts/run-site-capture.ts` — header comment.
- `.claude/skills/_shared/libraries/page-measure.d.mts` — `LightMeasurement` (a sibling worker adds `state?: string`; your code reads `section.state` off the section entries, which the current type already tolerates via the map's own signature — if the type blocks you, add `state?: string` locally inside `namesOf`'s map type, do not edit the sibling's file).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Edit only `site-capture.ts` (`namesOf` + its and the header's wording) and `run-site-capture.ts` (header wording).
- `namesOf` current form: `.map((section) => section?.section).filter((name): name is string => typeof name === "string")` — change to map entries to keys: `section?.section` non-string drops out; `section.state` a non-empty string appends `"\n" + state`.
- Owned paths: the two files. Unit 1 owns `page-measure.mjs`/`.d.mts`; unit 3 owns the review doc.
- Wave: 1, no prerequisites. Worktree created at commit `3b12262d9db3defcfce6881bc9a2783a85169469`.

## 5. Do-not, reasons and exceptions

- Do not touch tests, `page-measure.mjs`, `.d.mts`, or any file outside the two owned paths — sibling units own them; conflicts return as mismatch.
- Do not change selection rules, rule names (`family-coverage` etc.), ordering, domination or `preferred` wiring — criterion 2 requires the no-attribute selection byte-identical to before.
- Do not emit `state` anywhere or serialize the key into outputs — the key is internal to the cover algorithm.
- Do not run `git stash` (shared stash); commit instead. One final commit: if interim commits exist, `git reset --soft 3b12262d9db3defcfce6881bc9a2783a85169469` then a single `git commit`.
- A planned test staying red after correct code is a mismatch to A, never a test edit.

Restated: two files, one key builder plus comment wording; no behavior outside the union keys; one commit, no stash, mismatches over scope changes.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Rewrite `namesOf` per criterion 1 (map each entry to its key; absent/empty state → bare section).
3. Reword the header comment and `minimalCover` comment in `site-capture.ts`, and the header in `run-site-capture.ts`, to (section, declared state) pairs (criteria 2-3).
4. Run section 7's commands; both must go green.

Advisory size: 2 files, ~12 turns.

## 7. Commands

Keep output via `akrogon run-check --name <label> -- <cmd>`:

- `akrogon run-check --name u2-union-keys -- bun test --isolate ./.claude/skills/test-verify/test/site-capture-by-unit.test.ts -t "union keys"`
- `akrogon run-check --name u2-demote -- bun test --isolate ./.claude/skills/test-verify/test/site-capture-by-unit.test.ts -t "demotes the prior member"`

The real-browser "the measured signature" test in the same file depends on the sibling unit's `EXPR_STRUCTURE` edit and may stay red here — report it, do not chase it.

## 8. Done-when, evidence and report

Both criteria met, both section-7 checks green with cited `check <label>: 0 <path>` lines, one commit, report filled.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
