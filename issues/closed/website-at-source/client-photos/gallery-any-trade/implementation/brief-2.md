# Brief 2 — delete `mediaSource` everywhere it is read (U2)

## 1. Goal

The gallery's feed is `images[]`; `mediaSource` is deleted from every live contract, validator, schema and kit fixture that reads it (seed #838, plan D6/D7/D8). No live surface may carry the key after this commit.

## 2. Numbered acceptance criteria

1. `grep -rn "mediaSource" .claude/skills/` (excluding nothing inside `skills/`; recordings under `.claude/hooks/tests/` are out of scope) — zero hits in the files listed below. One allowed exception: `dev-build-astro/test/offer-scoping/run-fixtures.ts` whose `mediaSourceRoot` variable is unrelated — leave it.
2. `node .claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js` exits 0 with `positive-local-business` PASS on its `images[]` form.
3. `bun test --isolate ./.claude/skills/design-create-compositions/test/aggregation.test.ts` exits 0.
4. `bun run contracts:verify` exits 0.
5. `section-shape-contract.ts` and `.md` `client-gallery` `allows_absent_when` text reads exactly: `absent when the pool holds no client photo` (in the `.md` table cell; no trailing words added).

## 3. Read-first list

- `.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js` (whole file; `validatePathSafety` scans only `section.mediaSource.manifest_path` — it and its call die with the key)
- `.claude/skills/design-create-compositions/kit/fixtures/canonical-section-coherence/` (directory)
- `.claude/skills/design-create-compositions/kit/contracts.md` (`mediaSource` at ~line 82, validation rules 4 and 13 at ~lines 356, 365)
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` (Gate 3 ~line 157, Gate 4 item 10 ~line 183, Gate 9 item 1 ~line 318)
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md` (~line 88)
- `.claude/skills/_shared/schemas/section-shape-contract.md` (client-gallery table row) and `.ts` (`allows_absent_when`, ~line 178)
- `.claude/skills/design-create-components/libraries/canonical-sections/client-gallery.md` (whole file)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (edit nothing else):

- `.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js`
- `.claude/skills/design-create-compositions/kit/fixtures/canonical-section-coherence/*.json`
- `.claude/skills/design-create-compositions/kit/contracts.md`
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md`
- `.claude/skills/_shared/schemas/section-shape-contract.md`
- `.claude/skills/_shared/schemas/section-shape-contract.ts`
- `.claude/skills/design-create-components/libraries/canonical-sections/client-gallery.md`

Already landed in the test commit — do not touch: `positive-local-business.json` (`images[]` feed, green right now), `test/aggregation.test.ts`.

Concrete edits in the runner (`verify-canonical-section-coherence-fixtures.js`):

- Delete `validatePathSafety` and `const pathSafetyHalt = validatePathSafety(fixture); if (pathSafetyHalt) return pathSafetyHalt;`.
- Delete the `if (section.component === 'comp-section-client-gallery' && section.mediaSource) { ... CANONICAL_MEDIA_MANIFEST_EMPTY ... }` block inside `validateCanonicalCoherence`.
- Remove `media-empty-negative`, `unsafe-manifest-path-negative`, `unsafe-manifest-external-url-negative`, `unsafe-manifest-public-path-negative` from the fixture name loop.
- Delete those four JSON files from `kit/fixtures/canonical-section-coherence/` (`git rm`).
- Remove the `"mediaManifests": {}` key from `framing-missing-negative.json`, `framing-literal-negative.json`, `framing-unresolved-negative.json` (dead key once the reader is gone; remove from any other remaining fixture that carries it).

In `design-create-compositions/kit/contracts.md`:

- Delete the `` `mediaSource`: Media-assignment metadata… `` bullet in Optional Fields.
- Validation rule 4: drop `and mediaSource.manifest_path values` (keep `media_path`/`images[].by_page` wording).
- Validation rule 13: `mediaSource is media-assignment metadata and propsSource is a prop authority; neither counts as a content authority.` → `propsSource is a prop authority; it does not count as a content authority.` (same sentence slot, minimal edit).

In `composition-validator.md`:

- Gate 3 scan sentence: remove `, and mediaSource.manifest_path` so it scans `media_path`, `image.media_path`, `images[].media_path`, `images[].by_page.*.media_path`. Remove the bullet `mediaSource.manifest_path values NOT starting with /.spec/`.
- Gate 4: delete item 10 (`When mediaSource is present…`). Renumber 11→10, 12→11 to keep the list sequential.
- Gate 9: delete item 1 (`comp-section-client-gallery … CANONICAL_MEDIA_MANIFEST_EMPTY`), renumber 2→1, 3→2, 4→3.

In `composition-slot-audit.md`: in the path-safety findings bullet, remove `or mediaSource.manifest_path` so it reads `any media_path — including a by_page member media_path — matching the contracts' unsafe patterns (…)`.

