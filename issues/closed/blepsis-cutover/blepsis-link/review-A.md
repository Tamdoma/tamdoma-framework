# Review A — blepsis-link (check.review, slot A)

Base: `89714d0ae` — reviewed head: `e6ccdc685` (11 commits, 148 files, +638/−10220).

## Verification evidence gathered

- `bun run hooks:selftest` 2051 pass / 0 fail; `hooks:parity` 17/17; `contracts:verify` ok; `hooks:typecheck` clean.
- `test:changed` full leaf sweep: all reds explained and fixed during implement (daemon socket length, schema bump, ownership map); reruns of `test:audit-satellite-network`, `test:variant-review`, `site-nav-e2e` green.
- Live grant-scoped proofs already in `implementation/report.md` (real `blepsis` ops, scratch runtime, fixture servers): `LIVE_VERIFY_OK` / `LIVE_VERIFY_FAILED` paths, both replay specs, ENOENT install message on all callers.
- `git grep` sweep clean outside permitted literals (policy rejection names, scanner-negative fixtures, `browser-core-<id>.sock`, `11p-pr-browser-core-recording` external refs, checksums fixture entry).
- Policy fixture sweep: 15 `blepsis` cases land in the right classes (4 allowed incl. `BLEPSIS_QUIET=1` prefix; `./blepsis`, `~/bin/blepsis`, `./blepsis.mjs`, `node blepsis.mjs`, `bun /opt/.../blepsis.mjs` blocked; `blepsis && playwright` blocked; `$B`, `echo blepsis` unrelated).
- AREA.md files: none touched by this diff; spot-checked, no dead pointers introduced.

## Fixes

### F-A1 — connector claims "no repo checkout is required at runtime"; install only symlinks

- Where: `.claude/skills/_shared/subroutines/connectors/browser-automation.md:22` — "**Discovery:** `blepsis` resolves on PATH after `blepsis install`; no repo checkout is required at runtime."
- Realistic source: operator installs per line 27 (`git clone … && ./blepsis install`), reads line 22, deletes the clone believing it is not needed. `blepsis install` (`scripts/install.mjs` header: "link the command and the four agent skill roots to this checkout") creates symlinks *to the checkout* — deleting it silently breaks every `blepsis` call and the linked `~/.claude/skills/blepsis` skill.
- Consequence today: every browser surface dead; ops fail with ENOENT and the install message again; linked skill files 404.
- Gap: wrong doc claim vs the real install contract (criterion "docs instruct the real contract").

### F-A2 — docs renamed `BrowserCoreError` → `BlepsisError`; the engine still emits `BrowserCoreError`

- Where: `.claude/skills/_shared/subroutines/invoke/browser-pack.md` (5 occurrences: lines 38, 43, 45, 61, 113, 119) and `.claude/docs/browser-packs.md:64`.
- Realistic source: blepsis's own envelope: `{"name":"BrowserCoreError","code":…}` (cdp-core.mjs:171; verified live: `blepsis eval nosuchtab '1'` prints `"name":"BrowserCoreError"`). Any instruction or parser written to the renamed `BlepsisError` keys on a name that never appears.
- Consequence today: pack-invoke docs instruct a non-existent error shape; downstream repair/parse guidance mismatches real output.
- Gap: C1-style mechanical rename applied past its boundary — the engine error name was not renamed upstream and cannot be renamed by this leaf.

### F-A3 — page-measure runtime-dir guard off by 6; mid-length TMPDIRs still overflow the socket bound

- Where: `.claude/skills/_shared/libraries/page-measure.mjs` `makeRuntimeDir()`: `join(base,'page-measure-').length + 43 + 8 <= 107`.
- Realistic source: real CI/host TMPDIRs 37–42 chars long (e.g. `/var/folders/…` segments, container temp roots). Socket path = dir + `/browser-core-` (14) + 32-char target id + `.sock` (5) = dir+51; with mkdtemp's 6-char suffix the guard's `+8` undercounts by 6? Recompute: needed total = `len(join(base,'page-measure-')) + 6 + 51 <= 107`. Guard uses `+8` (suffix+2) instead of `+6`? No — correct constant is 51 (socket filename incl. slash) + 6 (mkdtemp suffix) = 57, not 51.
- Consequence today: bases of length 37–42 fall through `<=107` and produce socket paths 108–113 → `daemon_start_failed` — the exact failure the fix exists to prevent.
- Gap: bound arithmetic for the cutover's own defect repair.

### F-A4 — path-qualified runners bypass the node/bun script-run block (base parity regression)

- Where: `browser-policy.ts` `classifySegment` — `NODE_BUN_TOKEN_PATTERN = /^(?:node|bun)(?:\.exe)?$/i` matches only the bare token. Base `extractCommandWord` basename-matched, so `/usr/bin/node .claude/browser-core/…` was blocked at base.
- Realistic source: an agent (or generated doc) runs `/usr/bin/node ~/Work/infra/blepsis/scripts/blepsis.mjs navigate …` or `/opt/homebrew/bin/node …/blepsis.mjs` — a real runnable invocation reaching the engine scripts while bypassing the connector contract the whole leaf enforces ("basename spellings and runner spellings blocked").
- Consequence today: the blocked-class the policy asserts (no direct script runs) is open via the most common spelling on CI where `which node` is a full path.
- Gap: D3 policy parity — every spelling that was blocked at base stays blocked.

## Nits

- N-A1: `blepsis stop` with no daemon exits 1 (ENOENT); connector doc says `stop` "Stops one or all per-tab daemons" — no empty-arg caveat. Self-evident at failure; doc note optional.
- N-A2: `sudo blepsis` / `time blepsis` classify `unrelated` (allowed). Both pass-through wrappers resolve to the real op; blocking them gains nothing since the raw token is the enforcement boundary, not wrappers.
- N-A3: `liveVerify` sets `process.env.TAMDOMA_TEARDOWN_BROWSER_EXPECT_PRESENT` unconditionally — test-only env leak into production env; read by no real code path.
- N-A4: Connector table does not annotate known-broken ops (`set_user_agent`, `emulate_device`, `back` on Linux). Instruction-only ops; failures are loud (`cdp_protocol_error`), not silent.
- N-A5: `test:satellite-network-decommission` fixture log lines `FAIL case.first-fails …` look alarming in `test:changed` output but are self-test fixture names inside a passing suite.

## Judgments recorded

- `BROWSER_UNAVAILABLE` + install-message stderr shape verified live (exit 3) — contract preserved, message added.
- `liveVerify` restructured to page-measure seam (`TAMDOMA_TEARDOWN_PAGE_MEASURE_MODULE`); per-route `open_tab`/`stop <target>` isolation is equivalent-or-better vs shared named session.
- `test-changed-ownership.json` additions mirror each script's own command line; no new coverage claims.
- `.gitignore` 5 deleted lines were all `browser-core`-related; nothing else dropped.
- Deleted `browser-core` test files need no re-homing: they tested the removed engine, not framework contracts.

## Verdict

`fix` — four concrete defects (two doc-contract renames, one bound bug, one policy parity regression). All are small and in leaf-owned files.
