# Brief: content-batch

## What
Satellite page prose runs through the C3 batch lane. It has four steps:
- **prep:** writes one brief per page and site-grouped batches of at most 8 pages.
- **worker:** a new batch worker `write-satellite-batch` (parent write-satellite-content) writes each page in the subscription session. It runs one assembly script that injects links, adds front matter and returns diagnostics, then fixes flagged paragraphs in the same session.
- **finalize:** writes each site's manifest and refusals.
- **verify:** re-checks every page and writes the gate-bound repairs envelope.

Pages and manifests follow fixture-network's page and manifest contract (fixture-network design.md, "Page and manifest contract"). (F) Anchor judgments are bound to the final page body hash, and any body change means the page is judged again.

The writer's API generation code is deleted. The overlap audit measures only pages the writer produced (#41). The pool smell check scans every pool that becomes page copy (#47).

## Why
- The writer still carries a paid production path. The `llm_provider` selector defaults to anthropic (write-satellite-content/SKILL.md:55-58, subroutines/phases/per-site.md:44-49). `providerFromEnv` falls back to anthropic (scripts/llm/provider.ts:46-47). Replay captures live output on a cache miss (scripts/llm/replay.ts:32-33, 41-44).
- The dispatcher replays a cached answer instead of taking session prose (scripts/per-site-dispatch.ts:25-26, 117). The anchor probe and paragraph rerolls call a model from a check (subroutines/validation/anchor-text-probe.md:9-13, banned-word-paragraph-scan.md:9-13).
- One per-site writer holds a whole site, and same-name forks run only two at a time. Slots render only `batch:` workers (_shared/scripts/inject-context.ts:255).
- The writer's required inputs are all per-site (SKILL.md:17-49), so a network-level route cannot be admitted today.
- #41: the network audit shingles every `.html` file, 404 included (test-audit-satellite-network/scripts/audit-core.ts:476-479, 576-578). One shared 404 moved the network maximum from 0.05 to 0.78.
- #47: the smell test scans only slug and topic pools (arch-differentiate-satellite-anatomy/test/acceptance.test.ts:146-156). A numbered suffix defeats its phrase key (:172).

