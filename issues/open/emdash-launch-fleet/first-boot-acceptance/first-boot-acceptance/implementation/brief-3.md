# Worker brief 3 — first-boot check 5 schema-driven

## 1. Goal

`checkFive` in `.claude/skills/dev-build-emdash/scripts/verify-first-boot.ts` clones home's live entry into `home.collection` (from `page-entry-map.json`), writes all six roundtrip values into the first `type:"text"` field of a block type home already holds (per the seed's `blockTypes`), and reads the served page at the home collection's seed `urlPattern` — replacing every hard-coded field, `body_prose` block construction, and `/pages/` literal. Locked design decision #908/5a. Four planned tests are red; your job is the implementation that turns them green without touching any test.

## 2. Numbered acceptance criteria

1. With home collection `ofis` and `urlPattern: "/ofis/{slug}"`, the full `verifyFirstBoot` run passes: the created field fixture belongs to `ofis`, its first block's first text field contains all six values (unicode `čćž`, "Field line one/two" surviving on separate lines, the table row `Col1`, nested list item `Nested 1a`, the link `/about`), cleanup DELETEs `ofis/<id>`.
2. When no home block holds a `type:"text"` field in the seed `blockTypes`, check 5 fails with `FIRST_BOOT_FIELD_ROUNDTRIP` naming `text` — before any create (zero field temps exist).
3. When the home collection row lacks `urlPattern`, check 5 fails naming `urlPattern` — before any create.
4. When the fixture create returns non-201, the failure detail includes the redacted response body (probe token absent, `<redacted>` present), truncated under 500 chars, and the word `create`.
5. Clone fidelity: the fixture is the live home entry deep-cloned verbatim — no forcing of `title`/`eyebrow`/`heading`/`subheadline`, no deleting `featured`/`archived`/`eventDate` — with only the located text field overwritten.
6. All pre-existing first-boot tests stay green except the acceptance tests a sibling unit owns (see step 4 of section 6).

