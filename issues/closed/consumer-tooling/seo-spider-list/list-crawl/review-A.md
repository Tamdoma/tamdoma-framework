# Review A — list-crawl (check.review, initial)

Base: `42c14b81ff` (origin/main). Reviewed head: `18db8cb2f6` on `list-crawl`. Diff: 5 files, +306/-31 (shared.ts, pull.ts, README, 2 test files).

## What was checked

- Whole diff against plan decisions D1–D10, brief What/Why and done-criteria 1–4, design's binding decisions and exclusions.
- Kept evidence: `check criterion-proof-suite: 0` on `18db8cb2f6` (55 pass), `verify leaf 18db8cb2f6: green` receipt, planning red records (`check c1-list-pull: 1`, `c2-skip-crawl-list: 1`, `c2-flag-based-break: 1` deliberate flag-rule break, `c3-list-refusals: 1`, `seo-spider-suite: 1` 4f/51p).
- No rerun needed: head unchanged since its green criterion suite and green verify receipt; no missing evidence or specific concern warranted new runs.
- Traced per-criterion:
  - C1: `uploadToRunFolder`('list') runs before `runRemoteCrawl`'s script sshExec; `buildScreamingFrogCommand` emits `--crawl-list` in place of `--crawl` via one `...(listRemotePath ? [...] : [...])` branch so `--crawl ` cannot coexist; provenance `crawl_list` emitted by `buildCrawlRunScript`, parsed by the own-reader (absent/null→null, non-empty→trimmed, else throws — matches design), carried into manifest by `writeManifest`; `latest.json` untouched when `crawl_list !== null`. Covered by the committed test, green.
  - C2: pointer skip keys `stagedRun.provenance.crawl_list === null` on both branches — provenance-driven, not flag-driven; old-run half still writes (null==null in `stageSkippedRun` field compare, no false refusal). Green.
  - C3: all five refusals in `pull.ts` before `executeCrawlAndFetch` (scratch mkdir/`mkdtemp` live inside it; ordering verified against shared.ts). Green table.
  - C4: full two-file suite green; only additions were the `crawl_list` field-loop entry and the extended parse contract.
- Design exclusions respected: `resolve` unchanged and does not pass `listPath`; `framework:update` untouched; no live VPS call; no new `executeCrawlAndFetch` caller or registry entry.
- Docs: README `--list` entry accurate to landed behavior (upload to `list\`, `crawl_list`, latest.json unmoved, refusal set, `build-redirect-inventory.ts --url-list` distinction). `integrations/docs/README.md` and `docs/*.md` name no pull flags — no doc went stale.
- Workers' returns folded correctly; the U1 staged-provenance `crawl_list: null` stamp is required by the locked `toEqual` field comparison (null vs missing key) and leaves `stageSkippedRun`'s parsed compare unaffected.
- No model-choice criteria; no credentials (`env_names` empty); no paid calls; no `merge_checks` run; no AREA.md in the diff.

## Findings

### N1 (Nit)

- Concern: landed `pull.ts` passes `ctx.args['list']` untrimmed. The worker commit was amended to `f4d716852` adding `.trim()`, but the cherry-pick took the pre-amend SHA `a99102dc5f`, so `18db8cb2f6` ships `listPath` untrimmed.
- Consequence today: `--list ' urls.txt '` is refused "path does not exist" instead of normalized — still a correct refusal for an invalid path, all criterion-3 cases pass, and a bare/padded string is also covered by the whitespace-only refusal; no reachable case accepts a wrong path or skips a named refusal.
- Deferred because: every done-criterion result holds and the padded-path outcome is the safe side of the boundary.
- Promotes to Fix if: a caller supplies legitimately space-wrapped paths (no such caller exists — `pull.ts` is the only `--list` reader and humans quoting paths is the only source).
- Report correction already applied: `implementation/report.md` line for pull.ts updated to record the actual landed state (amend never picked).

## Verdict

`nits` — no Fixes; N1 recorded with its promotion condition.

Evidence commands (kept): `check criterion-proof-suite: 0 implementation/check-criterion-proof-suite-1795515721221-2942707.log`; `akrogon verify` receipt on `18db8cb2f6` (green).
