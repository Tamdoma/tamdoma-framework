# Worker brief 3 — fixtures and existing suites conversion (leaf h1-from-seo-plan, unit U3)

Worktree: created by A at commit `e5229aeda35bda7b35e89eea27311345e9ec051f` (wave 2 starts after unit 1's interface commit lands; the renamed `--meta-mapping` interface already exists on your branch tip). Paths this unit owns: `.claude/skills/dev-build-astro/test/` (all files), `.claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts`. Consumes unit 1's renamed interface (already landed). Prerequisite: unit 1's commits.

## 1. Goal

The committed fixtures carry `meta-mapping.md` instead of `meta-lookup.json`, and the five existing suites pass against the renamed interface. Implements plan decision D9 of `plan.md` (read it first).

## 2. Numbered acceptance criteria

1. `buffalo-snapshot/meta-lookup.json` deleted; `buffalo-snapshot/meta-mapping.md` created — a plan with a `## Quick Reference` table with columns `Page URL | Title Tag | Meta Description | H1` and one row per route in the committed buffalo census (`.claude/hooks/tests/fixtures/buffalo-census/writer-manifest.yaml`, top-level key `pages`), each row's H1 copied verbatim from that writer page's `# ` hero heading text (the first level-1 heading of the hero section; for status pages `/thank-you` and `/form-error` their `#` texts too). Escape `|` in cell text as `\|` if any H1 contains a pipe. Rows may also come from the old lookup for `title`/`description` — copy those verbatim.
2. `extract-template-family-fixtures/pass-three-families/meta-lookup.json` deleted; `meta-mapping.md` created on the same pattern (its writer pages live in the fixture itself). The fixture-internal schema key in its `composition-maps.yaml` — check whether the fixture carries the literal key name `metaLookup` or file references to `meta-lookup.json`; convert what exists to the new input. Also update its `README.md`'s Interface/Constraints lines that mention meta-lookup, and its `expected-outcomes.yaml` if it references the lookup file.
3. `.claude/skills/dev-build-astro/test/buffalo-snapshot.test.ts`: `--meta-lookup` invocations become `--meta-mapping` pointing at the new fixture file; the `absent lookup` validation case becomes the equivalent `--meta-mapping`-missing case; the meta-lookup.json deletion test (~line 488) is deleted or adapted per the plan (the file no longer exists at all — if the test's reason is gone, delete the test block with the reason in the commit trailer); expectations otherwise unchanged — page data bytes must not change because h1s are copied verbatim.
4. `.claude/skills/dev-build-astro/test/buffalo-pages.test.ts`: every `--meta-lookup` invocation becomes `--meta-mapping` at the snapshot fixture's new file; the validation message expectation `--kind status needs --meta-lookup` becomes `--kind status requires --meta-mapping` (match the exact new message unit 1 implemented — read it in the worktree's `extract-template-family.ts`); other expectations unchanged.
5. `.claude/skills/dev-build-astro/test/offer-privacy/run-fixtures.ts`: the generated `meta.json` becomes a generated `meta-mapping.md` Quick Reference table containing title/description/h1 for the privacy route (h1 = the writer `#` text `Privacy Policy — Buffalo Bed Bugs` — check the actual fixture content), passed as `--meta-mapping`; the offer-privacy assertions pass.
6. `.claude/skills/dev-build-astro/test/offer-scoping/run-fixtures.ts`: the planted `meta-lookup.json` becomes a planted `meta-mapping.md`; the out-of-scope-output assertion at ~line 403 (that `meta-lookup.json` is absent) becomes the equivalent for `meta-mapping.md` — i.e. the derived outputs must not contain it when out of scope; the derive invocation flag renamed.
7. `.claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts`: the runner copies `meta-mapping.md` (when the fixture has one) instead of `meta-lookup.json`, passes `--meta-mapping`; schema requirement updated (the plan input is required when `required-inputs` or status kinds need it — mirror the old `metaLookup` logic renamed).
8. All five suites green (section 7 commands). No `--meta-lookup` or `meta-lookup.json` string remains anywhere under `.claude/skills/dev-build-astro/` (verify with grep).
9. You write no new test cases and change no expectation beyond the renames/conversions the criteria name. A planned test red because its expectation is wrong (beyond rename mechanics) is a mismatch returned to A, never fixed by editing the test.
10. Byte-identity guard: the page-data outputs of `buffalo-snapshot` and `pass-three-families` must be byte-identical to what the old lookup produced (same meta objects, same h1 texts) — if derivation output changes for a committed fixture beyond the interface rename, that is a mismatch returned to A with evidence.

## 3. Read-first list

- `plan.md` in the leaf folder (D9)
- `.claude/skills/dev-build-astro/test/buffalo-snapshot/meta-lookup.json` (the content being converted)
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` in YOUR worktree — read how unit 1 parses `--meta-mapping` before converting (the interface is already on your branch)
- `.claude/skills/_shared/libraries/meta-slice/meta-mapping.js` — exact table syntax the parser accepts (header `## Quick Reference`, pipe table, H1 column required)
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and needed interfaces

Generation hint: write a small throwaway script under `$TMPDIR` (never in the repo) that reads the census YAML and writer pages, extracts each route's `#` text, and emits the table — 42ish rows by hand is error-prone. The old lookup JSON supplies title/description verbatim; where the lookup lacks a route, title/description may be empty strings in the table (empty cells are allowed — they mean "not in plan" for those fields, and only the H1 column matters for the halt). Check: every census route needs a non-empty H1 cell or derivation halts.

The H1 text: read each writer page file (`.claude/hooks/tests/fixtures/buffalo-census/<content_path>`), find the hero section's first `# ` line, strip the `# ` prefix verbatim (keep capitalization exactly).

Interface in your worktree (already landed): `bun ./.claude/skills/dev-build-astro/scripts/extract-template-family.ts --kind <k> ... --meta-mapping <path>`; validation message `--kind status requires --meta-mapping` (verify the exact string in the script before writing expectations).

## 5. Do-not, reasons and exceptions

- Do NOT edit `.claude/hooks/tests/page-data-build-entry.test.ts` or anything outside your owned paths.
- Do NOT add test cases or change expectations beyond criteria 3–6 renames; a test red for any other reason is a mismatch returned to A with evidence.
- Do NOT edit the core scripts — if the interface unit 1 landed does not match what the tests need, return a mismatch, never patch the scripts.
- Do NOT commit the throwaway generation script or leave it in the repo.
- Do NOT run any `git stash` subcommand — every worktree of a repo shares one stash; to set work aside, commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's one commit.
- Return a mismatch with evidence to the plan author instead of changing scope; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. Read plan.md D9, the old lookup fixtures, the census, and the landed interface.
2. Generate `buffalo-snapshot/meta-mapping.md` with the throwaway script; delete `meta-lookup.json`; eyeball three rows against writer files.
3. Same for `pass-three-families` + its README/expected-outcomes/composition key updates.
4. Edit the runner `verify-extract-template-family-fixtures.ts`.
5. Edit the four test files (renames only per criteria).
6. `bun install --frozen-lockfile --backend=copyfile` if node_modules absent, then run section 7 commands; iterate.
7. Final grep for `meta-lookup` under `.claude/skills/dev-build-astro/`; commit with `Test-Change:` trailers (see section 8); report.

Advisory size: about 8 files and under 60 turns.

## 7. Commands

```
bun ./.claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts
bun test --timeout 120000 ./.claude/skills/dev-build-astro/test/buffalo-snapshot.test.ts
bun test --timeout 120000 ./.claude/skills/dev-build-astro/test/buffalo-pages.test.ts
bun test --timeout 300000 ./.claude/skills/dev-build-astro/test/offer-privacy/run-fixtures.ts
bun test --timeout 300000 ./.claude/skills/dev-build-astro/test/offer-scoping/run-fixtures.ts
```

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>:` lines.

## 8. Done-when, evidence and report

All five suites green, grep clean. Commit trailer requirements (mandatory — the phase move is refused without them): the commit message ends with one `Test-Change: <exact path> <source and reason>` trailer per changed test file (e.g. `Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot.test.ts plan D9 conversion of meta-lookup invocations to --meta-mapping; no existing expectation changed beyond the rename`). Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
