---
leaf: first-boot-acceptance
slot: A
phase: plan.synthesis
sources: ["#908", "#909"]
---

# Execution plan: first-boot acceptance

## Goal in one sentence

Make the first-boot and acceptance verifiers schema-driven so a project whose home collection is not `pages` can pass first boot end to end, while every live acceptance write carries an undo registered before its publish, the served-page proof decodes HTML entities exactly once, and the cleanup naming/documenting fleet never re-breaks these flows.

## Binding decisions (design.md, do not reopen)

1. **#909/4a**: `proveServedPage` decodes HTML entities in exactly one pass before comparing `present`/`absent`. No markdown condition exists — the write roundtrip always writes all six values because the seed has no markdown or portable-text field type (the brief's "markdown-test plan" turns out empty; this is the elegance-first reading the spot checks validated).
2. **#909/4a**: `run-acceptance` stays fail-fast, registers an undo immediately after every successful live write (before its publish, because publish itself throws), and after a failure runs pending undos newest-first, reporting each undo failure beside the original failure without replacing it.
3. **#908/5a**: first-boot check 5 clones home's live entry into `home.collection`, writes all six values into the first `type:"text"` field of a block type home already holds, reads the served page at the collection's `urlPattern`, and deletes the hard-coded fields/blocks/`pages` assumptions entirely.
4. Check 5 reads the seed itself (same file check 1 reads: `.emdash/seed.json` then `seed/seed.json`); spot check b's correction is live: check 1 reads the same file but through its own inline parse — extract a shared `readSeed` helper in `verify-first-boot.ts` rather than duplicating the lookup loop.
5. Verification is red-only-verifier plus consumer-green: new tests fail on `main` and pass only together with the implementation spike; no partial intermediate states are accepted as proof.

## What is already done in this worktree

Only test files are modified; all product spikes were reverted after green validation:

- `M .claude/skills/dev-build-emdash/test/served-page-proof.test.ts` — 3 new tests (entities in present/absent, decode-once). Red on main, green with the spike.
- `M .claude/skills/dev-build-emdash/test/first-boot.test.ts` — stub generalized (any-collection create/PUT/DELETE/publish, rev keys derived from the request URL, last-segment slug serving, `createStatus`/`createProbe` options), `writeProject` now writes a realistic seed (`blockTypes` with `currentVersion`/`versions[].fields`, top-level `urlPattern`, dynamic home collection), 5 acceptance-undo tests, 4 check-5 tests. The old roundtrip assertions of hard-coded `eyebrow`/`heading`/`subheadline` fields and `featured`/`archived`/`eventDate` drops were removed — they tested the old hard-coded behavior the design deletes.

Implementation-side reverted spikes proved consumer green: full file 46 pass / 0 fail with both spikes applied (evidence below).

## Read-first list (grounding index order)

Fork `#908` analysis: `issues/open/emdash-launch-fleet/first-boot-schema-driven/response-analysis-20260328T181900Z.md`
Fork `#909` analysis: `issues/open/emdash-launch-fleet/first-boot-live-write-undo/response-analysis-20260328T181906Z.md`
Cleanup fleet index: `issues/open/emdash-launch-fleet/cleanup-cascade-cleanup-fleet/response-index-20260328T183751Z.md`
Doc cascade index: `issues/open/emdash-launch-fleet/operator-doc-cascade/response-index-20260328T183511Z.md`

Skill docs to edit late: `.claude/skills/dev-build-emdash/SKILL.md` (lines 35, 133), `docs/manual/emdash.md` (lines 156–181).

## Waves

- **U1** (decode entities once): owns `.claude/skills/dev-build-emdash/scripts/content-update.ts`. No shared test resource.
- **U2** (acceptance undo chain): owns `.claude/skills/dev-build-emdash/scripts/run-acceptance.ts`. No shared test resource (the test file `first-boot.test.ts` is read-only during implementation).
- **U3** (check 5 schema-driven): owns `.claude/skills/dev-build-emdash/scripts/verify-first-boot.ts`. Same read-only test resource.
- **U4** (retained check + docs): owns `scripts/check-emdash-cleanup-retained.sh`, `.claude/skills/dev-build-emdash/SKILL.md` lines 35/133, `docs/manual/emdash.md` lines 156–181. Depends on U2+U3 landed (the retained check greps the implemented product files).