## Done-criteria
1. `write-satellite-batch` exists with `batch.parent: write-satellite-content`, one unit per page kind mapped to the existing `targeted/page-kind-*` subroutines, the repair kinds in design.md, per-mode reads, and the writer's current pins (`claude-opus-5-5`, `low`, SKILL.md:8-9).
2. The prep route writes one brief per page (allowlist, provider context, link slots, banned tokens, page kind), the manifest in design.md, and a `_batch-assignments.yaml` in sitemap order. It then runs `batch-lane.ts create`. Every batch holds at most 8 pages from one site. A 10-site fixture with 12 pages per site yields 20 batches, and no batch holds two sites. A test runs the literal manifest example in design.md through `batch-lane.ts create` and checks each handoff's `work.items` paths resolve to the page files the audit reads, with no doubled prefix.
3. The assembly script turns a session-written body into the final page: client and dilutor links, front matter, per-page evidence and diagnostics. The worker and the legacy per-site route both call it. A body with a banned token, an off-allowlist proper noun, or a missing anchor judgment returns a diagnostic naming the page and paragraph. It never rewrites prose. Its pages and the finalized manifest validate against the page and manifest contract.
4. (F) The worker records each anchor judgment as model evidence with `session_id` and `tool_use_id`. No script calls a model. Assembly, finalize and verify reject a page whose `anchor_judgments_body_sha256` (B: written only by the judging session and preserved by assembly and finalize) differs from the recomputed final body hash, or whose judged anchor or target no longer matches a link on the page. Either returns a `links` repair for the whole page. Tests: one edits a judged body and keeps the old evidence, (B) one edits the body and recomputes `generation.body_sha256` while keeping the old judgment hash, one changes a link target. All are rejected.
5. The finalize route runs `batch-lane.ts sync` and writes `weave-manifest.json`, `refusals.json` and `refusals-explained.md` per site from page evidence.
6. The verify route runs the same checks over every finalized page. It writes `repairs.json` in the gate-repairs envelope with `group` set per entry, `repairs: []` only when all pages pass, and no file on HALT. A finding with no mapped kind blocks and names the finding. After a repair round, finalize and verify run again. A test shows an unmapped finding and a HALT each leave no accepted envelope for the current run. (B) A page with both banned prose and stale anchor judgments yields exactly one repair entry (kind `paragraphs`, both findings in `items`), one work item, and a clean verify rerun after that one repair.
7. (F) Phase close: the content-writing phase closes through `advance-phase --from content-writing --manifest <manifest>`. The verify phase closes through `advance-phase --from content-verify --gate-handoff <verify handoff>`. Prep and finalize close from completion. A test runs each close on fixture output.
8. (both) Admission is route-aware through `inputs.variants` (design.md). The prep, finalize and verify handoffs are admitted without the five per-site keys. A legacy per-site handoff is admitted with `mode: per-site`, and one missing `persona_path` is refused. Tests run each new route's handoff and a legacy handoff through inject-context and the handoff enforcement hook. The brief and page evidence schemas are published under `data/`.
9. `scripts/llm/` and its replay cache are deleted, along with `per-site-dispatch.ts`. The `llm_provider` input is removed from SKILL.md and per-site.md. `git grep -n -i -E "anthropic|llm_provider|LLM_CAPTURE|LLM_PROVIDER" -- .claude/skills/write-satellite-content` returns no match. The tests that imported `scripts/llm/` (content-weaver-contract.test.ts:35-37, review-page-contracts.test.ts:6,10) use recorded body files instead.
10. Negative: a test runs prep, assembly, finalize and verify on fixture bodies with `ANTHROPIC_API_KEY` unset and `fetch` replaced by a trap that throws. It passes, and the trap records zero calls. A fixture page with its recorded body missing fails with a named code and generates nothing.
11. #41: the overlap audit shingles only pages listed in the site's weave manifest. A two-site fixture with byte-identical 404 pages and distinct editorial pages passes the overlap check. The same fixture with one copied editorial page still fails.
12. #47: one pool smell script scans every text-bearing pool derived from the `PoolPaths` fields (fixture-network design.md, "Pool-path module"), including name topics, plus providers. There is no second hand-kept list. Its phrase key drops numeric tokens and ignores source URLs and other non-copy fields. The acceptance test calls it with `skillPoolPaths`, and content prep calls it with `networkPoolPaths`. The 60-value `why-aesthetic-care-answer-NN` pool, a numbered `qa-questions` pool and a numbered name-topics pool each fail. The shipped hvac pools pass.
13. Real invocation: one prep, worker, finalize and verify run on the fixture network through the C3 lane on the subscription. One seeded fault in one page yields a repairs file naming only that page, a one-page repair, and a passing rerun. The report lists commands and artifact paths.
14. (G4, D3) Update units on the fixture network with an open cycle for one site. Tests:
    - A `refresh` idea yields one `review_only` unit whose brief carries the idea and its bound hash. The other site gets no unit, brief or manifest write.
    - Two ideas on one page yield one unit. A rerun of prep after the worker finished emits no unit. The same positional `idea_id` in two cycles is applied in each.
    - A body-only edit to the source page, with the manifest and evidence untouched, rejects `SOURCE_CHANGED` before any edit, and the page bytes are unchanged. A body edit made after prep and before assembly makes assembly refuse `SOURCE_CHANGED` with no write.
    - Evidence without the idea gives a `paragraphs` repair for that page.
15. (D7) Dilutor ideas. Tests:
    - Zero occurrences in the page bodies (including the placeholder URL) rejects `SOURCE_MISSING`. A link present in the manifest but absent from the body counts as zero.
    - Two ideas whose source pages are pages 1-8 and 8-15 of one site give two choice units. Finalize applies both swaps, page 8 carries both new URLs, and the `dilutor_swap_pending` repairs run in batches of at most 8 pages.
    - Two pages assembled concurrently leave `link-plan.json` and `dilutors.json` byte-identical.
    - A `null` choice rejects `NO_REPLACEMENT_CHOSEN` and leaves the pages' dilutor unchanged.
    - A dilutor idea and a refresh idea on the same page produce one page unit and one choice unit.
    - The swap repair runs on the published Markdown of a fixture page, not a placeholder draft. No `replace_url` link remains, the `dilutor_url` links match the recorded choice in number, and every body link has an anchor judgment.
    - A source body edited after prep makes the choice stale, finalize applies no swap, and the `dilutor_choice_stale` repair judges the new body. A refresh of a choice source in the same writing phase gives the same result. A resumed prep with a stale choice file emits the choice unit again.
16. `bun run hooks:typecheck`, `bun run hooks:verify` and `framework:verify:core` pass.

## Needs
- A logged-in Claude Code subscription for criterion 13. No API key and no env value.
