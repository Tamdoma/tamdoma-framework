# Implementation report: archetype-copy-rules

Mode: delegated (implement: subagents), one wave of 3 workers (U1, U2, U3) in detached worktrees `<store>/archetype-copy-rules-u{1,2,3}` at lane HEAD `a0bb16565f`; each committed in its worktree, A cherry-picked serially, worktrees removed.

Base: `8c89b42d01` (== `origin/main` at refresh; rebase was a no-op). Committed head: `35718d4504`.

## Changed files and reasons

| Commit (lane) | File(s) | Why |
|---|---|---|
| `22d1ff1ffd` | `.claude/skills/write-satellite-content/scripts/verify-network.ts` | D1–D3: `CollectedPage.section_root_titles` (normalized set, split from page title), `collectPageCopy` signature split, `headingRepeatFindings` beside `repeatFindings`, `ITEM_KIND['cross_site_heading_repeat']='paragraphs'`, call after `repeatFindings` in `main`. Serialized `copy-evidence.json` unchanged, so `evidence_sha256` covers the same shape (D3). |
| `d27ba4c4f9` | `subroutines/targeted/repair-paragraphs.md`, `subroutines/phases/verify.md` | D6–D7: one resolving bullet for `cross_site_heading_repeat` (rewrite in own voice; ranked-list heading keeps "ranked list" ending); verify.md step-2 floor sentence names both codes. Rule text and exempt bullets untouched. |
| `35718d4504` | `page-kind-provider_review.md`, `page-kind-comparison.md`, `page-kind-topn_list.md` | D8: page-level `Source:` line removed in both shapes; inline profile-link + plain-host-in-sentence forms kept; top-N rank-item rule carries K2 (inline citations/dilutor links in intro/blurb prose) and K8 (no provider numbers, dates or named credentials in rank-item lines). |
| `a0bb16565f` (planning) | `test/verify-network.test.ts`, `test/cross-site-copy-rule.test.ts`, `test/assemble-page.test.ts` | Criterion tests committed before product code (Test-Change trailers on that commit). |

## Worker returns

- U1 (brief-1): commit `8f7796c5ee` → picked as `22d1ff1ffd`. `check u1-heading-floor: 0` (3/3 heading-floor tests). hooks:typecheck clean.
- U2 (brief-2): commit `01fe309d04` → picked as `d27ba4c4f9`. Its scoped test green; file-level red at pick time was U3's unlanded files (expected).
- U3 (brief-3): commit `5253bace6d` → picked as `35718d4504`. All three citation-agreement tests green on its worktree; `u3-topn-assembly` green.

No mismatches, no retries, no retained worktrees.

## Proof results (committed head `35718d4504`)

| Criterion | Command / evidence | Result |
|---|---|---|
| 1–3 | `akrogon run-check --name u1-heading-floor -- bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t 'criteria 1/2\|criterion 2: a heading\|criterion 3: a heading'` | `check u1-heading-floor: 0` — check-u1-heading-floor-1793303293618-405643.log (3 pass) |
| 4–5 | `akrogon run-check --name citation-rule-agreement -- bun test --isolate ./.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts` | `check citation-rule-agreement: 0` — check-citation-rule-agreement-1793303298879-407159.log (8 pass) |
| 6 | `akrogon run-check --name topn-inline-citation -- bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts -t 'citing provider numbers inline'` | `check topn-inline-citation: 0` — check-topn-inline-citation-1793303299208-407233.log (1 pass, `ASSEMBLY_OK`) |
| 7 | Existing retained tests (K4): `readable-outbound-links-e2e.test.ts` + fixture body, `content-weaver-contract.test.ts` CLEAN_BODY, verify-network Source-line link-count case — unedited by this leaf | green inside `verify-network-full`/`assemble-page-full` runs below and `akrogon verify` |
| Sibling sweep | `akrogon run-check --name verify-network-full -- bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts` | `check verify-network-full: 0` — 78 pass, no existing fixture broke on the new floor |
| Sibling sweep | `akrogon run-check --name assemble-page-full -- bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts` | `check assemble-page-full: 0` — 78 pass |
| checks | `akrogon verify` (cheap set on fresh checkout of committed head) | `verify leaf 35718d45046f8d72affe7097d27d4c59792c6960: green` |