Wave 1: U1, U2, U3 (disjoint owned paths, no dependency). Wave 2: U4. Three units in wave 1 is the cap; if the orchestrator prefers fewer parallel workers, serial order U1 → U2 → U3 → U4 is equally valid since no unit reads another's output except U4.

Run sizes: U1 seconds, U2 minutes (the full first-boot file is ~124s green because the setting-redo test waits through retries), U3 minutes, U4 seconds. No restart boundaries needed — no run exceeds minutes. Docs affected: the two named doc targets, one line each above; no other agent or human doc is affected.

## Work order

### Slice 1 — decode entities once (`#909` criterion 1) — implement first, smallest blast radius

**File**: `.claude/skills/dev-build-emdash/scripts/content-update.ts`, `proveServedPage`.

1. Import `decodeHtml` from the existing `../../../../shared/html-entities` module (already used by `audit-emdash`, `test-emdash`, `audit-site`, `plan-migration` — do not duplicate the table or the regex).
2. Compute `const decoded: string = decodeHtml(html)` once at the top of `proveServedPage` and run both `present` and `absent` `includes` checks against `decoded`.
3. Nothing else changes: `fetchText`, callers, and the needle strings stay byte-identical.

Tests already exist and are red. Proof commands:

```bash
bun test --isolate ./.claude/skills/dev-build-emdash/test/served-page-proof.test.ts
```

Red evidence on main: exit 1, 3 pass / 3 fail — `implementation/check-final-red-served-page-1795890719227-3996905.log` (and earlier `check-criterion1-file-red-1795888033182-2966837.log`).
Green evidence with spike: exit 0, 6 pass / 0 fail — `implementation/check-criterion1-file-green-spike-1795888066059-2977605.log`.
Baseline pre-change file green: `implementation/check-served-page-file-green-1795887976346-2937803.log`.

### Slice 2 — acceptance undo chain (`#909` criteria 2–3) — the core diff

**File**: `.claude/skills/dev-build-emdash/scripts/run-acceptance.ts`.

The validated spike shape (recreate it; it is the reference implementation):

1. **Undo registry** inside `runAcceptance`, after `mark`:
   - `undos: Array<{label, undo}>`, `registerUndo(label, fn)`, `dischargeUndo(label)` (removes by label), `runUndos()` looping `while (undos.length > 0)` popping from the end (newest-first), collecting `{label, error}` failures without stopping.
2. **Failure boundary**: wrap the whole body after `getEntry`/`putEntry` definitions in `try { ... } catch (error) { const failures = await runUndos(); throw wrapUndoFailures(error, failures); }`. `wrapUndoFailures` attaches `err.undo = "undo <label>: <error>; ..."` (a single string joining all failures) to the original error and rethrows the original error — never a new error type, never replacing the original message/code. The existing `steps` evidence is unchanged.
3. **Registration points** — each immediately after the successful PUT (before the publish call, because publish throws too):
   - `block-edit` after block edit PUT: re-reads the entry fresh inside the undo (`getEntry()`), restores `blockOld` into a deep clone of the data as it was written, PUTs with the fresh rev, publishes. Key invariant: undos must not reuse stale revs — always re-fetch.
   - `add-block` after add PUT: removes the `acc-<stamp>` block, fresh rev, publish.
   - `media-upload` immediately after the upload succeeds (before the entry is even touched): DELETEs `/_emdash/api/media/<mediaId>`, treating non-2xx as an undo failure with redacted body.
   - `image-write` after image PUT: restores `imgOldMedia`/`imgOldAlt` into the gallery element (or the single-object field when `imgIndex === -1`), fresh rev, publish.
   - `menu-edit` after the menu write returns `applied`: writes the old label back through `writeMenuItem` (same seam, expected = new, desired = old); a non-`applied` result is an undo failure carrying `back.reason`.
   - `setting-edit` same pattern through `writeSiteSetting`.
4. **Discharge points**: after each happy-path revert publish completes (`dischargeUndo("block-edit")` after the block revert publish, etc.), and `dischargeUndo("media-upload")` after the happy-path media DELETE. Order matters: the media delete on the happy path discharges the upload undo so a later failure does not re-delete an already-deleted upload.
5. Keep the existing happy-path media DELETE's `.catch(() => null)` — it is pre-existing behavior, out of scope.

