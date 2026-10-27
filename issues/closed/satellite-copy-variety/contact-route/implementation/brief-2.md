# Sub-brief 2 — U2: build-pools sizing and search-pool doc

Worktree: `/home/ivan/.akrogon/worktrees/framework/contact-route-u2`

## 1. Goal

Implement plan decisions D5 and D6 of `plan.md`: `buildPools` no longer sizes, counts or writes `pools/slug-pools/contact/default.json`; it skips contact observation entries (they stay in `observations-pools.json` but produce nothing). The search subroutine doc stops citing a contact slug file.

## 2. Numbered acceptance criteria

1. After `buildPools`, `pools/slug-pools/contact/default.json` does not exist; all other pools write as before.
2. `expectedFiles` in `build-pools.ts` no longer adds a contact slug file entry.
3. A contact entry in `observations-pools.json` is skipped (no read of a contact pool file, no error, no output for it).
4. `search-pools-citations.md` names no contact slug-pool file and no contact-pool discovery example.
5. The contact-pair pool (`pools/field_profile:layout/contact-pairs/default.json`) is untouched — pairs still draw.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` — `expectedFiles`, `buildFiles` (contact writes ~line 460–470), `countObservations` contact branch.
- `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md` — contact pool lines near its end and its discovery example.
- `plan.md` in the leaf folder, decisions D5–D6.

## 4. Change list and needed interfaces

Files you own and edit:

- `.claude/skills/arch-discover-providers/scripts/build-pools.ts`
  - `expectedFiles`: remove the `contact` slug-pool sizing branch (the block pushing `pools/slug-pools/contact/${entry.slug_pool}.json` driven by `needsContactPool`).
  - `countObservations`: remove its contact branch (`contactEntries`/`needsContactPool`) since nothing consumes it now.
  - `buildFiles`: remove the `writeContactPool` call block; delete `writeContactPool` and `needsContactPool` if they become dead.
  - `search-pools-citations.md` is NOT this file — it is the doc below.
- `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md`
  - Remove the "Contact and peer slug pools" line citing `pools/slug-pools/contact/default.json`.
  - In its example table replace `slug-pools/contact` with `slug-pools/topn` (topn is the only remaining slug pool) and update the example text to a topn name. Update the "slug-pool families: contact + topn" wording to "slug-pool family: topn" or equivalent.

Do NOT edit tests, fixtures, `site-draws.ts`, `network-plan.ts`, `generate-sitemap.ts` (other units own them). Do NOT remove contact entries from `observations-pools.json` — D5 skips them at build time so a stale input file still runs.

## 5. Do-not, reasons and exceptions

- Do not write or edit tests.
- Do not delete or empty `observations-pools.json` contact entries.
- Do not touch the contact-pair pool code or files.
- A wrong expected outcome (e.g. the pool file still needed by another script) is a mismatch — return it with evidence, do not work around it.
- Restating: a mismatch returns with evidence rather than changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. `build-pools.ts`: remove `needsContactPool`/`writeContactPool`/`contactEntries` machinery and their call sites.
2. `search-pools-citations.md`: remove contact citation line, retarget example to topn, fix family wording.
3. Verify `bun x tsc --noEmit` on build-pools.ts produces no new errors.
4. Commit your chunk on the worktree's detached HEAD.

Advisory size: 2 files, under 10 turns.

## 7. Commands

- `bun x tsc --noEmit --skipLibCheck --module esnext --target esnext --moduleResolution bundler --strict false .claude/skills/arch-discover-providers/scripts/build-pools.ts` — same result class as HEAD.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
