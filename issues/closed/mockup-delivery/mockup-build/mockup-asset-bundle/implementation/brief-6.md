# Brief U6: review repairs F1-F3 — absorbed assets, declared tier pin, connected stage-4 replay

## 1. Goal

Repair the three Fixes B handed to A (`review-B.md`, 2026-10-09 check.repair): F1 (stage 4 must replay the recorded delivery through the real media chain), F2 (tier check must verify the skill's independently declared pin, not a transcript-derived one), F3 (the prep-copied brand logo must be hash-bound in provenance and covered by the adapter). Plan amended: D1, D2, D7, D8 and new unit U6.

## 2. Numbered acceptance criteria

- AC1 (F3): `stageMockupBundle` covers every file present under `<outputPath>/assets/` at staging time, not only photo-map entries. Non-map files enter provenance with `delivered_path` = bundle-relative path, `source_path` = the same delivered path, `derivative_hash` = sha256 of the staged bytes, `kind` = `'asset'`. Map entries keep their existing fields. Idempotent: re-running stage over an already-staged bundle produces identical provenance.
- AC2 (F3): `resolveReviewedBundle` verifies and returns `'asset'` entries exactly like photo entries — a deleted or byte-flipped `assets/logo.svg` raises `MOCKUP_BUNDLE_DERIVATIVE_MISSING` naming `assets/logo.svg`. Extend `mockup-bundle.test.ts`.
- AC3 (F3 docs): the three prep flows document the coverage: `variant-planner.md` (Step 10 copies run before Step 10.5 staging; provenance covers them as `kind: 'asset'`), `page-planner.md` Step 4.5, `phases/whole-skill-page-mockups.md` Step 5.5 — provenance covers the pool entries plus every file already under `assets/`.
- AC4 (F2): `record-mockup-bundle.ts` `tierCheck` takes the required pin from the dispatched skill's declared SKILL.md frontmatter (`model`, `effort`) via the `skillPin` idiom in `composition-spine.test.ts` (with `extractFrontmatter` from wherever that test imports it — check its import), never from the transcript; capture fails the stage (`fail()`) when `checkChildTier` reports a mismatch. `LAUNCH_PIN` stays for the `claude -p` parent only; add a comment that it pins the parent.
- AC5 (F2): `media-intake-spine.test.ts` stage-4 tier test calls `checkChildTier` against the declared frontmatter pin of each dispatched skill (same `skillPin` idiom; declare it locally or import the helper — follow composition-spine's import path for `extractFrontmatter`), not `session.tier_check`. Keep asserting `tier_check.pass === true` as capture evidence.
- AC6 (F1): commit the recorded delivery under `.claude/hooks/tests/fixtures/mockup-bundle/delivery/`:
  - `delivery/sources/` ← copy of the recorded consumer's `.spec/shared/business/media/photos/` tree (3 photos + `logos/logo.png` + `README.md`), from `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer/.spec/shared/business/media/photos/`. Structure it so the test can copy its contents into a temp `SOURCE_PHOTOS_REL` tree verbatim (i.e. preserve `home/`, `logos/` subdirs).
  - `delivery/assets/` ← the recorded shared assets tree minus photos that identical staging reproduces: copy `assets/logo.svg` plus the recorded `assets/photos/` tree and the recorded root `assets/provenance.json` from the consumer's `…/deliverables/design/mockups/mockup/assets/` (note: keep the recorded provenance under a distinct name like `provenance.recorded.json` so the test's live-staged `provenance.json` never collides).
  - `delivery/pages/variant-01-harbor-ledger.html`, `delivery/pages/variant-02-dock-street-workbook.html` ← the recorded per-folder HTML files.
  - Verify integrity before committing: every file under `delivery/assets/` (except the renamed provenance) hashes to the matching `derivative_hash` in the recorded provenance; every photo `delivered_path` appears in both. If a hash fails, stop and report a mismatch — do not patch bytes.
- AC7 (F1): stage-4 replay connects the real chain. In `media-intake-spine.test.ts`: copy `delivery/sources/` into a temp `SOURCE_PHOTOS_REL`, run `runPhotoIntake`, assert each map `output_path` basename appears as a `delivered_path` in the recorded provenance with equal hash (proves stage-1 chain reproduces the recorded pool). Then build a bundle dir: copy `delivery/assets/` content (except `provenance.recorded.json`) into `<bundleDir>/assets/`, run `stageMockupBundle`, assert the written `assets/provenance.json` equals the recorded provenance **plus** an `assets/logo.svg` `kind:'asset'` entry (order-insensitive compare). Run `resolveReviewedBundle(bundleDir)` and assert every recorded HTML's local asset reference (`<img src>`, `url(...)`, `href` to `assets/`) resolves inside the bundle and, when it names `assets/photos/…`, equals a provenance `delivered_path` with matching verified bytes. Extract the reference list from the two committed HTML files at `delivery/pages/` (they are per-folder pages, so refs are folder-relative). A mutated copy of a page (e.g. rewrite one photo src to `assets/photos/does-not-exist.webp`) fails the same validation — the negative can run through a small test-local validation helper or by asserting the parsed ref isn't in the provenance set; either way, show the connected check goes red on a wrong reference.
- AC8: recording script `buildDeliveryFolders`/fixture capture also writes `delivery/` (sources, assets tree as `provenance.recorded.json`, pages) so a future re-record regenerates every fixture stage 4 needs. Keep the existing recordings-dir layout unchanged.
- AC9: fixture README gains a `delivery/` section: contents provenance (copied from the recorded consumer at revision `90360490b804d585c71218f073d32f6857d2df71`, self-authenticating via provenance hashes), and one line that a re-record overwrites it.
- AC10: all existing tests stay green; new/changed expectations must fail before the code change where feasible (red-green is advisory here: at minimum run the new AC6/AC7 assertions against the pre-repair module mentally-verified — the asset-absorb and pin changes are the code edits; tests must genuinely exercise them).

## 3. Read-first list

- `review-B.md` F1/F2/F3 (in the leaf folder — read the three Fix blocks).
- `plan.md` amended D1/D2/D7/D8 + U6.
- `.claude/skills/_shared/scripts/mockup-bundle.ts` — extend `stageMockupBundle`.
- `.claude/workflow/scripts/record-mockup-bundle.ts` — `tierCheck`, `buildDeliveryFolders`, fixture writes.
- `.claude/hooks/tests/composition-spine.test.ts` — `skillPin` + `extractFrontmatter` import idiom.
- `.claude/hooks/tests/media-intake-spine.test.ts` stage-4 block + `.claude/hooks/tests/mockup-bundle.test.ts`.
- `.claude/hooks/tests/fixtures/mockup-bundle/` — recordings, evidence, README.
- Consumer leftovers: `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer/.spec/shared/business/media/photos/` and `…/deliverables/design/mockups/mockup/` (assets/, per-variant folders' HTML).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `mockup-bundle.ts`: in `stageMockupBundle`, after writing map entries, walk `<bundleDir>/assets/` (recursive, exclude `provenance.json`, exclude `assets/photos/**` already covered — or skip any delivered_path already in the entry set) and append `{delivered_path, source_path: delivered_path, derivative_hash: sha256File(abs), kind: 'asset'}`. Keep `files` sorted deterministically (map order then asset alpha, or sort all by delivered_path — pick one, document in comment). Update the module docstring's provenance description.
- `record-mockup-bundle.ts`: `tierCheck(dispatch)` → `const pin = skillPin(dispatch.skill)` then `checkChildTier(dispatch, transcript, pin)`; on `!pass` call `fail(label + ': tier check failed: ' + …)` (harden: B requires capture fail, not `log`). Add `skillPin` helper reading `.claude/skills/<skill>/SKILL.md` frontmatter via the same `extractFrontmatter` helper composition-spine uses — import it from its module, don't copy the YAML parsing. Write `delivery/` fixtures next to recordings (sources/assets/pages as AC6).
- `media-intake-spine.test.ts`: AC5 declared-pin tier check; AC7 connected replay (new `test` blocks or extend existing). Keep the walk/server-logs mount assertions.
- `mockup-bundle.test.ts`: AC2 `'asset'` entry cases (logo staged then resolve; deleted/flipped logo → named error; idempotent re-stage).
- Docs: three subroutine files per AC3 — one or two lines each, no restructure.
- Fixture README per AC9.

## 5. Do-not, reasons and exceptions

- Do not modify `session.json`, `transcript.jsonl`, hook-capture, evidence, or `walk.json` — recordings are never hand-patched (the recorded tier_check rows stay historical; the replay asserts the declared pin independently).
- Do not re-record the walk: the provenance change is code-generated and proven through the connected replay; a live re-record would need a clean-worktree consumer rebuild for no additional criterion.
- Do not change `checkChildTier` in `session-trace.ts` — the fix is the caller's expected pin.
- Do not commit binary fixtures larger than the recorded ones; keep `.webp` bytes as they are (smallest real evidence).
- Do not touch `input-resolution.md`, `design-variant-batch`, or the write gate — out of repair scope.
- Mismatches return with evidence; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. Copy AC6's fixture inputs from the consumer; verify every hash against recorded provenance; if anything fails, stop and report.
2. Extend `mockup-bundle.ts` (absorb assets) and `mockup-bundle.test.ts` (AC2 asset cases); run it red-green.
3. Update `record-mockup-bundle.ts` (declared pin + delivery capture).
4. Update the three subroutine docs (AC3).
5. Rework stage 4 in `media-intake-spine.test.ts` (AC5 declared pin + AC7 connected replay + negative); run it.
6. Update fixture README (AC9).
7. Run `bun test --isolate` on both test files; then changed-tests command (§7).
8. Commit on detached HEAD (`fix: bind brand logo in mockup provenance, declare tier pin, replay recorded delivery`). Existing test files change → `Test-Change:` trailers citing review-B F1/F2/F3 + plan U6:
   - `Test-Change: .claude/hooks/tests/media-intake-spine.test.ts review-B F1/F2 + plan U6: connected replay of recorded delivery, declared frontmatter tier pin`
   - `Test-Change: .claude/hooks/tests/mockup-bundle.test.ts review-B F3 + plan U6: provenance covers prep-copied assets as kind asset`

Advisory size: about 8 files + new `delivery/` fixture tree, under 20 turns.

## 7. Commands

- Targeted: `bun test --isolate ./.claude/hooks/tests/media-intake-spine.test.ts ./.claude/hooks/tests/mockup-bundle.test.ts`
- Changed tests: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'` with `AKROGON_BASE=9722632da1f732838e7a627376ec23a97ad38ad5`

## 8. Done-when, evidence and report

Both targeted files green; changed-tests exit 0; `delivery/` committed and hash-verified; one commit with the two trailers; report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
