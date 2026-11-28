# Worker 1 report — U1 core scripts (leaf h1-from-seo-plan)

## Commit

`a4c95fb585` — "feat(h1-from-seo-plan): derive every page H1 from the SEO plan meta mapping"
(on top of creation commit 1935eb39ea, detached HEAD in the U1 worktree; worktree clean after commit)

## Changed files and reasons

1. `.claude/skills/dev-build-astro/scripts/build-entry.ts` — flag renamed
   `--meta-lookup` → `--meta-mapping` (interface, parse, forwarding to the
   derivation runner), header comment updated.
2. `.claude/skills/dev-build-astro/scripts/derive-page-data.ts` — flag renamed;
   `<project>/src/data/shared/meta-lookup.json` default resolution deleted;
   status-units halt renamed to "require the meta mapping; pass --meta-mapping";
   D7 write-content halt added (`HALT: META_MAPPING_REQUIRED: <abs path> is a
   write-content manifest; pass --meta-mapping`, manifest top-level `skill`
   read with js-yaml before membership runs); `--meta-mapping` forwarded to
   every extraction invocation; header comment updated.
3. `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` — flag
   renamed; `--kind status requires --meta-mapping` halt renamed, not relaxed;
   plan parsed once per process via `parseMetaMapping` (CJS default-import
   interop, same pattern as status-kind.js); per page the row resolves by
   normalized route, `planH1` is null when a plan is bound but the row or its
   h1 is missing and undefined when no plan is bound; composition pages fire
   `PAGE_DATA_MISFIT H1_MISSING … route <route>` before section work, anchored
   on the first composition-declared writer source's marker; the orphan sweep
   skips level-1 heading units when the plan h1 is set (D4); the
   missing-route-frontmatter halt moved ahead of derivation (same net
   behavior: halt before any write); meta post-processing reads the plan row,
   `WARN: META_PLAN_OVERRIDE:<route>` emission preserved verbatim, empty
   string cells treated as absent (the analog of an absent JSON key).
4. `.claude/skills/dev-build-astro/scripts/lib/page-data/derive.ts` —
   `DeriveContext.planH1` added; Phase 1: a hero-role heading-kind prop with
   refs takes `ctx.planH1` verbatim and claims no writer units (D2); non-hero
   heading props unchanged.
5. `.claude/skills/dev-build-astro/scripts/lib/page-data/status.ts` —
   `deriveStatusPage` consumes the parsed `Map`; the plan row with non-empty
   h1 is required unconditionally (`STATUS_META_MISSING` naming the route both
   for a missing row and an empty h1 cell); `hero.title` is the plan h1; the
   first-section heading unit is no longer required (writer-heading fallback
   deleted as unreachable per the plan implementation note); link-count
   misfits anchor on the section's marker line when no heading unit exists;
   `deriveSecondaryPage` consumes `Map | null`, reports `H1_MISSING` naming
   the route when the plan is bound and the row/h1 is missing, replaces a
   leading writer `# ` line with `# <plan h1>` or inserts it plus one blank
   line at content start (never duplicates); no-plan behavior verbatim;
   `meta` carries title/description only, never an h1 key; now-dead
   `isRecord` helper removed.
6. `.claude/skills/_shared/libraries/meta-slice/meta-slice.md` — one line
   documenting the table-vs-detail precedence (D12): the Quick Reference
   table's non-empty title/description/h1 win, detail blocks fill empty table
   cells only.

## Tests run (all through akrogon run-check)

- `check h1-setup-u1: 0 …/check-h1-setup-u1-1795618866974-1970905.log` —
  `bun install --frozen-lockfile --backend=copyfile` (node_modules was absent).
- `check h1-c1: 0 …/check-h1-c1-1795619264034-2680920.log` — criterion 1 pass
  (13 expects).
- `check h1-c2: 0 …/check-h1-c2-1795619274970-2686618.log` — criterion 2 pass
  (6 expects).
- `check h1-c3: 0 …/check-h1-c3-1795619280469-2688393.log` — criterion 3 pass
  (8 expects; all four routes named in failure output).
- `check h1-c4a: 0 …/check-h1-c4a-1795619281742-2689251.log` — criterion 4a
  pass.
- `check h1-c4b: 0 …/check-h1-c4b-1795619282145-2689683.log` — criterion 4b
  pass.
- `check h1-full-harness: 0 …/check-h1-full-harness-1795619310249-2690400.log` —
  whole harness file: 22 pass, 0 fail, 102 expects (all pre-existing suites
  stay green).
- `check h1-halts: 1 …/check-h1-halts-1795619395279-2706289.log` — smoke:
  `--kind status` without `--meta-mapping` halts
  `HALT: INVALID_INPUT: --kind status requires --meta-mapping` (exit 1 as
  expected).
- Direct scratch extraction (not a run-check; /tmp/h1-smoke, deleted after):
  verified `WARN: META_PLAN_OVERRIDE:/services/plumbing` emission, meta
  carrying exactly {title, description} with no h1 key, hero.heading equal
  to the plan h1 verbatim, writer `#` text absent from derived data.

Other verification:

- `grep -i 'meta[- ]lookup\|metaLookup'` over the five owned scripts: zero
  matches (header comments included).
- `bun run hooks:typecheck`: exit 2, one error, in the committed test file
  `page-data-build-entry.test.ts(813,28)` TS1354 — pre-existing on the
  creation commit, a file this unit may not edit; zero errors in owned files.

## Known limitations (carried from the plan, not introduced)

- A writer `##` heading inside a hero section orphans under a plan (D2,
  deliberate writer-defect surfacing).
- Custom pages without a hero-role section carry no plan-H1 consumer (D14).
- Status pages cannot derive without a plan at all — the no-plan exclusion
  covers family/custom/secondary only (D5).
- WARN lines from successful extractions are captured by the derivation
  runner and only surface on failure (pre-existing runner behavior,
  unchanged).
- `MetaMappingError` (plan missing its H1 column) propagates as an uncaught
  throw with the parser's own code and the rerun-seo-planning hint — the
  parser's designed failure mode, not wrapped (D12: no new checks).
- Buffalo snapshot/pages and extract-fixture suites still reference the old
  interface; converting them is unit U3's scope and they will be red until
  U3 lands (planned wave ordering).

## Unverified criteria

None. All ten brief criteria verified: 1–7 by the green test suite and smoke
checks, 8 by the direct extraction (WARN + meta shape), 9 by the full
harness run, 10 by the meta-slice.md line.
