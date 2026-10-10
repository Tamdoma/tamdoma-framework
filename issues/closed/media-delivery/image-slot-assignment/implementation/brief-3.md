# Sub-brief U3 — pre-assembly recheck in image-prop-wiring

## 1. Goal

Implement plan D6: after `phases/image-prop-wiring` normalizes entries to `SectionImage[]`, the same `checkImageSlots` predicate rechecks every instantiated slot against the assignment manifest — `IMAGE_SLOT_UNASSIGNED` on a manifest-declared slot with no wired bytes, `IMAGE_SLOT_SHARED_IDENTITY` on one `source_identity` bound to the same slot across two pages. `requiresImage` absent stays a skip only for undeclared slots.

## 2. Numbered acceptance criteria

1. `phases/image-prop-wiring.md` gains a recheck step (after Step 5 normalize/write-back): run the shared checker `bun .claude/skills/_shared/scripts/image-slot-assignment.ts check --compositions <composition_maps_path> --data <data_files_path>`; map each returned `SlotGap` to the halt table — `missing`/`suggestion_only`/`empty_plural`/`empty_pool` → `IMAGE_SLOT_UNASSIGNED: page <page> section <section> slot <slot>: <code>`; `shared_identity` → `IMAGE_SLOT_SHARED_IDENTITY: page <page> section <section> slot <slot>`. When no `assignment-manifest.json` exists under `<composition_maps_path>`, the recheck is skipped (pre-assignment runs stay legal).
2. `image-prop-wiring.js` gains the recheck in `verify-composition-coverage.js`'s call path: after `validateImagePropWiring`, invoke the shared `check` CLI (Bun.spawnSync on `image-slot-assignment.ts`) when `<composition_maps_path>/assignment-manifest.json` exists, appending mapped violations through the existing `violations`/`warnings` arrays with the new codes.
3. New codes `IMAGE_SLOT_UNASSIGNED` and `IMAGE_SLOT_SHARED_IDENTITY` are added to the subroutine's HALT-code table and the `.js` predicate comments; existing `IMAGE_PROP_*` codes unchanged.
4. `dev-build-astro/kit/contracts.md` SectionImage normalization block gains the recheck contract: manifest-declared slots are verified after wiring independent of `requiresImage`, and the two new codes are named.
5. A required slot absent from the manifest fails even when the component lacks `requiresImage`; an optional-gallery-style entry with no images does not hide another section's gap (the checker reports per slot).

## 3. Read-first

- `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md` (Steps 1-6, HALT codes, Validation list)
- `.claude/skills/dev-build-astro/scripts/lib/composition/image-prop-wiring.js` (predicate shape, violations/warnings arrays)
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` lines ~670-710 and ~960-990 (`validateImagePropWiring` call sites — add the recheck beside them)
- `.claude/skills/_shared/scripts/image-slot-assignment.ts` (`check` CLI: `--compositions`, `--data`, gap codes, exit 1 on non-empty)
- `.claude/skills/dev-build-astro/kit/contracts.md` SectionImage block (~lines 293-336)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

**Owned paths:** `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md`, `.claude/skills/dev-build-astro/scripts/lib/composition/image-prop-wiring.js`, `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` (the two call-site regions only), `.claude/skills/dev-build-astro/kit/contracts.md` (SectionImage block only).

- The JS recheck is a thin shell: `spawnSync` the `check` CLI with `--compositions <compositionMapsPath> --data <projectPath>/src/data` (paths already available at the call sites — verify the actual variable names there), parse stdout `SlotGap[]`, map each to a violation string using the codes above; on spawn or parse failure record a violation, never swallow.
- `--pool-map` is omitted in the wired domain: `empty_pool` is a composition-domain signal; at recheck time absence of bytes is `IMAGE_SLOT_UNASSIGNED`.
- Skip rule: `existsSync(<compositionMapsPath>/assignment-manifest.json)` gates the spawn; absent manifest means the assignment stage has not run and existing `IMAGE_PROP_*` coverage applies unchanged.
- The subroutine doc step belongs after the normalize/write-back step so it sees final `images[]`.

## 5. Do-not

- Do not duplicate the gap predicate in JS — call the shared CLI. Exception: none.
- Do not change `IMAGE_PROP_*` semantics, the `requiresImage` halt predicate, or `IMAGE_SOURCES`. Exception: none.
- Do not make the manifest mandatory — absent manifest skips the recheck (the audit phase owns producing it). Exception: none.
- Do not renumber or reorder the subroutine's existing steps beyond inserting the recheck. Exception: none.
- Restated: return a mismatch with evidence instead of widening scope; only a revised brief from A authorizes an exception.

## 6. Ordered steps

1. Read the read-first files; find the two `validateImagePropWiring` call sites in `verify-composition-coverage.js` and confirm the variable names for `compositionMapsPath`/`projectPath` available there.
2. Write the JS recheck (`runImageSlotRecheck` in `image-prop-wiring.js`, exported) and wire it at both call sites.
3. Update `image-prop-wiring.md` (new step + HALT codes + Validation line) and `contracts.md` (SectionImage block).
4. If `verify-image-prop-wiring-fixtures.js` or an existing test exercises the call path, run it; a small fixture test for the recheck is welcome inside the existing test surface rather than a new file.
5. Run the changed-tests command and any targeted check; paste output.

## 7. Commands

`AKROGON_BASE=9722632da1f732838e7a627376ec23a97ad38ad5` — `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`

## 8. Done-when, evidence, report

Recheck wired at both call sites, docs updated, changed-tests clean.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