## Refresh record

Fetch `origin` → `origin/main` = `8c89b42d01` = `AKROGON_BASE`; rebase no-op. No second refresh needed (origin unchanged during pass).

## check.fix pass (2026-10-29): rejected-merge repair

Rejected merge attempt `e22f63c4-03f7-4f47-b690-d29e743da09d` (receipt `4491b4a3`): B rebased the branch onto `841baa1b55`; prior reviewed base/head `8c89b42d01`/`35718d4504` → handed-off base `841baa1b55` (current `origin/main`), rejected head `56203a99a6`; `bun run framework:verify` exit 1.

### F1 — one-client-link e2e fixture headings (product-scope fixture repair)

- Recorded failing output: `E2E_FAIL: verify-network verdict fail findings [... cross_site_heading_repeat: "overview" / "What to read next" also on site-2..site-6 ...]` on every fixture page (log `check-verify-1793303812681-465968.log` line ~19682).
- Reproducing command (narrowest): `akrogon run-check -- bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e.test.ts`.
- Red on rejected head: `check checkfix-repro-one-client-link: 1` — check-checkfix-repro-one-client-link-1793303973667-653454.log.
- Repair (commit `ab2010ba3c`): per the design's own clause (fixtures that reuse headings across sites change their bodies rather than exempt the headings), the five `body-*.md` fixture files gained `{{SCOPE}}` inside every heading — `## {{SCOPE}} overview`, `## {{SCOPE}} ranked list`, `## What {{SCOPE}} readers read next` — so no normalized heading repeats across the six e2e sites; the required `ranked list` ending and all link-placement assertions are unchanged. Commit carries one `Test-Change:` trailer per fixture file.
- Green rerun on repaired head `ab2010ba3c`: `check checkfix-repro-rerun: 0` — check-checkfix-repro-rerun-1793304458417-718515.log (1 pass, 23 expects).

### F2 — test:remote-image tail lines (benign, exit 0)

- `akrogon run-check -- bun run test:remote-image` on this head: `check checkfix-remote-image: 0` (log ends "remote-image: all assertions passed"); the `[FAIL] ... CONNECT cdn.shopify.com` tail is the proxy-control's *deliberate* inner build fetch, printed from stderr after the stdout body — inner run.js exits 1 by design and proxy-control asserts that. Base comparison run (`checkfix-base-remote` detached worktree at `841baa1b55`, `--leaf` flag): `check checkfix-remote-image-base: 0` with the identical tail. Head/plain run also exits 0. No repair needed; nothing filed — the command is green under the harness, not a base red.

### check.fix verification

- Refresh: branch already at handed-off base; `git fetch` + `git rebase origin/main` no-op; `AKROGON_BASE: 841baa1b55`.
- `akrogon verify` on committed head `ab2010ba3c`: `verify leaf ab2010ba3c67c2c50c71c2b7110b968ad82c6a4f: green`.
- Report discrepancy B noted (criterion 7 evidence claim): corrected — the retained `readable-outbound-links-e2e`/`content-weaver-contract` K4 cases do **not** run inside `verify-network-full`/`assemble-page-full`; B covered them under `review-b-recorded-citations` (`check review-b-recorded-citations: 0`, 72 pass). Table row 7 above retained for the record.

## Known limitations / unverified criteria

- Criterion-6 test was green at planning time and stayed green — expected: the checker contract is unchanged recorded-body behavior; the instruction half is proven by criterion 5's context test, which was red at planning and green now.
- Whether repeats stop network-wide and repair-round cost are unmeasured by design (belong to #505); this leaf proves detection and routing only.
- No env, grants, model stages, or live runs were required; `akrogon status` showed no Missing vars.

None unverified.
