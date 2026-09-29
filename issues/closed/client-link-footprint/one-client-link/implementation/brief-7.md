# Brief 7: shutdown reader (0.2.0 support)

## 1. Goal

Land plan D12: the shutdown-side plan reader (merged at lane base) accepts
0.2.0 link plans — every route of a footer site, only the planned page of a
home or rank site — while 0.1.0 keeps working. No prerequisite: the reader
files exist in the lane.

## 2. Numbered acceptance criteria

- AC1: the reader accepts `schema_version` `0.1.0` and `0.2.0`
  (`LINK_PLAN_SCHEMA_UNSUPPORTED` for anything else, unchanged otherwise).
- AC2: for a 0.2.0 plan the reader resolves every route of a `footer` site and
  only the planned page of a `home` or `rank` site (homepage route / planned
  top-N route); a requested route with no client link is still rejected.
- AC3: the real shutdown operation removes the link for a footer, a home, and
  a rank fixture plan (extend the existing proof test with 0.2.0 fixtures).
- AC4: all existing 0.1.0 shutdown fixtures and tests pass unchanged.
- AC5: shutdown docs stating accepted plan versions updated (grep to find
  them); no other doc touched.

## 3. Read-first list

- `.claude/skills/admin-satellite-network-decommission/scripts/link-resolution.ts`
- `.claude/skills/dev-cf-pages-deploy/scripts/shutdown-core.ts`
- `.claude/skills/admin-satellite-network-decommission/test/shutdown-proof.ts`
  (pattern to copy for the proof extension)
- `.claude/skills/arch-plan-satellite-network/schemas/link-plan.schema.json`
  (0.2.0 shape; present in the worktree — if missing, return a mismatch,
  do not re-derive it)
- This skill folder's `ponytail.md`
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths:

- `admin-satellite-network-decommission/scripts/link-resolution.ts` (AC1, AC2).
- `dev-cf-pages-deploy/scripts/shutdown-core.ts`: only if the 0.2.0 route
  resolution needs it — read first, prefer link-resolution-only.
- `admin-satellite-network-decommission/test/` proof + fixtures (AC3, AC4):
  add 0.2.0 footer/home/rank plans, keep every 0.1.0 fixture byte-identical.
- Shutdown docs found by the AC5 grep.

0.2.0 read shape: `site_placement`, `rank_topn_slug` (rank), per-page optional
`client_link`; homepage route = the page whose slug is the site's `home`
page; resolve against the same sitemap/dist layout the 0.1.0 path uses.

Chunks that must land first: none (reads the 0.2.0 schema file for shape only;
brief-1 owns that file — if it is absent from the worktree, mismatch).

## 5. Do-not, reasons and exceptions

- Do not change teardown/deploy semantics beyond route resolution:
  out of scope. Exception: a revised brief from B.
- Do not alter any 0.1.0 fixture bytes. Exception: none.
- Do not touch the 0.2.0 schema file or any skill outside the two listed.
  Exception: a revised brief from B.
- Return a mismatch with evidence to the plan author instead of changing scope
  or an interface; the exception is a revised brief from B authorizing that
  change.
- Restated: resolution only, 0.1.0 bytes frozen, owned skills only —
  mismatch, not improvisation, when reality disagrees.

## 6. Ordered steps

1. `link-resolution.ts` (AC1, AC2): tests first (0.2.0 footer/home/rank
   resolution + no-link-route rejection), then code.
2. Proof extension with 3 new fixtures (AC3); confirm AC4.
3. Doc grep + updates (AC5).
4. Section 7 command + targeted shutdown tests.

Advisory size: about 5 files, under 25 turns.

## 7. Commands

Run `bun install` once in the worktree first. Then only:

```bash
AKROGON_BASE=c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f bun run hooks:parity && AKROGON_BASE=c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f bun run contracts:verify
```

plus targeted `bun test ./…` paths for the shutdown tests. Never the full suite.

## 8. Done-when, evidence and report

Done when AC1–AC5 hold with pasted command results. Limitations and unverified
criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
