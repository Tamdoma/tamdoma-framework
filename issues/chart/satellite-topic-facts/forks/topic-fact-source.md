# Topic fact source

## Question

Q1. Where are topic facts gathered, and how is each fact proven to be in its source before any writer sees it?

Q2. Which sources may topic facts come from: only the frozen `citations.json` the research step already link-checks, or also new sources found by searching page subjects?

### Carries

- Intake: [INTAKE.md](../INTAKE.md), source Tamdoma/tamdoma-framework#380 and the shared opening map findings.
- Live surfaces: `.claude/skills/arch-discover-providers/SKILL.md` (one WebSearch session; tools Read, Write, Bash, WebSearch), `subroutines/discovery/search-pools-citations.md` (citation query templates, `probe-source.ts` per candidate), `scripts/probe-source.ts` (fetches HTML, prints status, final URL, title), `scripts/build-pools.ts` (freezes citations: URL, title, publisher, probe), `subroutines/finalize/dilutor-fit.md` (per-page eligibility judged on title and URL, frozen bound to config, pages, citations).
- Existing sourced-fact pattern: provider facts `{claim, source_url, observed_at}` in `providers.json`, bound by the writer through `page-evidence.schema.json` `claim_bindings` and resolved by `content-weaver-contract.ts` `resolveBinding` / `assertClaimBindings`.
- Locks: writers stay barred from browsing (`write-satellite-batch/SKILL.md` Work); no invented facts (#187 history in `issues/chart/client-voice-writing/INTAKE.md` R13, R21).
- Related fork: [fact-use](fact-use.md) (how pages use and get checked against facts) waits on this answer.
- Operator corrections: none.

## Findings

Notes: [A](../slots/topic-fact-source-A.md), [B](../slots/topic-fact-source-B.md), [merged](../slots/topic-fact-source-merged.md), [B rebuttal](../slots/topic-fact-source-rebuttal-B.md).

- better-than-training · `arch-discover-providers/scripts/probe-source.ts` `main` fetches HTML and prints only status, final URL, title, date; `build-pools.ts` `citationRejection`, `buildFiles` freeze URL, title, publisher, probe; `schemas/citations.schema.json` forbids extra properties (A,B). Changed: the capture must keep source text, which nothing does today.
- better-than-training · `content-weaver-contract.ts` `resolveBinding` checks dossier identity and source/date equality, `assertClaimBindings` checks links and printed dossier numbers; neither reads source meaning (A,B). Changed: an exact-quote presence check is the mechanical part, meaning stays with a thinking agent.
- better-than-training · `subroutines/finalize/dilutor-fit.md` judges per-page relevance on title and URL from a page-draw preview and freezes bound to config, pages, citations hashes; `build-pools.ts --check` exit 4 resumes at that step when stale (A,B). Changed: the facts step reuses that preview, binding and resume pattern.
- operator-placed history · `issues/chart/client-voice-writing/INTAKE.md` R13, R21: research was banned by an overrestrictive rule, and a logged source still carried an unsupported "oceanfront" addition (B). Changed: a URL beside a sentence is not support.
- Placement: A placed the step in `arch-discover-providers` beside dilutor-fit, B first placed it after network-plan; B accepted A's placement in rebuttal.
- Record shape: B held that a separate claim needs a support judgment before writers; B's stated condition for withdrawing it is a record holding only the verified passage, interpreted downstream.
- Sources: A first picked citations only; B held that a closed set caps answerable questions and that new sources can stay out of `citations.json`.

### Proofs

- Public source capture (the capture step's outside call), 2026-10-23T12:51Z, Bun 1.4.4 `fetch` with a 20 s timeout and no credentials (anonymous HTTPS GET, the identity the capture script uses), from this host, via a scratch script that strips script/style/tags and collapses whitespace:
  - `https://www.nhs.uk/conditions/varicose-veins/`: 200, title "Varicose veins - NHS", 49,608 HTML bytes, 8,440 text chars.
  - `https://medlineplus.gov/varicoseveins.html`: 200, 101,415 bytes, 6,613 text chars.
  - `https://my.clevelandclinic.org/health/diseases/4722-varicose-veins`: 200, 312,263 bytes, 13,148 text chars.
  - `https://www.cdc.gov/falls/`: 200, redirected to `/falls/about/index.html`, 51,404 bytes, 5,717 text chars.
  - `https://www.nia.nih.gov/health/exercise-and-physical-activity`: 405, title "Human Verification", 219 text chars (bot-check page: proves the capture floor is needed).
  - Cleanup: none needed, read-only; scratch script deleted after the pass.
  - Limits: proves reachability and text size from this host today, not the final normalize function, not that quotes chosen later will match, and not the WebSearch tool inside a session.
- Paid session launch, research pin, 2026-10-23T13:00Z: `claude -p --output-format json --model claude-opus-5-5 --effort medium "Reply with the single word READY." --dangerously-skip-permissions` (the argv `session-trace.ts` `buildArgv` builds), identity the operator's local Claude Code login, Claude Code 2.1.309, under the approved grant: is_error false, result READY, 1452 ms, $0.1788, model claude-opus-5-5, session dc00e19e-672e-4f89-b646-975c42a2f476. Cleanup: no resource created. Limits: proves the Opus 5.5 medium launch flags on this host, not the recorder, a skill run or output quality.

## Taken

A's pick under autopilot, 2026-10-23: `1a 2a`.

Q1 (1a): a new `arch-discover-providers` finalize step beside dilutor-fit, using the same page-draw preview, captures each source's text once (script-written, hashed, minimum text size) and records, per planned topic page (`blog_post`, `article`, `topic_hub`, `question_detail`, `topic_cluster`, `geo_cluster`), the verbatim excerpts that answer its title. A fact record holds `id`, `excerpt`, `source_url`, `publisher`, `observed_at`, `capture_sha256`, with no separate claim field. A build script freezes `topic-facts.json` only when every excerpt occurs in its capture under the one normalize function the capture script uses, binding config, pages, citations and capture hashes; `--check` reports missing or stale and the existing `build-pools.ts --check` exit 4 resume rule covers it. Reason: one reading per source, writers stay offline, and an excerpt-only record leaves no restated claim to drift (meets B's rebuttal condition). Rejected: claim plus URL only (a reachable page is not support); writer fetches (breaks the batch writer lock, repeats work); model knowledge with a link (reopens #187); a separate operation after network-plan (B's first placement, withdrawn: the preview already fixes the same pages and the plan refuses a stale page binding).

Q2 (2a): excerpts come from frozen citations first, then from a targeted search only for topic pages no citation capture answers; new sources live in `topic-facts.json` and never enter `citations.json`, so dilutor eligibility is not re-judged. Reason: closes the coverage gap B named at bounded search cost. Rejected: citations only (A's first pick: caps answerable questions); new sources into `citations.json` (re-stales dilutor eligibility and changes link allocation); snippets without reading the source.

Binding avoidance: input-hash staleness with the existing resume rule; capture floor so bot-check pages supply no facts; excerpts judged against the page title, not its topic; no time-based refresh (out of scope).

Standing consultant dissent: none.
