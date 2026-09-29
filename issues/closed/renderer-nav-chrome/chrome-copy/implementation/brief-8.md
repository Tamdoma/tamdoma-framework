# Brief U8: freeze new renderer version

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/chrome-copy-u8

## 1. Goal

Ship the chrome renderer changes as a new frozen version (plan D13;
brief criterion 7).

## 2. Numbered acceptance criteria

1. `RENDERER_VERSION` in `render-sites.ts` is bumped one minor from
   its landed value (no number promised; later leaves rebase).
2. `freeze-renderer.ts` runs green, producing `renderers/<v>/`
   (bundle, modules, assets, closure, runtimes) and the matching
   `test/fixtures/renderer-expectations/<v>.json`.
3. Released versions and their expectation files are byte-untouched.
4. `bun run test:renderer-expectations` records and verifies green
   for the NEW version; old-version failures are accepted as
   pre-existing with stash-comparison evidence pasted (the
   fixture-network sitemap/markdown mismatch from f92040ce9 is live
   at AKROGON_BASE, unowned; full re-record is out of scope).
5. `fixture-ctx.ts buildFixtureSites` cans a minimal valid
   `04-content/chrome.json` per fixture site (labels derived from the
   site's sitemap section roots via the U1 `sectionRoots`) AND
   mechanically reconciles pages with the fresh sitemap (minimal
   valid page per missing route, orphaned markdown pruned),
   always-on: all three consumers render and are red at base.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts`
  (whole file: refusal, assets, expectations recording)
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts`
  (`RENDERER_VERSION` only)
- `.claude/skills/dev-render-satellite/test/record-expectations.ts`
  (what the expectations file captures)

## 4. Change list and needed interfaces

Must land first: U4 (renderer source), U1 (shared lib, for the
canning helper). Owned paths:
`dev-render-satellite/scripts/render-sites.ts` (version const line
only), new `dev-render-satellite/renderers/<v>/` tree, new
`dev-render-satellite/test/fixtures/renderer-expectations/<v>.json`,
plus `dev-render-satellite/test/fixture-ctx.ts` (chrome canning +
page reconciliation) and `dev-render-satellite/modules.json`
(renderer_version bump, precedent 2de8a2125).
Shared resource: none. If freeze halts `RENDERER_VERSION_FROZEN`
(the directory already exists), bump one more minor and report it.

## 5. Do-not, reasons and exceptions

- Do not edit renderer source beyond the version const. Exception:
  none.
- Do not touch released version directories. Exception: none.
- Do not hand-write the expectations file; the freeze script records
  it. Exception: return a mismatch with evidence instead of changing
  scope; only a revised brief from B authorizes change.
- Reasons restated: freeze integrity, released-version immutability,
  unit ownership.

## 6. Ordered steps

1. Can chrome.json in `buildFixtureSites` (criterion 5) FIRST; without
   it the freeze recording halts `CHROME_COPY_MISSING`.
2. Bump the version const (criterion 1).
3. Run freeze, confirm new tree + expectations (criterion 2).
4. `git status` proves released versions untouched (criterion 3).
5. Expectations suite + §7 gate (criterion 4). About 4 paths, under
   12 turns.

## 7. Commands

Setup once from the worktree root: `bun install` (only if
`node_modules/` is absent). Targeted evidence:
`bun run test:renderer-expectations`.
Changed-test gate, run last from the worktree root:

```bash
export AKROGON_BASE=ccf6365578f73af526dbc905b5276e1b6a78663b
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted output. Commit only owned
paths with message `chrome-copy u8: freeze renderer <v>`, return the
commit id with the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
