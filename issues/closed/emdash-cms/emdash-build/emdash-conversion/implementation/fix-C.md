# Brief fix-C: menu structure preservation (F3)

## 1. Goal

Repair review-B finding F3: `build-seed` flattens dropdown groups and drops CTA/mega-menu rendering intent.
Preserve the supported navigation shape through the seed into the live adapter. Plan check.fix notes F3; design
content-model 2a (menus for navigation).

## 2. Numbered acceptance criteria

1. `build-seed` preserves dropdown group headers + clickability (`header`, `headerClickable`) and item CTA type
   from `navigation.json` into the seed menu, in the item shape the live `menuToNavigation` adapter consumes
   (read the adapter + `typed-header-template.astro` first; do not invent a parallel shape). Mega-menu category
   groups are traversed, not dropped.
2. Passing the generated primary menu for the committed fixture through the real `menuToNavigation` yields the
   `Locations` dropdown with its `Towns` group + two links and `Contact` keeping CTA treatment (currently: two
   empty clickable groups + CTA degraded to link). A test asserts this with the real adapter + typed renderer.
3. Crawl compare stays green with zero issues on the real chain (navigation/structure parity holds with the
   preserved shape on both sides).
4. `bun test` on owned/touched paths + full skill dir green; kit suite green if kit touched; section 7 green.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `review-B.md` F3 and `plan.md` check.fix notes
- `scripts/build-seed.ts` menu construction (~663-679) and the committed
  `test/fixture/src/data/shared/navigation.json` (Locations dropdown + Towns group + Contact CTA)
- Kit `adapters.ts` `menuToNavigation` and `typed-header-template.astro` (the supported render shape)
- `test/build-seed.test.ts` menu assertions (update where behavior intentionally changes)

## 4. Change list and needed interfaces

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-conversion-ufix-c` (fresh, detached
at lane HEAD; already in it). Owned paths: `scripts/build-seed.ts` (menu construction only — no collection,
redirect, SEO, or output-shape changes), kit `adapters.ts` (menu-intent only, only if the adapter cannot carry
the intent today), menu tests. Landed prerequisites: full lane HEAD.

## 5. Do-not, reasons and exceptions

- Do not change seed shapes, slugs, collections, redirects, CLIs, or any other `build-seed` behavior.
  Exception: none.
- Do not touch the kit layout (owned by fix-A this wave) or any other kit file. Exception: none.
- Do not touch `write-profile.ts`, `fill-local.ts`, `export.ts`, `import.ts`, normalizer, compare, or e2e spec.
- Do not weaken the compare or any menu-adjacent assertion to pass; parity must be genuine. Exception: none.
- If `/tmp` fails (inodes), use a scratch dir under `$HOME` outside any git repo.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief
  from A authorizing that change.
- Restated: menus only, layout belongs to fix-A, genuine parity; mismatches come back to A.

## 6. Ordered steps

1. `bun install` in the worktree; reproduce F3 (generated menu through live adapter loses Towns group + CTA)
   (C1, C2).
2. Seed menu fix (+ adapter intent only if required) with adapter/typed-renderer test first (C1, C2).
3. Real chain to zero compare issues (C3); owned tests + skill dir + kit suite if touched + section 7 (C4).
Advisory size: about 5 files, under 25 turns. Real runs take minutes; record wall time.

## 7. Commands

```sh
export AKROGON_BASE=3ba38d7d8c563f033026a14cf6dba91110c9dcc7
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Plus `bun test` on owned test paths for red/green evidence (per plan IN7).

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted results (wall time), the real-chain zero-issue output, and suites +
section 7. Commit only owned paths with message "emdash-conversion fix-C: menu structure"; return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
