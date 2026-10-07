# Brief 2 (unit U2, wave 1): status-page generator + finalize doc rewrite

## 1. Goal

Replace byte-copy of `kit/thank-you.astro`/`kit/form-error.astro` with a deterministic generator `scripts/generate-status-pages.mjs` that emits status pages from the project's own layout, props, locale, main landmark, status component and page data. Plan decisions D1, D3, D5. Leaf: `status-page-generation` under `form-status-pages`.

## 2. Acceptance criteria

1. `node scripts/generate-status-pages.mjs --project <dir> --forms <json>` generates `src/pages/thank-you.astro` and `src/pages/form-error.astro`, plus one page per distinct `thank_you_path` in the forms JSON (`<path>` = value with leading/trailing slashes stripped). `--forms` JSON shape: `[{name, thank_you_path?}]`; empty/absent file → emit nothing, report `written: []`.
2. Generated pages import the project's own layout and pass `title`/`description`/`noIndex={true}` plus every other required layout prop satisfied by name lookup in the page's data file (`src/data/pages/<stem>.json`, key `prop`, then `meta.<prop>`); an unsatisfied required prop → report `STATUS_PROP_UNSATISFIED:<prop>` and skip that page (no partial file).
3. Copy comes only from the page data file keys `meta.{title,description}`, `hero.{eyebrow,title,lead}`, `block.{heading,body}`, optional `home`. When `src/components/StatusPanel.astro` exists, emit `<StatusPanel data={data} />`; otherwise inline the kit section markup using those keys.
4. `thank-you` pages (shared + per-`thank_you_path`) inline the status-lead script in a `<script is:inline slot="head">` before an `initStatusLead({transport, forms})` call where `transport` = `'gtm'` when `src/data/analytics.public.json` has `gtm_container_id`, `'ga4-direct'` when `ga4_measurement_id`, else `'none'`; `forms` = the collected entries' `{key,name}` (key = `name` slugified: lowercase, non-`[a-z0-9]` runs → `-`, trimmed). `form-error.astro` carries no lead script. Script source defaults to `kit/status-lead.js` (resolved relative to the generator file) and accepts a `--status-lead <path>` override; unreadable → `STATUS_LEAD_SCRIPT_MISSING` finding and that page is skipped.
5. Layout resolution: single `.astro` in `src/layouts/` → it; else `BaseLayout.astro` if present; else majority `import` of `*/layouts/*.astro` across `src/pages/`; none → `STATUS_LAYOUT_MISSING`, no writes. Read `<main id="...">` from the layout and record it; missing → finding `STATUS_MAIN_LANDMARK_MISSING`, pages still written.
6. Existing project file at an emission target is never touched: grep it for `initStatusLead` and `noIndex` (thank-you targets; `noIndex` only for form-error), report `STATUS_PAGE_REPAIR:<path>:<what>` findings naming the page owner (the batch route binding when discoverable, else `page-batch`), and continue.
7. Reports `written`/`preserved`/`findings` as JSON on stdout and exits non-zero only on invocation errors (missing `--project`, unreadable forms file).
8. `subroutines/finalize/page-assembly-finalize.md` Step 8 rewritten to invoke this script (keeps `offer_slug`/`per-offer` tokens and the project-override language); frontmatter `outputs_written`/`outputs` updated (pages "generated", not "from kit", kit paths no longer byte-copied); validation checklist's `BAKED_FORM_KEY`/byte-identical lines replaced with generation-equivalents; `.indexability-intent.json` and `.page-bindings.json` handling unchanged.
9. `SKILL.md` row for `finalize/page-assembly-finalize` updated to describe generated status pages (one-line description fix).
10. A runnable self-check exists: `node scripts/generate-status-pages.mjs --self-test` runs the generator against a scratch fixture under `os.tmpdir()` exercising AC 2-6 (extra-prop layout, non-`main-content` main id, owned page preserved+finding) and prints results. Keep it inside the script, in the repo's `verify-*.js` self-test style.

## 3. Read-first

- `subroutines/finalize/page-assembly-finalize.md` (:199-220 is the replaced copy block; frontmatter at top; checklist at bottom)
- `kit/thank-you.astro`, `kit/form-error.astro` (source of the inline section markup + lead-seed semantics — do NOT copy the `script[src*="gtm.js"]` sniff; transport is stamped)
- `kit/status-lead.js` — written by a sibling worker this wave and may be absent in your worktree; the generator inlines the file's contents at run time. The `--status-lead` override lets `--self-test` plant a stub copy in its tmp fixture, so AC 4 is verified without the sibling file.
- `scripts/reserve-offer.ts` + `subroutines/prep/offer-reservation.md` (script-backed subroutine precedent), `scripts/verify-404.js` (script style + self-test idiom)
- `test/offer-scoping/run-fixtures.ts` lines ~56-62 (DOC_CONTRACTS literals that must survive in the doc)
- `subroutines/analytics/apply-config.md` (sink keys `gtm_container_id`/`ga4_measurement_id`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owns: `scripts/generate-status-pages.mjs` (new), `subroutines/finalize/page-assembly-finalize.md`, `.claude/skills/dev-build-astro/SKILL.md` (one row).

Doc Step 8 contract (write this as the new emission rule): collect form entries as today; when non-empty run `node .claude/skills/dev-build-astro/scripts/generate-status-pages.mjs --project [output_path] --forms <tmp json of [{name, thank_you_path?}]>`; shared `thank-you` emitted only when ≥1 entry lacks `thank_you_path`; per-path pages one per distinct path, first entry wins on collision; project files preserved + findings logged to the execution log and recorded on the page's binding `sources` note. Step ordering with Steps 7/10/11 unchanged.

## 5. Do-not

- No dependencies beyond Node stdlib (`node:` imports only — the script runs under `node`, not bun).
- No runtime dependency on Astro parsing; the Props surface is read by regex on `interface Props` (non-optional `key:` without a default in destructure) — a `ponytail:` comment naming this ceiling is required.
- Do not modify `kit/status-lead.js` or `kit/*.astro` (sibling unit owns); do not touch `run.js` or any fixture.
- Do not emit `noindex` meta or `slot="head"` robots — layout owns it via `noIndex={true}`.
- Mismatch rule: return a mismatch with evidence instead of widening scope.

Exclusions exist to keep the generator dependency-free and disjoint from sibling-owned files; the only authorized exception is a revised brief.

## 6. Ordered steps

1. Write `scripts/generate-status-pages.mjs` (AC 1-7, 10).
2. Rewrite Step 8 + frontmatter + checklist lines in `page-assembly-finalize.md` (AC 8). Preserve `offer_slug` and `per-offer` literals — `offer-scoping` greps them.
3. Update the SKILL.md catalog row (AC 9).
4. Run `--self-test`, then changed-tests command.

About 3-4 files, ~25 turns.

## 7. Commands

`cd <worktree> && bun install` once, then:
`AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

All ACs met; `--self-test` prints pass; changed-tests green. Commit only this chunk on the detached worktree HEAD. Return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