The planned tests already exist in `.claude/skills/dev-build-emdash/test/first-boot.test.ts` (the four `check 5 ...` tests). You write and edit no test: a wrong or persistently red planned test is a mismatch returned with evidence.

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/verify-first-boot.ts` — whole file, especially `checkOne`'s inline seed-lookup loop, `checkFive`, and the `redact` helper that already exists in this file.
- `.claude/skills/dev-build-emdash/test/first-boot.test.ts` — `writeProject` (the realistic seed fixture: `blockTypes` with `currentVersion`/`versions[].fields`, top-level `urlPattern`) and the four `check 5` tests.
- The implement-issue skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Owns exactly one file: `.claude/skills/dev-build-emdash/scripts/verify-first-boot.ts`. Creation commit: `68fae64fc2` (verify with `git log --oneline -1`).

The validated implementation shape (recreate it faithfully — this shape passed all tests in a planning spike):

1. **Helpers** added near `checkOne`:
   - `readSeed(projectRoot)`: extract checkOne's existing lookup loop (`.emdash/seed.json` then `seed/seed.json`) verbatim into a helper returning `{seed, invalidRel}`; refactor `checkOne` to consume it — invalid JSON still fails check 1 with `<rel> is not JSON`, behavior unchanged.
   - `seedTextFieldFor(seed, liveData)`: walk `liveData.blocks` in order; for blocks with `_key`/`_type`, look up `seed.blockTypes` by slug; select `versions[]` matching `currentVersion` (fall back to `versions[0]`); return `{blockKey, field}` of the first field whose `type` is `"text"`; null when none.
   - `seedCollectionRow(seed, slug)`: find the collection row by slug.
   - `urlForPattern(pattern, slug)`: `pattern.split("{slug}").join(slug)`, strip trailing slashes except when the result is just `/`.
2. **checkFive rewrite**:
   - Read the seed via `readSeed`; seed missing → fail `FIRST_BOOT_FIELD_ROUNDTRIP` with "missing seed.json at .emdash/seed.json or seed/seed.json".
   - `urlPattern` missing/empty on the home collection row → fail naming `urlPattern` and the collection, BEFORE any create.
   - No text field found → fail naming `text` and `blockTypes`, BEFORE any create.
   - `fixtureData` = deep clone of `liveData`, verbatim. Delete the forcing loop over `title`/`eyebrow`/`heading`/`subheadline`, the `delete featured/archived/eventDate` lines, and the four `body_prose` block pushes. Write ONE combined string into the located block's field (find the block in the clone by `blockKey`):
     `<unicodeVal>\n\n<multiFirst>\n<multiSecond>\n\n| Col1 | Col2 |\n| --- | --- |\n| A | B |\n\n- Item 1\n  - Nested 1a\n\nSee [about](/about)`
     where `unicodeVal`, `multiFirst`, `multiSecond` keep their existing stamp-suffixed definitions.
   - POST to `/_emdash/api/content/<encodeURIComponent(home.collection)>`; non-201 → fail with `fixture create status <n>: ` + `redact(createText).slice(0, 400)`.
   - Replace ALL four `/pages/` literals inside checkFive with the dynamic collection: roundtrip GET, PUT, `publishRevision("pages", ...)` → `publishRevision(home.collection, ...)`, and the cleanup DELETE (the spike once missed the DELETE — check all four).
   - Served read: `base + urlForPattern(urlPattern, slug)` instead of `base + "/" + slug`.
3. Do not touch checks 1–4, 6, 7 beyond the `readSeed` extraction in checkOne.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — a red or wrong planned test is a mismatch returned to A. Reason: tests are locked after planning. Exception: none.
- Do not reorder the redo checks: urlPattern/text-field validation must happen before the create POST — criterion 2/3 assert zero field temps exist. Exception: none.
- Do not reimplement `redact` — it exists in this file; reuse it. Exception: none.
- Do not change any other check or helper outside checkFive plus the checkOne extraction — out of scope. Exception: none.
- Do not run `git stash` in any form — shared stash across worktrees. To set work aside: WIP commit then `git reset --soft 68fae64fc2` and one returned commit. Exception: none.
- Run every command unattended; no poll/sleep loops; slow commands once in foreground with adequate timeout; re-express harness denials inside the same grant; never name env file paths on command lines. Exception: none.
- Never stop processes by command-line pattern. Exception: none.

These exclusions exist because tests are locked, redo-before-create is itself a criterion, the shared stash can corrupt sibling work, and no human answers a seat's command; the only exception ever is a revised brief from A.

## 6. Ordered steps

1. Read `verify-first-boot.ts` whole; read the four `check 5` tests and `writeProject` in the test file. (criteria 1–4)
2. Extract `readSeed` and refactor checkOne; add the three other helpers. (criterion 1)
3. Rewrite checkFive per section 4. (criteria 1–5)
4. Run the targeted command in section 7. Expect 4 pass / 0 fail. Then run the full file once: the only failing tests may be the four acceptance-undo tests (sibling unit owns them); anything else red is yours to fix or return as mismatch.
5. Commit as one commit, conventional message (e.g. `feat(dev-build-emdash): drive first-boot field roundtrip from the seed schema`). No test files changed by you, so no `Test-Change:` trailer.

Advisory size: 1 file, under 20 turns.

## 7. Commands

```
bun test --isolate --timeout 30000 ./.claude/skills/dev-build-emdash/test/first-boot.test.ts -t "check 5"
```

plus the one full-file confirmation run in step 4. Both through `akrogon run-check`.

## 8. Done-when, evidence and report

Done when `-t "check 5"` is 4 pass / 0 fail and the full file shows only the acceptance-undo tests failing (sibling scope). Keep output through `akrogon run-check --name u3-green -- <cmd>` and cite the printed `check u3-green: <exit> <path>` line; read back with `akrogon log <path>`; paste at most a short excerpt.

Fill in before returning:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
