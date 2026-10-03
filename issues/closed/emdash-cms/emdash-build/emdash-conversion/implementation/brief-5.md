# Brief U5: dist-dir gates and run-gates (emdash-conversion)

## 1. Goal

Add `--dist-dir` to the dev-build-astro dist gates (brief C6 first half), `--base-url` to script-execution, `--runtime emdash` to sitemap-shape, and implement `run-gates.ts` + `gate-script-execution.ts` for the new skill. Plan decisions: D3.

## 2. Numbered acceptance criteria

1. `dev-build-astro/scripts/lib/dist-dir.js` exports `resolveDistDir(argv, projectPath)` returning the `--dist-dir <dir>` value or `dist`. The 11 gates (`verify-404`, `verify-markdown-leak`, `verify-h1-meta-content`, `verify-page-map`, `verify-archetype-intent`, `verify-nav-closure`, `verify-schema-conformance`, `verify-consent-lifecycle`, `verify-analytics-id`, `verify-astro-data-granularity`, `verify-sitemap`) use it in place of `path.join(projectPath, 'dist')`.
2. Every existing gate fixture test still passes unchanged (run each gate's suite/self-test: `test:sitemap-shape`, `test:nav-closure`, `test:analytics-id-gate`, `test:consent-jurisdiction`, `test:schema-conformance`, plus the page-map/architecture self-tests covering the touched gates).
3. `verify-script-execution.js --base-url <url>` skips `serveDist` and runs against the given origin; without the flag it behaves exactly as today. Proven by a test serving a scratch dir on localhost.
4. `verify-sitemap.js --runtime emdash` skips finalizer parity and split rules, requires one flat `urlset`, requires per-collection counts to equal published indexable entries in `page-entry-map.json` plus `static-routes.json`, and requires every `sitemap-<collection>.xml` in the crawl manifest to be 404. Fails `SITEMAP_COLLECTION_COUNT_MISMATCH` with one entry removed and `SITEMAP_COLLECTION_ROUTE_SERVED` on the empty collection's route returning 200. Without `--runtime emdash` it behaves exactly as today.
5. `scripts/run-gates.ts --project <path> [--base-url <url>] [--resolve <host:443:ip>]` runs every gate in the skill `verification-gates.json` with runner semantics `${key}` substitution from inputs and `spawnSync(process.execPath)`, exiting 0 on the test crawl dir and non-zero when any gate fails. Gate script paths resolve relative to the skill dir (U1 convention).
6. `scripts/gate-script-execution.ts` starts the project through kit `startLocalEmDash`, runs `verify-script-execution.js --base-url <local>`, then stops the server. Proven against the kit e2e site at HEAD (not the U3 fixture).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Landed U1 `verification-gates.json` + report (gate-path convention)
- `dev-build-astro/scripts/verify-sitemap.js`, `verify-script-execution.js` (edit targets; note `serveDist` and self-test blocks)
- One `--self-test` gate test to copy (e.g. `verify-sitemap.js --self-test`)
- `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts` (`startLocalEmDash({projectPath, port, localId})`)

## 4. Change list and needed interfaces

Owned paths: `dev-build-astro/scripts/lib/dist-dir.js`, the 11 gate files, `verify-script-execution.js`, `dev-build-emdash/scripts/run-gates.ts`, `gate-script-execution.ts`, `dev-build-emdash/test/gates/`.
Landed prerequisites: U1 (verification-gates.json to run). Consumed output: U1 gate-path convention.
Binding facts: default dist dir is `dist`; `--resolve` pins `<host:443:ip>` for remote crawls; `startLocalEmDash` writes gitignored `.emdash/wrangler.local.jsonc` and returns `{origin, stop}`.

## 5. Do-not, reasons and exceptions

- Do not alter gate behavior without the new flags; static builds must be byte-identical in outcome. Exception: none.
- Do not list `architecture-compliance`, `composition-coverage`, `mockup-prefix` anywhere; they keep their static pass. Exception: none.
- Do not touch the U3 fixture or other skills' tests. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: flags only add behavior, no extra gates, no fixture edits; mismatches come back to A.

## 6. Ordered steps

1. `bun install` in the worktree; read the gates, self-tests, U1 report (all criteria).
2. `dist-dir.js` + unit test; convert the 11 gates one by one, running each gate's existing suite after each (C1, C2).
3. `--base-url` with localhost scratch-dir test (C3). `--runtime emdash` with hand-made crawl fixtures incl. both failure codes (C4).
4. `run-gates.ts` + `gate-script-execution.ts` with tests per C5-C6 (C5, C6).
5. Run `bun test` on owned paths, all touched gate suites, plus the section 7 command.
Advisory size: about 18 files, under 40 turns.

## 7. Commands

```sh
export AKROGON_BASE=3ba38d7d8c563f033026a14cf6dba91110c9dcc7
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted results for owned tests, every touched gate suite, and the section 7 command. Commit only owned paths; return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
