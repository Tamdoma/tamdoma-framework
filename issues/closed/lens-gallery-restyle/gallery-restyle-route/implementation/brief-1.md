# Brief U1 — restyle scripts (gallery-restyle-route leaf, wave 1)

## 1. Goal

Implement plan decisions D1–D5: the deterministic restyle machinery for `dev-lens-connector` — three new scripts under `.claude/skills/dev-lens-connector/scripts/` plus a `--files` flag on `generate-gallery.ts`. This leaf repaints the gallery of the active published mockup round in place; you build the preparation, publish.json rewrite and served-check scripts. No Lens calls, no subprocess to network.

## 2. Numbered acceptance criteria

From `plan.md` (the leaf contract — read it at `/home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-restyle-route/plan.md`), your work is proven by the committed test file `.claude/skills/dev-lens-connector/test/restyle.test.ts` (8 cases, currently all red). Do not edit tests. Observable outcomes:

1. `restyle-prepare.ts --deliverable-dir <dir> --presentation <path>` exits non-zero naming every offending path, and changes zero files on disk, when: the session's `active_round` has no `_lens-review/round-NNN/publish.json`; any round folder newer than `active_round` exists under `_lens-review/` or `_lens-publish/`; any reviewed path is missing from `_lens-publish/round-NNN/` or differs in SHA-256 from its `publish.json.files[]` entry.
2. On a valid round it installs a new `index.html` (atomic temp+rename) generated from the presentation, keeping the previous `<title>` text when no `--title` is given, linking the published HTML in `publish.json.files[]` order, then deletes gallery-only paths the new index no longer references. Reviewed files stay byte-identical.
3. `restyle-publish-state.ts --deliverable-dir <dir>` rewrites `publish.json.files[]`: reviewed entries unchanged and in original relative order, the `index.html` entry, current gallery-only entries sorted by path, `_font-delivery.json` when present. Every other key is preserved verbatim; `session.json`/`review-link.latest.json` untouched. Written via `writeRoundArtifact`.
4. `restyle-verify-served.ts --served <path> --index <path>` exits 0 when the served HTML carries the index's `<title>`, every `./`-href card link and every `--gallery-*` declaration line; exits non-zero naming the missing item otherwise (a script tag appended to the served copy must still pass).
5. `generate-gallery.ts` accepts `--files <json-path>`: a JSON array of `.html` paths relative to the index output dir, used verbatim and in given order as the variant card list, bypassing `readActiveSet`/`intendedHtmlFiles`; `index.html` in the list is an error. Existing calls without `--files` are unchanged.

## 3. Read-first

- `plan.md` at the leaf folder — D1–D5, interfaces section, criterion observations.
- `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts` — `generateGalleryHtml`, `parsePresentation`, CLI tail.
- `.claude/skills/dev-lens-connector/scripts/libraries/review-state.ts` — `readReviewSession`, `scanRounds`, `writeRoundArtifact`, atomic write.
- `.claude/skills/_shared/scripts/mockup-dependencies.ts` — `readMockupDependencies` (per-status dependency list).
- `.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts` — `localAssetRefs` (exported; reuse for the new index's reference check).
- `.claude/skills/dev-lens-connector/test/restyle.test.ts` — the proof; read it to see exact expectations (fixture layout, `publish.json` shape: `{round, gallery, review, review_link, files: [{path, sha256}]}`).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (yours alone this wave):

- `.claude/skills/dev-lens-connector/scripts/restyle-prepare.ts` (new)
- `.claude/skills/dev-lens-connector/scripts/restyle-publish-state.ts` (new)
- `.claude/skills/dev-lens-connector/scripts/restyle-verify-served.ts` (new)
- `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts` (`--files` flag only)
- `.claude/skills/dev-lens-connector/scripts/libraries/restyle-round.ts` (new, optional — shared classification helper if you factor it; both scripts need the same classification)

No prerequisites from other units; disjoint from U2 (docs) and U3 (blueprints). Shared test resource: none.

Classification (D1): reviewed = every `files[]` entry ending `.html` except `index.html`, plus transitive local dependency closure of each of those HTML files via `readMockupDependencies(abs, publishDir)` (status `present` entries only are dependencies; a `missing`/`outside` status is a refusal naming that path). Every closure path must appear in `files[]` with equal sha256. Gallery-only = `files[]` paths outside reviewed, excluding `index.html`.

Preparation refusals (D2) also cover: `index.html` absent from `files[]`; any local asset the *new* index references that is missing on disk, or is a reviewed path whose bytes differ from its recorded hash (a new index must not overwrite reviewed bytes). New-index generation must happen to a temp path (e.g. generator `--out` into `mkdtemp`), all validation first, then atomic install.

Title default (D6): parse existing `index.html`'s `<title>...</title>` for the new index's title.

## 5. Do-not, reasons and exceptions

- Do not edit `test/restyle.test.ts` or any test file — planned tests are locked; a red or wrong expectation is a mismatch returned to A, not a test fix.
- Do not touch `SKILL.md`, `subroutines/`, blueprints, or `verify-connector-fixtures.ts` — owned by U2/U3 or out of scope.
- Do not add halt codes, schema changes, or `ensure-review-link` logic — not this unit.
- Do not change publish-path behavior of `generate-gallery.ts` — only additive `--files` mode.
- No new npm dependencies; Node/Bun builtins plus the existing script imports only.
- Scope conflict or missing interface → return a mismatch with evidence; the exception is a revised brief from A.

## 6. Ordered steps

1. `generate-gallery.ts`: add `--files` parsing + wiring (criterion 5). Run the generator-side test.
2. `restyle-prepare.ts` (criteria 1, 2): session read → newer-round scan → publish.json parse → reviewed verification → generate new index to temp → reference check → atomic install + stale gallery-only delete.
3. `restyle-publish-state.ts` (criterion 3).
4. `restyle-verify-served.ts` (criterion 4).
5. Run the full targeted test file; all 8 must pass.

Advisory size: ~4 files, under 25 turns.

## 7. Commands

- `bun test ./.claude/skills/dev-lens-connector/test/restyle.test.ts`
- Spot-check existing generator behavior untouched: `bun test ./.claude/skills/dev-lens-connector/test/`

Keep output you cite through `akrogon run-check --name <label> -- <cmd>`; `akrogon log <path>` reads a cited log.

## 8. Done-when, evidence and report

All 8 cases in `restyle.test.ts` green on your worktree HEAD; existing connector tests unchanged-green; commits on your worktree carry the leaf branch name context in the message subject only.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
