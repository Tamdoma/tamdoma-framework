# Review B: browser-policy-scan

Base: 0d213d6311610e380aa54142e96f39080f03858a
Reviewed head: 729817262 (plus lesson commit on leaf branch)

## Scope checked

Diff vs base: `default-browser-policy.ts` (RootListings + pure-filter gathers), `browser-policy.ts` (BROWSER_TOKEN_PATTERN merge), `default-browser-policy.test.ts` (walk-count + snapshot tests), `scan-snapshot.json` (new fixture), `checksums.json` (regenerated). No AREA.md files in diff. `browser-default.md` describes scanned surfaces, not walk internals — no doc update owed.

## Criteria verification

1. One walk per root: `RootListings` built once in `scanDefaultBrowserPolicy` with seven `listRepoRelativeFiles` calls; all `gather*` functions are pure filters over the listings. Walk-count test spies `fs.readdirSync` and asserts exactly once per root on the live repo, `<= 1` on `scanner-positive`. Verified green in suite output (1352 pass, 0 fail).
2. Behavior preservation: dedupe `new Set` and `.sort()` untouched; snapshot fixture captured pre-change pins ordered scanned files, violations, and filesScanned for both fixture trees. Snapshot test green. Allowlist and forceScanPaths tests unchanged and green.
3. Regex merge: `BROWSER_TOKEN_PATTERN` is the single token literal; both call sites use it. `browser-policy.test.ts` + `browser-path-policy.test.ts`: 12 pass, 0 fail. The `automation`-suffixed description regex at line ~245 is a different pattern, correctly untouched.
4. Blocking checks: `bun run hooks:parity` 13/0; `bun run contracts:verify` exit 0 (pre-existing warnings only).
5. Checksums: regenerated last by the worker; I verified sha256 of the three touched .ts files match `checksums.json` entries before commit. The .json snapshot fixture is not a checksummed file (generator covers .ts only) — correct.

## Findings

None. No Fix, no Nit.

Notes considered and dismissed: the snapshot test's `readFileSync` spy records only reads during the scan (installed after fixture copy and snapshot load) — clean. The brief's grep pattern in step 4 also matches the unrelated `automation` regex; the worker reported this accurately rather than forcing a literal count of 1 — correct judgment, criterion satisfied by the single token literal.

## Lesson recorded

`spyOn(fs, ...)` cross-module interception in Bun — active line in `learnings/LESSONS.md` plus `learnings/history/2026-09-14-bun-spyon-fs-cross-module.md`, committed on the leaf branch.

## Verdict

ready