Tests already exist and are red: 5 tests covering image-before-media ordering (via `record.calls`), `err.undo` content beside the original failure, menu+setting newest-first ordering, fail-fast never reaching menu/setting writes, and media deletion when no image object field exists.

Proof command:

```bash
bun test --isolate --timeout 30000 ./.claude/skills/dev-build-emdash/test/first-boot.test.ts
```

Red evidence on main (final state): exit 1, 38 pass / 8 fail — `implementation/check-final-red-consumer-1795890689947-3958916.log` (4 acceptance-undo fails + 4 check-5 fails).
Green evidence with both spikes: exit 0, 46 pass / 0 fail — `implementation/check-both-spikes-file-green-1795890299810-3885744.log`.
Undo-only green spike (before the stub generalization): `implementation/check-criterion2-undo-green-spike-1795889608602-3732055.log`; undo-only red: `implementation/check-criterion2-undo-red-final-1795889634110-3742553.log`.

Note: one acceptance test (`undoes menu and setting writes newest-first`) takes ~10s in the red state because the setting step retries against a hidden setting — expected, do not tune timeouts.

### Slice 3 — first-boot check 5 schema-driven (`#908` criteria 1–7) — depends on nothing in slices 1–2, but land after slice 2 so failures stay attributable

**File**: `.claude/skills/dev-build-emdash/scripts/verify-first-boot.ts` only.

1. **Helpers** (validated spike shape):
   - `readSeed(projectRoot)`: the lookup loop currently inline in `checkOne` (`.emdash/seed.json` → `seed/seed.json`), returning `{seed, invalidRel}`. Refactor `checkOne` to consume it — same behavior, invalid JSON still fails check 1 with `<rel> is not JSON`.
   - `seedTextFieldFor(seed, liveData)`: walk `liveData.blocks` in order; for each block with `_key`/`_type`, look up `seed.blockTypes` by slug, pick `versions[]` matching `currentVersion` (fall back to `versions[0]`), return `{blockKey, field}` of the first field with `type: "text"`. Return null when nothing matches.
   - `seedCollectionRow(seed, slug)`, `urlForPattern(pattern, slug)` (`split("{slug}").join(slug)`, strip trailing slashes except root).
2. **checkFive rewrite**:
   - Read the seed; missing seed → `FIRST_BOOT_FIELD_ROUNDTRIP` "missing seed.json at .emdash/seed.json or seed/seed.json".
   - `urlPattern` absent or empty on the home collection row → fail naming `urlPattern` and the collection, before any create (test asserts zero field temps exist).
   - No text field found → fail naming `text` and `blockTypes`, before any create.
   - Clone `liveData` verbatim (deep clone, all keys — no more deleting `featured`/`archived`/`eventDate`, no more forcing `title`/`eyebrow`/`heading`/`subheadline`); write the combined six-value string into the located block's field: `<unicode>-<stamp>\n\nField line one <stamp>\nField line two <stamp>\n\n| Col1 | Col2 |\n| --- | --- |\n| A | B |\n\n- Item 1\n  - Nested 1a\n\nSee [about](/about)`. The single combined string is the spike shape and satisfies every roundtrip assertion already in the file (unicode, newline survival, table, nested list, link).
   - POST `/_emdash/api/content/<home.collection>`; non-201 → fail with `fixture create status <n>: <redacted body first 400 chars>` (`redact()` already exists in this file — reuse, do not reimplement).
   - Every subsequent `/pages/` literal becomes `encodeURIComponent(home.collection)`: roundtrip GET, PUT, publish, cleanup DELETE (4 sites — the spike missed the DELETE once; check all).
   - Served read at `base + urlForPattern(urlPattern, slug)` instead of `base + "/" + slug`.
3. Do not touch checks 1–4, 6, 7 beyond the `readSeed` extraction in check 1.

Tests already exist and are red: 4 tests (custom `ofis` collection happy path asserting all six values landed in the first text field of the first block and delete used `ofis/<id>`; missing-text-field redo naming `text`; missing-urlPattern redo naming `urlPattern`; non-201 create reporting the redacted body with the probe token absent and `<redacted>` present, body truncated under 500 chars).

