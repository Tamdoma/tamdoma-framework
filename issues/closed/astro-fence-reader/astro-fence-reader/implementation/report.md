# Implementation report: astro-fence-reader

## Summary

`splitFrontmatter` in `scan-helpers.js` now reads Astro frontmatter by fence lines: the opening fence is the file's first line and the closing fence is the next line that is exactly `---` (trailing blanks allowed, EOF accepted). `verify-href-gate.js` `frontmatterPrerendered` and `composition-checks.js` `extractRenderOrder` consume it, removing the `indexOf('---', 3)` mid-string cut that crashed Babel (#654) and the `split('---')` that read frontmatter text as render order.

Base: `def6a2465a33cdb69451fb8209fbc2a269073b07`. Committed head: `4f9cde78f` (verify ran on `207814ba15`, the last code change; `4f9cde78f` is a trailer-only empty commit). Refreshes: none moved the branch (origin/main unchanged at `def6a2465a`).

## Changed files and reasons

- `.claude/skills/dev-build-astro/scripts/lib/architecture/scan-helpers.js` — `splitFrontmatter` rewritten as the D1 fence-line scan: EOF closing fence and empty block accepted; no-fence and unclosed-fence keep the `{frontmatter:'', body:source}` no-match, no throw. Worker U1, commit `66d17dfe75` (cherry-picked `169561bbc7`).
- `.claude/skills/dev-build-astro/scripts/verify-href-gate.js` — `frontmatterPrerendered` gets `.astro` frontmatter from `splitFrontmatter(source).frontmatter`; `indexOf`/`slice` removed; `splitFrontmatter` required. Worker U2, commit `e303757f6c` (cherry-picked `05354d6d6c`).
- `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-checks.js` — `extractRenderOrder` takes `splitFrontmatter(pageContent).body`; tag regex untouched; `splitFrontmatter` required. Worker U3, commit `365d982555` (cherry-picked `207814ba15`).
- Tests and fixtures (planning commit `07f6b09148`): `test/scan-helpers-frontmatter.test.js` (new), href-gate fixtures `fence-string`/`fence-eof` plus `SELF_TEST_CASES` rows, Check 16 decoy case in `test/composition-page-map.test.ts`, `package.json` `test:sb-scan-helpers` line.
- `4f9cde78f` — trailer-only commit: `verify-href-gate.js` was recorded as a changed test path at the implement move, so the phase gate required a `Test-Change:` line after U2's product commit touched it.

Waves: W1 = U1 (delegated, worker `sa-1`), W2 = [U2, U3] (delegated, workers `sa-2`, `sa-3`, worktrees created at `169561bbc76af1e774b11d66ef1b73469c4d2708` containing U1). All worker worktrees removed; diffs matched the sub-briefs.

## Criterion proofs (all on head `207814ba15`)

- C1 (#654 read + links checked): `node .claude/skills/dev-build-astro/scripts/verify-href-gate.js --self-test fence-string` — exit 0 for the self-test with `HREF_TARGET_MISSING:/:/gone:no-built-file:/gone`, `HREF_TARGET_GROUPED:/gone:https://fixture-href-gate.test/gone:1`, `HREF_TARGET_UNPROVEN:/locations/[slug]:2:/locations/north-town,/locations/south-ville`. Red before: `SyntaxError: Unterminated string constant. (2:15)` (`check-c1-fence-string-*.log`, `c1-fence-string`). Green: `check final-c1-fence-string: 0`.
- C2 (EOF fence read as server-rendered): `--self-test fence-eof` — `[PASS]` with `HREF_TARGET_UNPROVEN:/locations/[slug]:1:/locations/north-town`. `check final-c2-fence-eof: 0`. The unit case under C3 carries the red-first evidence.
- C3 (empty block + no-fence valid for every caller): `bun test --isolate ./.claude/skills/dev-build-astro/test/scan-helpers-frontmatter.test.js` — 6 pass 0 fail (`check final-c34-frontmatter-unit: 0`); every `splitFrontmatter` caller keeps the unchanged `{frontmatter, body}` shape, and the caller suites `test:sb-scan-helpers` (23 pass, `check u1-landed-scan-helpers: 0`), `test:sb-composition-page-map` (11 pass, `check u3-landed-composition: 0`), `test:href-gate` (all cases, `check u2-landed-href-gate: 0`) are green.
- C4 (unclosed fence = today's no-match, no throw): unit case `an unclosed fence returns the whole source as body without throwing` passes in `final-c34-frontmatter-unit`.
- C5 (Check 16 sees only the body's real order): `bun test --isolate -t "decoy component tag" ./.claude/skills/dev-build-astro/test/composition-page-map.test.ts` — the case requiring `[FAIL]`/`Render count mismatch` passes (`check final-c5-decoy: 0`). Red before: Check 16 `[PASS]`ed on the frontmatter decoy (`check-c5-decoy-order-*.log`, `u3-decoy-red`).

Deliberate break: a temporary edit rejecting EOF closes and empty blocks turned the two contract cases red (`check deliberate-break-c3: 1`, 4 pass / 2 fail, only the two new cases), then was reverted; the full suite is green again under `akrogon verify`.

## Checks

`akrogon verify` on `207814ba15`: **green** (receipt `verify leaf 207814ba15237736ee7dd722b9642fe01c231d0d: green`). No `checks` command failed; nothing took the known-red path. No advisory commands.

## Worker returns (folded)

- U1 `sa-1` (`66d17dfe75`): frontmatter unit 6 pass / 0 fail, pre-existing scan-helper files 17 pass / 0 fail; red baseline `check u1-frontmatter-red: 1`.
- U2 `sa-2` (`e303757f6c`): `fence-string` exit 1 with all expected records (pre-edit crash recorded `u2-fence-string-before: 1`), `fence-eof` exit 0, `bun run test:href-gate` exit 0 (`u2-href-gate`).
- U3 `sa-3` (`365d982555`): decoy case green (`u3-decoy-green`), full file 11 pass / 0 fail (`u3-page-map-full`); pre-edit red `u3-decoy-red`.

## Docs

No agent or human doc affected — no doc documents `splitFrontmatter` or fence semantics.

## Grants / env

No grants used; `env_names: []`, no `Missing:` lines. All runs were local and read-only.

## Known limitations

- A `---` on its own line inside a template literal still counts as a fence (design exclusion, unchanged semantics for that excluded case).
- `verify-href-gate.js` is shared with sibling leaf `built-link-orphans`; the design names that a merge-order matter only.

## Unverified criteria

None — all five done-criteria proven green on the committed head.
