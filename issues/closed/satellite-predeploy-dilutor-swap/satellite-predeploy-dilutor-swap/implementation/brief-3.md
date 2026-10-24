# Sub-brief 3: pre-deploy dilutor-swap opener (plan W2.U1)

Worktree: /home/ivan/.akrogon/worktrees/framework/satellite-predeploy-dilutor-swap-u3

## 1. Goal

Plan decisions D2, D3, D4: the new CLI `predeploy-dilutor-swap.ts` opens (or appends into) an update cycle on a never-deployed network so a dead dilutor URL can be swapped through the existing `dilutor_refresh` machinery at `--at content-review`. Depends on sub-brief 1's `cycleBaseline`/`appendCycleIdeas`/`addOpenCycleSite`/`baseline:'none'` variant, already landed.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts` passes fully (brief criteria 1-3: one open cycle with `baseline:'none'` entries on every never-deployed site, pending `dilutor_refresh` on citing sites carrying intersected `candidate_urls`, empty `ideas` elsewhere, drip fields untouched; empty candidate set exits non-zero naming site+URL with `ledger.json` byte-identical; a second run for another URL appends into open entries leaving prior idea bytes untouched).
2. `main(args: string[])` is exported and returns an exit code; `require.main === module` wrapper writes errors to stderr and returns 1 (house style — copy `verify-network.ts` or `finalize-network.ts`).

The planned test is committed; you write and edit no test. A red or wrong planned test is a mismatch.

## 3. Read-first list

- `.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts` — the contract: `main` imported from `../scripts/predeploy-dilutor-swap`, run via `runMain`, called as `main([NETWORK_ID, url])`; fixture layout under `<repo>/seo/satellite-network/<net>` (artifact) and `<repo>/.spec/workspaces/seo/satellite-network/<net>` (control).
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — sibling script: imports, `main` export style, `networkArtifactRoot`/`readSatelliteConfig`/`updateNetworkLedger` use.
- `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts` — `loadDilutorEligibility`, `eligibleBySlug` (key `'site_id' + '/' + slug`), `configHash`, `pagesHash`, `assertFitCurrent` (halts `HALT: PLAN_FIT_STALE` when an axis mismatches).
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `parseMarkdownDocument`, `bodyLinks`, `sha256`, `canonicalJson`/`stableJsonForHash` as used by siblings.
- `.claude/workspaces/seo/satellite-network/lib/{deployed-snapshot.ts (currentSnapshot), update-cycle.ts (new exports on branch tip), network-paths.ts}`, `.claude/skills/arch-differentiate-satellite-anatomy/scripts/sitemap-contract.ts` (`loadSitemap`).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

New file `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts` only.

Usage line: `usage: predeploy-dilutor-swap.ts <network_id> <failed_url>` → exit 2 on wrong args.

Algorithm (all computation before the single `updateNetworkLedger` call; any halt inside pre-checks leaves the ledger byte-identical):

1. Load config (`readSatelliteConfig`), config raw JSON (for `configHash`), ledger (`networkLedgerPath`), eligibility file `loadDilutorEligibility(join(artifactRoot, '00-network', 'dilutor-eligibility.json'))`, `citations.json` bytes (`00-network/citations.json`, `sha256(readFileSync(path))`).
2. `assertFitCurrent(file, { configHash: configHash(configRaw), citationsSha256: sha256(citationsBytes), pagesHash: pagesHash(…) })` where the pagesHash input is `[{ site_id, sitemap: { pages } }]` per config-site order, sitemap loaded via `loadSitemap(join(artifactRoot, siteId, '03-ia', 'sitemap.json'))` (the test fixture computes exactly this shape).
3. Never-deployed set: `currentSnapshot(networkId, siteId) === null` AND no `phase_log` entry with `phase === '09-deploy' && status === 'completed' && site_id` — both from the pre-read ledger.
4. Per never-deployed site: citing slugs = sitemap slugs whose `04-content/pages/<slug>.md` body (`parseMarkdownDocument(...).body` then `bodyLinks`) links `failed_url`. For each citing slug, `eligibleBySlug` lookup `site_id + '/' + slug` — missing row halts `PREDEPLOY_FIT_PAGE_MISSING` naming site+slug before any write. Candidates = eligible URLs present on every citing page (order of the first citing page's eligible list), minus `failed_url` and every URL that any citing page's body already links (including the swap target's siblings on the same page). Citing site with empty candidates halts `PREDEPLOY_NO_CANDIDATES` naming `site_id` + `failed_url` in detail.
5. `idea_id` = `site-dilutor-<sha256(failed_url).slice(0,8)>`; on collision within a site append `-2`, `-3`, … . Idea: `{ kind:'dilutor_refresh', idea_id, replace_url: failed_url, candidate_urls }`.
6. Ledger mutate (one `updateNetworkLedger`):
   - If the last cycle has any `open` site (append mode): for each never-deployed site — no entry in that cycle → `addOpenCycleSite` `{ site_id, suggestions_sha256: sha256('predeploy-dilutor-swap:' + failed_url), baseline: 'none', ideas: [], state: 'open' }`; entry open → `appendCycleIdeas` when it cites and no pending `dilutor_refresh` with the same `replace_url` exists; entry not `open` → site joins `not_covered`.
   - Else (create mode): `openUpdateCycle` one cycle `cycle_id: 'predeploy-dilutor-swap-' + <compact ISO of now, e.g. 20261023T074135Z>`, `opened_at: nowIso`, `gate_intent: null`, `sites`: one entry per never-deployed site in config order — `baseline: 'none'`, `suggestions_sha256` as above, `ideas` = the citing-site idea or `[]`, `state: 'open'`.
   - Deployed citing sites and never-deployed sites with a non-open entry → `not_covered` in the receipt, never written, never halting.
7. Stdout: one JSON receipt `{ network_id, cycle_id, mode, ideas: { site_id, idea_id }[], not_covered: string[] }` — the test only checks exit code; keep it simple and complete. stderr carries `HALT:` lines on failure, exit 1.
8. No drip fields, no `drip_history`, no suggestion files — `suggestions_sha256` is the stamped marker above.

Owned path: the new script only.

## 5. Do-not, reasons and exceptions

- Do not probe liveness (design: no probe in the opener).
- Do not touch `run-drip-cadence.ts`, drip state, or `network-plan.ts` — cadence owns deployed networks (plan D4/D11).
- Do not invent a new idea kind or ledger field — `dilutor_refresh` + `baseline:'none'` is the whole mechanism.
- Do not add fallback reads for missing sitemaps/pages: a citing page that fails to parse is a real failure — let `loadSitemap`/`parseMarkdownDocument` throw their own halt (trust-boundary parse, not silent skip). A site with zero citing pages simply gets an empty `ideas`.
- A never-deployed site's entry being appended must not clobber an existing `baseline:'none'` or flat-baseline entry — `addOpenCycleSite` is only for sites with no entry.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A. These exclusions stand because the opener is the locked design's only new write path and every other unit consumes its ledger shape.

## 6. Ordered steps

1. `bun install`; read the test file end to end and the sibling script for `main`/imports style.
2. Implement the script in the order of section 4 (criteria 1-2).
3. Run the test file; repair until green.

Advisory size: 1 file, under 30 turns.

## 7. Commands

- `bun test ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts`

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Done when the test file passes on your committed head. Commit the new script alone; report the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