Proof command: same as slice 2 (same file). Red evidence: same final-red log above (4 check-5 fails). Slice-local red: `implementation/check-criterion3-check5-red-1795890144857-3882492.log` (4/4 fail on main product). Green: `implementation/check-both-spikes-file-green-1795890299810-3885744.log`.

### Slice 4 — retained fleet + docs (`#908` criteria 3–4, `#909` criterion 5)

1. **Retained cleanup check** — add to `scripts/check-emdash-cleanup-retained.sh` one line per the design's table:
   - `grep -RInE --include='*.ts' 'content/pages' .claude/skills/dev-build-emdash/scripts | grep -vE 'verify-first-boot|content-update' || true` style checks are wrong — instead follow the existing script's pattern: for each retired hard-coded string (`"content/pages"` literals in `verify-first-boot.ts` outside the seeded default, `first-boot-fields` hard-coded field forcing), assert absence with a named failure. Read the script first; it already has the pass/fail plumbing and the shellcheck-clean style. Keep the check specific: `verify-first-boot.ts` must not contain `"/_emdash/api/content/pages"` as a literal after slice 3 (the publish seam `publishRevision` already takes the collection parameter).
   - Verify with `bash scripts/check-emdash-cleanup-retained.sh` green and `shellcheck` clean (the repo hooks run shellcheck on `*.sh`; run `shellcheck scripts/check-emdash-cleanup-retained.sh` manually too).
2. **Docs** — last, after behavior lands:
   - `.claude/skills/dev-build-emdash/SKILL.md` line 35: verify-first-boot description — replace the "writes fixed fields" claim with the schema-driven description (writes the first text field of a home block, cloned live entry, collection from `page-entry-map.json`).
   - SKILL.md line 133: the api-content-paths claim — check whether the collection-specific path guidance needs the dynamic-collection note.
   - `docs/manual/emdash.md` lines 156–181: the first-boot section — same correction, plus the acceptance undo semantics (undos run newest-first on failure, undo failures surface in `err.undo`).
   - Stay inside the named line ranges; the rest of the doc cascade belongs to the sibling `operator-doc-cascade` leaf.

### Slice 5 — verification close-out

1. Full file green without any spike: `bun test --isolate --timeout 30000 ./.claude/skills/dev-build-emdash/test/first-boot.test.ts` → 46 pass / 0 fail.
2. `bun test --isolate ./.claude/skills/dev-build-emdash/test/served-page-proof.test.ts` → 6 pass / 0 fail.
3. `bash scripts/check-emdash-cleanup-retained.sh` → exit 0.
4. `shellcheck` on the modified script.
5. Confirm no regression in sibling consumers of `decodeHtml` — none needed: the module is untouched, only a new importer appears.

## Test-change justifications (required `Test-Change:` trailers, in commit order)

