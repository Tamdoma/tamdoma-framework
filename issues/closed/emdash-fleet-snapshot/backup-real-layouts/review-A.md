# check.review — slot A — backup-real-layouts

Base `ef896529d` (post-rebase origin/main), reviewed head `1e975d8d5`. Diff: 7 commits, 33 files, +1291/−47.

## Evidence

- `akrogon verify` on `1e975d8d5`: `verify cheap: 0` (`implementation/check-cheap-1792258519728-2493577.log`), receipt `verify leaf 1e975d8d5c1eeedd77881535a2a899cdc4859f61: green`.
- `bun test ./.claude/skills/admin-emdash-fleet/test/` on head: 281 pass / 0 fail, run after the final test-side edits — the planned reds (c1/c2/c5 backup, c3/c4/c6/c9 drill, c9 export-tool) now pass.
- `check live-probe-4: 0` → `implementation/check-live-probe-4-1792258468068-2485202.log`; `implementation/report.md`: by-name dump on a real search-enabled D1 (236 lines, zero `_emdash_fts_` statements, literal content row present), restore + re-export `a=235 b=235`, old whole export `a=235 b=235`, EmDash runtime rebuilt search and synced the SQL edit, all three `probe-20261017-fleet-*` databases deleted with read-back absent.
- Docs trace: `backup.md` steps 2/8 and halts list match `backup-site.ts`/`d1-export.ts`/`halt.ts`; `restore-drill.md` steps 3/5/8/10 match `run-restore-drill.ts`; SKILL.md unchanged and accurate; `test/fixtures/README.md` describes `export-by-name.sql` correctly. No `AREA.md` in the diff; `docs/reference-index.md` untouched and unaffected.
- Test-Change trailers (B's duty to judge, noted): commits `fefc3aa6d` (3 trailers, red-first basis), `fecbc2430` (3 trailers, worker mismatch reports), `8eb0dda8e` (1 trailer, live-run logs), `1e975d8d5` (trailer-only README citation). `package.json` typecheck now lists `d1-export.ts`.

## Judgments

- `exportD1ByName` matches the recorded argv byte-for-byte (worker replayed through fakeRunner against `fts-discover-schema`/`fts-export-by-name`); exclusions, drift compare and append rules match plan D1–D4.
- `SUBFOLDER_LOCKFILE_MISSING` fires only for the subfolder `bun.lock`, only from the `DEPLOYED_COMMIT_MISSING_LOCALLY` path; root lockfile is never substituted. `package.json` keeps the original halt.
- Drill `appDir` honors `repoSubdirectory` for install/config/build/deploy; `repoSubdirectory` is optional — accepted deviation, required breaks the locked test literals and the default is the worktree root.
- Search step is local-bytes-only for the dump read, anonymous for the endpoint, edits via `d1 execute --remote --file` on the drill D1, and "search not checked" is recorded never counted.
- Grant use: remote mutation happened on 2 of the 4 probe invocations; objects `probe-20261017-fleet-{src,restore,restore-old}`; cleanup read-back clean. The two earlier failures consumed no remote resources (first died at the local export, second at argument-parse).

## Findings

- **N1** `run-restore-drill.ts:searchItems` — a 200 body that isn't valid JSON throws a bare `SyntaxError`, not `DRILL_SEARCH_FAILED`. Realistic source unclear (every EmDash search route answers its schema); consequence today is a noisier halt reason only. Promotion evidence: an EmDash version whose `/_emdash/api/search` emits non-JSON on 200.
- **N2** `live-probe.ts` — dead `d1List` const. Probe already ran green; cosmetic.
- **N3** `restore-drill.md` step 5 — "one `d1 export --table <name>` per table" can read as one call per table; code issues one call with repeated `--table` flags. Doc-only ambiguity; no behavioral claim is wrong.
- **N4** `d1-export.ts:assertUnchanged` — the halt message reports object counts, not the differing object names. Diagnostics-only; a schema-churned live site would still halt correctly.

No Fix findings.

## Verdict

nits
