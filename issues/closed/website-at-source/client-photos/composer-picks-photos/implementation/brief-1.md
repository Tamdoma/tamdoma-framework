# brief-1 — U1: reviewed fills are the only fills

Worker unit U1 of leaf `composer-picks-photos` (issue `website-at-source/client-photos`, repo `framework`).

## 1. Goal

`assignImageSlots` today silently fills unfilled composition slots from the
media pool (`--pool-map`), so a page can pass the slot audit on pool
pictures the owner never reviewed. **Criterion 1:** only reviewed fills
write manifest slots — a reviewed `media_path` (or a template member's
`by_page` fill) assigns its own image hashed from bytes; an unfilled slot
gets no manifest entry and no derived image, and `checkImageSlots` reports
it `missing`/`suggestion_only`/`empty_plural` as today. `shared_identity`
stops existing as a gap code and as a recheck halt route.

## 2. Acceptance criteria

1. `assign` writes an `assignment-manifest.json` slot only for (a) custom
   `media_path` fills and (b) template `by_page` member fills, each with
   `assigned.pool_revision == 'reviewed'` and `derivative_hash` = sha256 of
   the resolved bytes. `by_page` may name every member.
2. Unfilled slots write no manifest entry; `check` still reports
   `missing`/`suggestion_only`/`empty_plural`/`empty_pool` exactly as today.
3. `AssignmentManifest` drops the top-level `pool_revision` field;
   `AssignedImage.pool_revision` stays but is only ever `'reviewed'`;
   `AssignInput.pool_map_path` becomes optional and is ignored (no pool map
   read at all inside `assign`); the `assign` CLI drops `--pool-map` —
   usage `assign --compositions <dir> [--writer-manifest <file>]
   [--secondary <file>]`; `check` keeps `--pool-map` for `empty_pool`.
4. `checkImageSlots` loses `fills`, `sharedIdentityGaps`, `reviewedKeys`,
   the `pool_revision != 'reviewed'` filter, and `'shared_identity'` leaves
   `SlotGapCode`. Template `by_page` semantics and the manifest-declared-slot
   wired check stay.
5. `image-prop-wiring.js` `runImageSlotRecheck`: the `shared_identity` arm is
   deleted — every mapped gap records `IMAGE_SLOT_UNASSIGNED`; the docstring
   header comment drops the `shared_identity -> IMAGE_SLOT_SHARED_IDENTITY`
   line; `.claude/skills/dev-build-astro/test/image-prop-wiring/
   slot-recheck-shared-identity/` is deleted;
   `subroutines/phases/image-prop-wiring.md` drops the shared_identity map
   row, its failures-table row, and the checklist mention (line ~165, ~211,
   ~222).
