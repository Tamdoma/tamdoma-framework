# Design: topic-facts-research

## Binding decisions, verbatim

### Topic fact source (A's pick under autopilot, 2026-10-23: `1a 2a`)

Q1 (1a): a new `arch-discover-providers` finalize step beside dilutor-fit, using the same page-draw preview, captures each source's text once (script-written, hashed, minimum text size) and records, per planned topic page (`blog_post`, `article`, `topic_hub`, `question_detail`, `topic_cluster`, `geo_cluster`), the verbatim excerpts that answer its title. A fact record holds `id`, `excerpt`, `source_url`, `publisher`, `observed_at`, `capture_sha256`, with no separate claim field. A build script freezes `topic-facts.json` only when every excerpt occurs in its capture under the one normalize function the capture script uses, binding config, pages, citations and capture hashes; `--check` reports missing or stale and the existing `build-pools.ts --check` exit 4 resume rule covers it. Reason: one reading per source, writers stay offline, and an excerpt-only record leaves no restated claim to drift (meets B's rebuttal condition). Rejected: claim plus URL only (a reachable page is not support); writer fetches (breaks the batch writer lock, repeats work); model knowledge with a link (reopens #187); a separate operation after network-plan (B's first placement, withdrawn: the preview already fixes the same pages and the plan refuses a stale page binding).

Q2 (2a): excerpts come from frozen citations first, then from a targeted search only for topic pages no citation capture answers; new sources live in `topic-facts.json` and never enter `citations.json`, so dilutor eligibility is not re-judged. Reason: closes the coverage gap B named at bounded search cost. Rejected: citations only (A's first pick: caps answerable questions); new sources into `citations.json` (re-stales dilutor eligibility and changes link allocation); snippets without reading the source.

Binding avoidance: input-hash staleness with the existing resume rule; capture floor so bot-check pages supply no facts; excerpts judged against the page title, not its topic; no time-based refresh (out of scope).

### Fact use on the page (A's pick under autopilot, 2026-10-23: `1a 2a 3a`), part owned here

Q3 (3a): after the targeted search, the facts step halts naming every uncovered site, page and title together, following `INSUFFICIENT_AUTHORITIES`, for the six topic page kinds only; the remedy is the existing halt repair route, with no automatic title change, page deletion or check-or-ask fallback. Rejected: check-or-ask plus a count (ships the reported defect).

Excluded here, owned by `topic-facts-writing`: Q1 (publisher credit in prose, no new link, publisher allowlist) and Q2 (topic bindings, shared check, briefs carrying excerpts, review judging meaning, quickref rule, no topic-number guard).

### Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. How it applies here:

- The research session is a model stage. Its proof replays output recorded from one real research session through `run-satellite-live-replay.ts trial --record-snapshot`, which re-records the pilot-trials snapshot (A,B), while `topic-facts.ts` capture, freeze and check and their consumers run real. A fresh session is made only when a model-facing input changes, such as the new subroutine text, the skill's frontmatter pin or the fixture network config. It runs only under this leaf's grant.
- Criterion 7 is the model-judged check. It tests one known-acceptable passage and one known-unacceptable passage for the same page and states what stays unproven.
- The freeze's excerpt-presence check and the session's excerpt rule share one definition. The subroutine states the rule the freeze enforces, and the freeze's normalize function is the capture script's own export.
- Chain spine: `bun test .claude/hooks/tests/client-voice-spine.test.ts`, with `prepare-briefs-live-plan.test.ts` carrying this leaf's output into real prep. This leaf owns the "Research facts" stage (recorded) and the "Facts build/check" stage (real). Its stage joins the fixture network sequence, so `topic-facts-writing` consumes a real built file. No stand-in for these stages exists today, so there is nothing to delete.
- No new machinery. The live run uses the existing `run-satellite-live-replay.ts trial --record-snapshot`, and fixtures use the existing `run-fixture-network.ts` step pattern.
- Hand-written negative inputs (an altered excerpt, a floor-size capture, an uncovered page) are allowed and stay in the leaf's own tests.

## Leaf architecture

Owned surfaces:

- `.claude/skills/arch-discover-providers/scripts/topic-facts.ts` (new):
  - `--capture` fetches a URL anonymously, normalizes the text, and writes the capture text plus `{url, final_url, status, sha256, chars, usable}` under `00-network/captures/`.
  - `--preview` reuses `dilutor-fit.ts` `boundFitInput` for the page draw and lists the topic pages, the usable captures and the uncovered pages.
  - `--freeze` validates the judgments against the captures and the schema, and writes `topic-facts.json`.
  - `--check` prints `OK <n> pages`, `MISSING topic-facts.json`, `STALE <config|pages|citations|captures>` or `INVALID <detail>`.
  - The normalize function is exported once and used by capture and freeze.
- `.claude/skills/arch-discover-providers/schemas/topic-facts.schema.json` (new): `binding` (`config_sha256`, `pages_sha256`, `citations_sha256`, `captures_sha256`), `network_id`, and `pages[]` of `{site_id, slug, page_kind, display_title, facts[]}`. Each fact is exactly `{id, excerpt, source_url, publisher, observed_at, capture_sha256}`, with additionalProperties false.
- `.claude/skills/arch-discover-providers/subroutines/finalize/topic-facts.md` (new): the procedure (preview, capture citations, judge, targeted search for uncovered pages, capture, judge, freeze, check), the excerpt rule (verbatim, answers the page title) and the halts surfaced verbatim. Halts:
  - `TOPIC_FACTS_UNCOVERED` names every uncovered site, page and title.
  - `TOPIC_FACTS_EXCERPT_ABSENT` names the fact id and source URL.
  - `TOPIC_FACTS_INVALID` names the schema failure.
- `.claude/skills/arch-discover-providers/SKILL.md`: the route table, the whole-skill order, steps and completion checks add `finalize/topic-facts` after `finalize/dilutor-fit`. The exit 4 text gains the topic-facts verdicts.
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts`: the exit 4 preflight also reports the `topic-facts.ts --check` verdicts after an `OK` dilutor-fit check.
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`: a real facts executor, called from `execNetworkPlan` right after `execDilutorFit`, so both the step table and `prepare-briefs-live-plan.test.ts` (which calls `execNetworkPlan` directly) run it. It reads committed fixture captures and judgments under `fixture-network/00-network/`, which this leaf owns, and writes and checks `topic-facts.json` (A,B).
- `.claude/workflow/scripts/fixtures/pilot-trials/snapshot`: re-recorded through `trial --record-snapshot`.

Interface handed to `topic-facts-writing`: `<network>/00-network/topic-facts.json` validated by `topic-facts.schema.json`, plus `topic-facts.ts --check`. The fixture network produces it in the live-plan sequence. This leaf does not read the file in prep, briefs, assembly, verify or review.

States and preconditions this changes:

- `build-pools.ts --check` exit 0 now also needs a bound `topic-facts.json`. Consumer: `SKILL.md` step 2 and `run-satellite-live-replay.ts`, which reads research completion. Decision: exit 4 resumes at the facts step. Open for the plan: whether the replay's phase table or any `satellite-live-replay-cases.test.ts` expectation reads the exit 0 meaning and needs updating.
- The pilot-trials snapshot changes. Consumers: `run-satellite-live-replay.ts trial` restore and the tests reading the snapshot. Open for the plan: which snapshot-reading tests change only by recorded content, and whether any hand-written expectation names snapshot files.
- `dilutor-fit.ts` `boundFitInput` is reused as is. Its preconditions (frozen pools, citations and ledger present) hold at this step because the facts step runs after dilutor-fit's `--check` prints `OK`.

Exclusions: everything that reads `topic-facts.json` downstream (prep `briefJson`, page-brief and page-evidence schemas, `content-weaver-contract.ts`, `assemble-page.ts`, `verify-network.ts`, quickref, `write-review-copy`, the Summit seed) is owned by `topic-facts-writing`. Time-based refresh of captures is out of scope. Re-preparing the `cvva-pbn-2026-q4` pages is a consumer operation.
