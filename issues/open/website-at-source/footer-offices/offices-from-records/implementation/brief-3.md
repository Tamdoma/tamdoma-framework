# Brief 3: shared-data-prepass doc rewrite — contact chrome is script-written (U4)

## 1. Goal

Rewrite the Contact-chrome and site-chrome sections of `dev-build-astro/subroutines/prep/shared-data-prepass.md` so record-sourced contact fields are written by `scripts/emit-site-chrome.ts` instead of prose, `footer.contact` is gone from the contract, and the file's inputs/checklist match (plan D1, doc half of brief DC1/DC4).

## 2. Numbered acceptance criteria

1. The doc's Contact-chrome step names the exact invocation: `bun .claude/skills/dev-build-astro/scripts/emit-site-chrome.ts --site-chrome <resolved site-chrome.json path> [--business-root <dir>]`, run after the Site-chrome write, with `<resolved site-chrome.json path>` = `src/data/shared/site-chrome.json` unbound and `src/offers/<slug>/data/shared/site-chrome.json` when `offer_slug` binds. `--business-root` is passed only when `business_data_path` resolves; otherwise the script's own default applies.
2. The site-chrome example JSON has no `footer.contact`; `contact` shows script-owned fields (`offices`, `phone`, `address`) marked as such, with prose-owned fields (`email`, `hours`, etc.) still written by the step.
3. `frontmatter.inputs.optional` gains `business_data_path` (type `path`, description: repo-root shared business data directory; passed through to emit-site-chrome's `--business-root`; absent means the script default).
4. The Validation Checklist names: `contact.offices` written from `locations/*/` records (empty list when none), `footer.contact` absent, scalar `contact.phone`/`contact.address` matching `offices[0]` when the list is non-empty, four top-level keys still exactly `header`, `footer`, `logo`, `contact`.
5. The doc's "Footer chrome" prose no longer instructs writing a contact block under `footer.contact`.
6. `grep -n "footer.contact" .claude/skills/dev-build-astro/subroutines/prep/shared-data-prepass.md` returns only the line that documents its deletion (or zero hits).

## 3. Read-first list

- `.claude/skills/dev-build-astro/subroutines/prep/shared-data-prepass.md` — the whole file; "Step 5: Site Chrome Generation" (~line 207) holds the example JSON with `footer.contact`, the "Footer chrome" paragraph ("Include the contact block under `footer.contact` as well") and the "Contact chrome" paragraph (~line 240) to replace.
- `.claude/skills/dev-build-astro/test/emit-site-chrome.test.ts` — the shipped contract the doc must describe (offices, scalar fields, `footer.contact` deletion, `SITE_CHROME_MISSING` refusal when the file is absent).
- `.claude/skills/_shared/business-data-discovery.md` — lane discovery the optional input bypasses when provided.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

One file: `.claude/skills/dev-build-astro/subroutines/prep/shared-data-prepass.md`.

Required edits:
- `frontmatter.inputs.optional`: add `business_data_path` per AC 3 (place after `site_media_map_path`).
- Example JSON in Step 5: drop the `"contact": {...}` block under `footer`; under `contact` show `"offices": [ /* one per recorded office, script-written */ ]`, `"phone"`, `"address"` with a comment marker that emit-site-chrome writes them; keep `email`/`hours` as prose-sourced examples.
- "Footer chrome" paragraph: remove the sentence "Include the contact block under `footer.contact` as well."
- "Contact chrome" paragraph: replace the whole prose-read paragraph. New content, by contract: the step writes non-record `contact` fields (`email`, `hours`, `serviceArea`, `form` when sources exist) in the initial write; it then runs the section-1 command; the script patches `contact.offices` (one per `.spec/shared/business/locations/*/` record, fields per the emitted shape), sets scalar `contact.phone`/`contact.address` from `offices[0]` (deleting the scalar keys when the list is empty), deletes `footer.contact`, and exits `SITE_CHROME_MISSING` when the file is absent — so the script runs after the file's first write, never as its creator. Zero recorded offices emits `contact.offices: []`; it is not a HALT.
- Validation Checklist: update the two lines AC 4 covers ("`site-chrome.json` carries exactly `header`, `footer`, `logo`, `contact`" stays; "Contact chrome populated from `/.spec/shared/business/` with absent fields omitted" is rewritten to the script contract).

Chunks that must land first: none — the script name is fixed in the plan; the writer is another unit. Paths this unit owns: the one markdown file. Worker worktree created at commit `19cb6c4ecc`.

## 5. Do-not, reasons and exceptions

- Do not create or edit `emit-site-chrome.ts`, `business-records/index.ts`, `verify-astro-architecture.js`, or any test — other units own them.
- Do not remove the `hours`/`email` examples wholesale — prose still writes non-record fields; only `phone`/`address`/`offices` move to the script.
- Do not invent flags beyond `--site-chrome`/`--business-root`.
- Never run `git stash`; set work aside as a WIP commit, `git reset --soft 19cb6c4ecc` before the final commit so one cherry-pick carries the unit.
- Return a mismatch instead of changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. Add the `business_data_path` optional input (AC 3).
2. Update example JSON + Footer-chrome + Contact-chrome paragraphs (AC 1, 2, 5, 6).
3. Update the Validation Checklist lines (AC 4) and re-check AC 6.

Advisory size: 1 file, under 6 turns.

## 7. Commands

Doc-only unit; no changed-test runner applies. Sanity check:

- `grep -n "footer.contact" .claude/skills/dev-build-astro/subroutines/prep/shared-data-prepass.md` → at most the deletion line (AC 6).

Keep output via `akrogon run-check --name prepass-doc-u4 -- <cmd>` and cite the printed `check prepass-doc-u4: <exit> <path>` line.

## 8. Done-when, evidence and report

AC 1–6 met; one commit carrying only the subroutine markdown edit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