6. Spine pack flip (`.claude/hooks/tests/fixtures/image-slot-assignment/`):
   - `pack/compositions/custom/about.json`: hero `image` gains
     `"media_path": "/.spec/shared/business/media/photos/team.jpg"`.
   - `pack/compositions/templates/service.json`: hero section gains
     `images: [{ "slot": "image", "by_page": { "plumbing": { "media_path":
     "/.spec/shared/business/media/photos/plumbing-team.jpg" } } }]`
     (variant/image decl untouched — images[] supersedes).
   - New `pack/compositions/.spec/shared/business/media/photos/` holds
     `team.jpg` and `plumbing-team.jpg` (copy any existing photo bytes —
     e.g. write the literal string 'team-bytes'/'plumbing-bytes'; only the
     bytes' existence matters).
7. All planned tests pass (section 6). You do NOT edit any `.test.ts`.

## 3. Read-first list

1. `.claude/skills/_shared/scripts/image-slot-assignment.ts` — the file you change.
2. `.claude/hooks/tests/image-slot-assignment.test.ts` — repaired expectations, your contract.
3. `.claude/skills/dev-build-astro/scripts/lib/composition/image-prop-wiring.js` — the `shared_identity` arm ~line 190.
4. `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md` — lines ~165, ~211, ~222.
5. `.claude/skills/dev-build-astro/test/image-prop-wiring/` — fixture dirs incl. `slot-recheck-shared-identity` (delete it).
6. `.claude/hooks/tests/media-intake-spine.test.ts` — stage 3b expectations (~line 341-470).
7. `.claude/hooks/tests/fixtures/image-slot-assignment/pack/` — compositions + new `.spec/` media dir.
8. `.claude/skills/_shared/scripts/site-media-publisher.ts` — confirm no edit needed (tolerates reviewed-only).

## 4. Change list

### `image-slot-assignment.ts`

- Header comment + usage line: assign drops `--pool-map`; describe
  reviewed-only fills.
- `AssignInput`: `pool_map_path` -> `pool_map_path: str | None = None`
  (ignored inside assign; kept optional so existing callers like
  site-media-publisher.test.ts that pass it keep type-checking).
- `assignImageSlots`: delete `readPoolMap`/`poolMap`/`eligible`/`claimed`/
  `relSet`, the `pickFromPool`-equivalent inline pick block, and the
  `claimed` bookkeeping on reviewed fills; delete top-level `pool_revision`
  from `AssignmentManifest` and the emitted dict. `seen` dedupe stays.
  Reviewed fills (custom `media_path`, template `by_page`) write entries as
  today. Unfilled slots push nothing.
- `checkImageSlots`/`checkComposition`/`checkWired`: delete `fills`,
  `sharedIdentityGaps`, `reviewedKeys`, the `manifestEntry.assigned.
  pool_revision != 'reviewed'` filter (all entries are reviewed), and
  `'shared_identity'` from `SlotGapCode`. Everything else in check stays.
- `main()`: `assign` flag list drops `--pool-map` (not required, not
  allowed); usage line updated. `check` flags unchanged.

### `image-prop-wiring.js` + `image-prop-wiring.md`

- Delete the `if (gap.code === 'shared_identity')` arm — all gaps record
  `IMAGE_SLOT_UNASSIGNED: <label>: <code>`.
- Header comment: drop the `shared_identity -> IMAGE_SLOT_SHARED_IDENTITY`
  line.
- `.md`: remove the `shared_identity` -> `IMAGE_SLOT_SHARED_IDENTITY` map
  row (~165), the `IMAGE_SLOT_SHARED_IDENTITY` failures-table row (~211),
  and `, no IMAGE_SLOT_SHARED_IDENTITY` from the checklist (~222).
- Delete `.claude/skills/dev-build-astro/test/image-prop-wiring/
  slot-recheck-shared-identity/` entirely.

### Spine pack

- `pack/compositions/custom/about.json`: hero `image` gains
  `"media_path": "/.spec/shared/business/media/photos/team.jpg"`.
- `pack/compositions/templates/service.json`: hero section gains
  `"images": [{ "slot": "image", "by_page": { "plumbing": { "media_path":
  "/.spec/shared/business/media/photos/plumbing-team.jpg" } } }]` (keep
  variant/image — images[] supersedes).
- `pack/compositions/.spec/shared/business/media/photos/team.jpg` and
  `plumbing-team.jpg`: write small marker bytes (e.g. the strings
  `team-bytes`, `plumbing-team-bytes`).
- `recordings/README.md`: if it mentions stage-3b/`create.3b`, update its
  wording to "reviewed fills land, unfilled stay unfilled". If no such
  file/rows exist in this checkout, skip.

### `contracts.md` — SKIP entirely; worker 2 found the planned text absent.

## 5. Rules

- Worktree: `/home/ivan/.akrogon/worktrees/framework/composer-picks-photos-u1`
  (detached at leaf test-commit `19db3b3e`). Run `bun install
  --frozen-lockfile --backend=copyfile` first.
- Own ONLY: `image-slot-assignment.ts`, `image-prop-wiring.js`,
  `image-prop-wiring.md`, `test/image-prop-wiring/slot-recheck-shared-identity/`,
  `pack/` under `tests/fixtures/image-slot-assignment/`.
- Never touch any `tests/*.test.ts`, `design-compose-batch/SKILL.md`, the
  create-compositions subroutine docs, `composition-slot-audit.md`, or
  `contracts.md` (worker 2 owns docs).
- Write/edit no `.test.ts`. A red planned test with correct code = report a
  mismatch, don't fix the test.
- Command output via `akrogon run-check --name <label> -- <cmd>`; cite the
  `check <label>: <exit> <path>` lines.
- One commit; message starts `composer-picks-photos:`.
- `site-media-publisher.ts` and `extract-template-family.ts` need NO
  changes (verified: they tolerate reviewed-only manifests; the publisher's
  non-reviewed branches are inert). If you find otherwise, report a
  mismatch.

## 6. Targeted test commands

```
akrogon run-check --name u1-slots -- bun test ./.claude/hooks/tests/image-slot-assignment.test.ts
akrogon run-check --name u1-recheck -- bun run test:image-prop-wiring
akrogon run-check --name u1-spine -- bun test ./.claude/hooks/tests/media-intake-spine.test.ts
akrogon run-check --name u1-types -- bun run hooks:typecheck
```

`u1-slots`/`u1-spine` are red before your change, green after.

## 7. Environment

- Repo `framework` (tamdoma); `bun` on PATH; deps via `bun install` in your
  worktree only.
- Lane worktree `/home/ivan/.akrogon/worktrees/framework/composer-picks-photos`
  is A's — read for reference, never edit/commit there.

## 8. Report

- Commit ID; changed files (path — what/why); `check <label>: <exit> <path>`
  per run-check + ≤10-line failure excerpts; mismatches with smallest brief
  fix; known limitations.

## 8. Report — filled by U1

Commit: `d33413655c` — "composer-picks-photos: reviewed fills are the only manifest fills"

### Changed files

- `.claude/skills/_shared/scripts/image-slot-assignment.ts` — assign writes
  manifest slots only for reviewed fills (custom `media_path`, template
  `by_page`); pool-pick block, `readPoolMap` call, `claimed`/`relSet`
  bookkeeping and top-level `AssignmentManifest.pool_revision` deleted;
  `AssignInput.pool_map_path` now optional+ignored; `SlotGapCode` drops
  `shared_identity`; `fills`/`sharedIdentityGaps`/`reviewedKeys` and the
  non-reviewed manifest filter deleted from check; `assign` CLI drops
  `--pool-map`; header/usage updated. `check` keeps `--pool-map` for
  `empty_pool`.
- `.claude/skills/dev-build-astro/scripts/lib/composition/image-prop-wiring.js`
  — `shared_identity` arm deleted; every gap records
  `IMAGE_SLOT_UNASSIGNED: <label>: <code>`; header comment line removed.
- `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md`
  — shared_identity map row, failures-table row and checklist mention removed.
- `.claude/skills/dev-build-astro/test/image-prop-wiring/slot-recheck-shared-identity/`
  — deleted.
- `.claude/hooks/tests/fixtures/image-slot-assignment/pack/compositions/custom/about.json`
  — hero image gains `media_path` team.jpg (reviewed fill → `about|hero|image`).
- `.../pack/compositions/templates/service.json` — hero gains `images[]`
  with `by_page.plumbing.media_path` (→ `plumbing|hero|image`).
- `.../pack/compositions/.spec/shared/business/media/photos/{team.jpg,plumbing-team.jpg}`
  — new marker-byte photos so stage 3b resolves real bytes.
- `.gitignore` — negation `!.claude/hooks/tests/fixtures/image-slot-assignment/**/.spec`;
  without it the new pack bytes never commit (same pattern as unit-outcome).
- Skipped: `recordings/README.md` (no stage-3b/create.3b rows in this
  checkout), `contracts.md` (per brief), `site-media-publisher.ts` and
  `extract-template-family.ts` (no changes needed — confirmed).

### Checks

- `check u1-slots: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/website-at-source/client-photos/composer-picks-photos/implementation/check-u1-slots-1795488992878-2502942.log` — 28/28 pass.
- `check u1-recheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/website-at-source/client-photos/composer-picks-photos/implementation/check-u1-recheck-1795488998412-2509836.log` — all 17 fixtures pass.
- `check u1-types: 2 /home/ivan/Work/infra/tamdoma/framework/issues/open/website-at-source/client-photos/composer-picks-photos/implementation/check-u1-types-1795489004058-2509840.log`:
  ```
  .claude/hooks/tests/image-slot-assignment.test.ts(235,30): error TS2367:
  This comparison appears to be unintentional because the types
  'SlotGapCode' and '"shared_identity"' have no overlap.
  ```
- `check u1-spine: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/website-at-source/client-photos/composer-picks-photos/implementation/check-u1-spine-1795489016578-2526920.log`
  — 18 pass, 2 fail:
  ```
  (fail) by_page family: ... :504 expect(assign.exitCode).toBe(0)
    error: assign failed: usage: ... [--secondary <file>]  Received: 2
  (fail) two-member template family ... :699 same usage exit 2
  ```
  Stage 3b (was red before) is green.

### Mismatches (unrepaired tests; U1 may not edit `.test.ts`)

- M1: `image-slot-assignment.test.ts:235` compares `g.code !==
  'shared_identity'`; TS2367 once the literal leaves `SlotGapCode` (brief
  §2.4). Smallest fix: delete the assertion or compare via a plain string
  (`!g.code.startsWith('shared')`). Nothing in the code can typecheck around it.
- M2: `media-intake-spine.test.ts` still passes `--pool-map` to `assign`
  at lines ~501 (`by_page family`) and ~696/~751 (`two-member template
  family`) → usage exit 2; the latter also expects pool-pick semantics
  (`entitySlots` length 2, `pool_revision === 'isa-pool-r2'`, distinct
  pool picks). Brief §2.3 requires `--pool-map` dropped/not allowed.
  Smallest fix: strip the flag from those spawns and rebind expectations to
  reviewed fills (e.g. give 'heating' a `by_page` entry). If tolerated
  flags were intended instead, the brief should say "`--pool-map` accepted
  but ignored" — code change is one allowed-list entry.
- M3: `fixtures/image-slot-assignment/scripts/capture.ts:464` still spawns
  `assign --pool-map` — outside U1's owned paths (own only `pack/`);
  recapture/regen will hit usage exit 2. Fix: drop the flag there too.

### Known limitations

- `u1-types` and `u1-spine` remain red purely on the stale test
  expectations above; all product-code behavior matches §2.
- Old manifests on disk may still carry `pool_revision` (top-level or
  non-'reviewed' entries); `loadManifest` ignores the top-level field and
  check no longer filters per-entry values — every manifest entry is treated
  as reviewed.
- `AssignInput.pool_map_path` stays in the type (optional, ignored) so
  existing callers type-check, per §2.3.