1. `served-page-proof.test.ts` — added 3 tests pinning entity decoding before comparison and single-pass decode semantics; no existing assertions changed.
2. `first-boot.test.ts` roundtrip assertions — the old test asserted the fixture forced `eyebrow`/`heading`/`subheadline` and dropped `featured`/`archived`/`eventDate`; that was the hard-coded `#908` behavior the design deletes, so those assertions are removed and replaced by the clone-fidelity assertions (clone carries home's live keys verbatim, all six values in the first text field).
3. `first-boot.test.ts` `writeProject`/`makeStub` generalization — the stub's `pages`-only routes and the fixture's two-collection seed could not represent a custom home collection; generalized to any collection with rev keys derived from request URLs, plus `createStatus`/`createProbe` for the non-201 redo test. Existing happy-path tests keep passing unchanged, which is the compatibility proof.
4. Redo-test temp-count assertions — initially written as `temps.length === 0`, corrected to count only `first-boot-fields-` temps because check 4 legitimately creates its own temp first; the narrowed assertion still pins "no field fixture is created" exactly.

## Per-decision condition checks (lifecycle line 53)

- **D-undo-before-publish** (register undo after the write, before its publish): the condition "publish throws with the write live" is reachable in every write step; the tests force `publishFailsOn` per step and assert the undo ran — this case fails on main because no undo exists (red output in `check-criterion2-undo-red-final-1795889634110-3742553.log`: the publish-failure tests fail on missing undo calls in `record.calls`). No separate temporary-edit case is needed: the violation case and the criterion case are the same because the behavior does not exist on main at all.
- **D-newest-first** (undos run newest-first): the menu+setting test forces the setting proof to fail after both writes and asserts the observed call order `setting-writeback` before `menu-writeback` — a wrong-order implementation fails this test (red on main in the same log; a reversed-order violation would fail the ordering assertions while the writes succeed, which is the distinguishing power).
- **D-fresh-rev** (undo writes re-read the entry before writing back): the stub enforces strict revs — a stale-rev undo PUT gets 409, the undo fails, and `err.undo` appears in tests that expect a clean undo chain; the condition cannot silently pass. Traced: the only rev source is `getEntry()` inside the undo; no other state carries revs across steps.
- **D-decode-once** (`decodeHtml` applied exactly once): the double-encoded needles (`&amp;amp;` present, `<tag>` absent) fail on both zero passes (raw compare, the main violation — red in `check-final-red-served-page-1795890719227-3996905.log`) and two passes (double decode would surface `&amp;` as `&` and `<tag>` as present). One case, both violations.
- **D-collection-dynamic** (every content path uses `home.collection`): the custom `ofis` happy-path test fails if any of create/GET/PUT/publish/DELETE hard-codes `pages` because the stub keys revs and deletes per real collection — red on main in `check-criterion3-check5-red-1795890144857-3882492.log` where the first literal `pages` create mismatches. Traced through all four call sites inside checkFive.
- **D-redact-non201** (non-201 create logs the redacted body): the probe token in the response body must never appear in the finding while the first 300 chars of the body do — fails if redaction is missing (token visible) or if the body is dropped entirely (no `create` detail). Red on main because main reports only the bare status.
- **D-fail-before-create** (missing field/urlPattern fails before any write): both redo tests assert zero `first-boot-fields-` temps exist — a create-then-fail implementation leaves a temp and fails the assertion.

## Risks and watch items

- **R1**: `publishRevision` already accepts a collection parameter — the only `/pages/` literals are in `verify-first-boot.ts` and `run-acceptance.ts` uses the ref collection throughout. Confirm no new literal sneaks into `content-update.ts` while editing.
- **R2**: Undo functions must re-fetch the entry before writing back (fresh `_rev`); the spike validated this against the strict-rev stub. Skipping the re-fetch passes the lenient stub but breaks live — the strict rev checking in `makeAcceptanceFetch` is what makes the tests meaningful; do not weaken it.
- **R3**: The `err.undo` shape is a single joined string (`"undo <label>: <err>; undo <label2>: <err2>"`) — the tests assert substring membership, so keep the exact `undo <label>:` prefix format.
- **R4**: `writeSiteSetting`/`writeMenuItem` conflict/skip statuses inside an undo are failures — surface `back.reason`, do not swallow.
- **R5**: Do not implement the media-upload registration inside the `if (imgField !== null)` branch — the upload succeeds regardless of whether an image field exists; the no-image-field test (`acceptance deletes the uploaded media when no image field exists`) pins this.
- **R6**: The repo is behind `origin/main` by 18 commits in this worktree's view — do not rebase or merge as part of this leaf; the merge slot handles ordering. Implement against the checked-out base.
- **R7**: `decodeHtml` is shared code — import it, never copy the entity table. If the import path resolution differs in `content-update.ts` (it sits deeper than the other consumers), verify with a typecheck (`bun run hooks:typecheck` covers skill scripts only if they're in scope; otherwise a direct `bun build --no-bundle` or the test run itself is the proof — the test run is sufficient since bun resolves imports at runtime).

## Definition of done for implement-issue

1. All three product files implemented per slices 1–3; slice 4 script+docs edits done.
2. The two test files (already modified in the worktree) pass green with zero further test modifications.
3. Red/green evidence chain complete in the leaf's `implementation/` folder (already present; add the final green runs).
4. Commits carry the `Test-Change:` trailers listed above, one commit per slice in slice order, no product change and test change mixed in a single commit without the trailer.
5. No operator questions were needed and none are outstanding.