In `section-shape-contract.ts` (client-gallery entry): `allows_absent_when: 'mediaSource manifest resolves empty only when the section is conditional and absent'` → `allows_absent_when: 'absent when the pool holds no client photo'`. Same replacement in the `.md` table cell (text inside the cell, no other column touched). `fields`, `field_roles`, `component_props` unchanged — `images` stays a legal prop.

In `client-gallery.md`: rewrite for the `images[]` feed, minimal and faithful:

- Purpose: pairs writer framing through `content_source` with composition-carried images — replace the `mediaSource` sentence.
- Keep `PhotoManifest` only if still referenced; otherwise drop it and describe `images[]` entries `{ slot, media_path, alt?, caption? }` exactly as the compositions contract does (`media_path` under `/public/` or `/.spec/`).
- Composition Example: replace the `mediaSource` block with an `images` array (two `{slot, media_path}` entries).
- Verifiers: delete both manifest bullets; keep/introduce that `images[].media_path` participates in Gate 3 path safety (already true via the generic scan).
- Migration Note: rewrite the gallery paragraph so a hand-rolled gallery keeps writer framing copy and carries photos in `images[]` (`media_path` under `/public/` or `/.spec/`); keep the service-area-grid paragraph verbatim.

Interfaces: none exported; the runner's `validatePathSafety`/`fixture.mediaManifests` disappear as a pair.

## 5. Do-not, reasons and exceptions

- Do not edit `positive-local-business.json` or `aggregation.test.ts` — already correct from the test commit; a planned test that stays red with correct product code is a mismatch returned to A.
- Do not touch `dev-build-astro/test/offer-scoping/run-fixtures.ts` (`mediaSourceRoot` is a different word, not the key) or anything under `.claude/hooks/tests/` (committed recordings stay).
- Do not edit files outside the owned list — sibling workers own `verify-local-business-coverage.ts`, `design-create-components/kit/contracts.md`, `gap-analysis.md`, `SKILL.md`, `extract-unit-specs.md`.
- Do not add a new validation path for `images[]` — Gate 3/Gate 4 items 8–9 already cover it.
- Never run `git stash` (shared across worktrees). To set work aside: WIP commit, then `git reset --soft 8d6a2ab0d1` and one final commit before returning.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

## 6. Ordered steps (≈10 files, ≈40 turns)

1. Runner: delete `validatePathSafety` + call, the client-gallery `mediaSource` conditional, the four fixture names. `git rm` the four fixture JSONs. Remove `mediaManifests` keys from remaining fixtures. AC2 first run — expect all PASS including `positive-local-business` on `images[]`.
2. `design-create-compositions/kit/contracts.md`: bullet + rules 4 and 13. AC1.
3. `composition-validator.md`: Gate 3 scan + bullet, Gate 4 item 10, Gate 9 item 1 (+renumber). AC1.
4. `composition-slot-audit.md`: path-safety bullet. AC1.
5. `section-shape-contract.ts` + `.md`: `allows_absent_when` text. AC5.
6. `client-gallery.md`: Purpose, Example, Verifiers, Migration Note. AC1.
7. Greps: `grep -rn "mediaSource" .claude/skills/` — only `run-fixtures.ts` (`mediaSourceRoot`) may remain; verify zero in owned files. AC1.
8. `bun test --isolate ./.claude/skills/design-create-compositions/test/aggregation.test.ts`. AC3.
9. `bun run contracts:verify`. AC4.

## 7. Commands

- `node .claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js`
- `bun test --isolate ./.claude/skills/design-create-compositions/test/aggregation.test.ts`
- `bun run contracts:verify`
- `grep -rn "mediaSource" .claude/skills/`

Keep output via `akrogon run-check --name u2-coherence -- <cmd>` for the runner's final green run and cite the `check u2-coherence: <exit> <path>` line.

## 8. Done-when, evidence and report

All five acceptance criteria green; four fixture files deleted; one commit on detached HEAD at 8d6a2ab0d1 (squash WIPs via `git reset --soft` first). A commit touching an existing test/fixture file needs `Test-Change: <exact path> <source and reason>` per file — you are deleting four fixture files and editing three (`mediaManifests` key removal), so cite each of those seven paths in your trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
