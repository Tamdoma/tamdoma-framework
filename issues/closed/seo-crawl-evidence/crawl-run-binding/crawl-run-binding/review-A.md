# review-A — crawl-run-binding (initial, blind)

Base: `5870a83d1` — Reviewed head: `9069f77bb`. Verdict: **nits**.

## Verification evidence

- `bun test` on the three touched test files: 45 pass / 0 fail (own run on head).
- `checks` all exit 0 on head: `test_changed` (`check-test_changed-1791922832476-4094531.log`),
  `cheap` (`check-cheap-1791923344922-2275458.log`), `selftest`
  (`check-selftest-1791924010787-3746558.log`, 3732/0). The earlier selftest exit-1 log was my own
  `.temp/repro-check` worktree mutating `.temp` mid-suite; stable rerun is clean — documented in
  `implementation/report.md`.
- Live run replayed in `implementation/live-run.md`: real pull `2026-10-13T20-03-59Z-84eac4d0`,
  remote layout and `config_sha256` verified over ssh, provenance-mismatch refusal and sibling-file
  preservation exercised, remote run + instance folder + lock deleted and confirmed gone.
- `Test-Change` trailers: `0305eb268` cites brief criteria for the planned rewrite;
  `c3b81d1e2` cites the real first live pull for the added assertion. Both parse.
- No AREA.md in the diff. Doc claims verified against the live tree: README option line,
  `<run-id>` layout block, ingest `### Run Artifacts` (empty table, metadata rule), triage
  evidence line.

## Plan/design conformance

All 15 decisions land. D2 script emits exactly the designed sequence; the one live-found defect
(the `\p` escape collapse) is fixed at head with a reproduction test red on its own commit.
D7 staging/compare/preserve flow matches verbatim. D9 (resolve always crawls), D10 (doc
wording), D11 (README/test-guide), D15 (exclusions — no export-tier/severity/whole-skill-crawl
edits, no remote-crawl cleanup) hold. The ingest rule landed as a new Discovery step 5 instead of
inside step 4 — same content and ordering semantics, no behavioral consequence.

## Findings

### Nits

**N1 — unvalidated `--skip-crawl` run id reaches `path.join`/`Test-Path`.**
Concern: `pull --skip-crawl` accepts any non-empty string and embeds it in the remote
`Test-Path -LiteralPath` argument (single-quoted, so no PowerShell injection) and in
`path.join(localCrawlsRoot, '.staging-' + runId)` / `path.join(localCrawlsRoot, runId)`.
`../` segments walk above `crawls/`; on a provenance-mismatch path `fsp.rm(staging)` could then
target a directory outside the run folder. Reachable only by the operator mistyping or
deliberately passing a crafted id — a local single-user tool, and every path it writes is a
fail-fast error state, so no concrete harm today. Promotion evidence: any caller other than the
interactive operator, or a flow that lets another leaf's files sit at the escape target.
Deferred as Nit: no done-criterion names the guard and the reachable consequence requires
crafted operator input; the D1 regex `^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}Z-[0-9a-f]{8}$` is a
one-line fix if ever promoted.

**N2 — parse failures of provenance files do not name the file.**
Concern: `parseRunProvenance` throws `Could not parse provenance: missing or invalid <key>`
without the path, so a malformed local `provenance.json` during `--skip-crawl` (a hand-edit —
real user action) reports a bare field name instead of which file is bad. The pull still fails
closed and changes nothing, satisfying C4's outcome; the criterion's named scenario (two valid
differing records) does name both paths correctly. Promotion evidence: a second provenance
consumer lands (schema-capture) and the ambiguity costs real debug time, or a criterion is
tightened to cover malformed records.
Deferred as Nit: one-line context wrap, no wrong behavior today.

## Cross-checks against report

- `report.md` claims the planned tests ran through plan-named commands — confirmed; the
  `$runRoot\provenance.json` assertion added after planning has its own commit and current green
  run on head.
- No planned test was skipped, filtered or disabled; `test_changed` ran after the last change to
  every test file it covers.
- Repro-before-fix order honored (`c3b81d1e2` test commit, `9069f77bb` fix); red-on-own-head
  verified in a scratch worktree.
- No worker worktrees remain; no `[defer]` markers; temp helpers deleted; `.temp` holds only
  fixture dirs; `seo/` artifacts removed (untracked runtime output, cleaned for phase move).
