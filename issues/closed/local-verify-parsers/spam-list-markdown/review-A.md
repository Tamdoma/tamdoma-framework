# Review A: spam-list-markdown

- Base: `9bc689ee5452d656d6532942cd01aa215794d6f3`
- Reviewed head: `ce6ec019e818119d6eff423b58e916615325c25a`
- Verdict: **ready**

## Diff judged

Two commits, 2 files: `85f97c5b5` test cases in `disavow-build.test.ts`; `ce6ec019e` `build-disavow.ts` (markdown-it detection-list read, `KIT_RESOLUTION_MISS` on missing/empty list, `--spam-signals-path`).

## Against plan and design

- D1 (section-scoped markdown-it read): implemented exactly — first `fence` with `info.trim() === "text"` after the `h2` "Detection list" `heading_open`, bounded by the next `h1`/`h2`. Comma phrase/token derivation unchanged.
- Refusal: `phrases.length === 0` (covers missing section, missing fence, empty fence, whitespace-only fence) throws `RebuildRefusal("KIT_RESOLUTION_MISS", file)`; propagated to `HALT: kit_resolution_miss` exit 2 as before.
- D2 (`--spam-signals-path`): parameter on the loader, mirroring `--rules-path`; matches the design's open-question resolution (no existing arg or env covered the kit dir).
- D3 (CRLF copy proof): the committed test copies `.claude/` + `package.json`, symlinks `node_modules`, converts `kit/spam-signals/*.md` to CRLF, spawns the four named checks with `SPAM_CRLF_COPY=1`; the copy-builder is `test.skipIf` on that sentinel — recursion impossible by construction.
- Design exclusions held: no worktree renormalization, no new dependency, no other reader touched.
- `Test-Change` trailer present on the test commit, correct shape.

## Criteria check

1. Four checks pass on CRLF copy: proven inside the copy run (`test:backlink-toxicity-spam-kits`, `test:backlink-disavow-build`, `test:backlink-disavow-tail-build`, `test:backlink-audit-spine`), plus direct LF=CRLF byte equality over the six written outputs. Non-vacuous: `spam-signal:` reason + rendered `domain:spam-vendor.test` asserted.
2. Missing/empty list refuses naming the file: four mutant kit files, exit 2 + `kit_resolution_miss` + basename.
3. Stray `text` fence in another section never adopted: `before`/`after` placements; `domain:stray-host.test` never rendered while the real list phrase still classifies (`spam-signal:spam-signal-test-family`).

## Defect sweep

- `detectionList` bound logic: `.find` over heading/fence candidates, then `type === "fence"` gate — correct for all orderings (bound heading first → miss; fence first → list).
- Heading match is `h2`-only and exact "Detection list" content — same effective scope as the old regex.
- `readFileSync(join(dir, file))` uses the parameter dir — no constant leakage (the temp-edit ENOENT during planning is fixed in the shipped code).
- Copy test cleanup: `rmSync` removes the `node_modules` symlink itself, not its target; `node_modules` untouched.
- No `.env` access, no grants, no AREA.md in the diff; the only doc surface (builder CLI header) updated.
- `akrogon verify` green on `ce6ec019e` (all configured checks, fresh checkout).

## Findings

None. No Fixes, no Nits.
