# Territory Map — Slot C: `satellite-sourced-names`

All claims verified read-only on `main` (tier: `T1` = direct file read, `git`, or `bun` execution on `main`; `T2` = report text / closed leaf docs).

Overlap check against `issues/open/satellite-repair-loop/` (`T1`, `grep` across all 6 leaf `design.md` files): **zero owned-file overlap**. None of its leaves own `prepare-briefs.ts`, `page-brief.ts`, `content-weaver-contract.ts`, `assemble-page.ts`, `verify-network.ts`, `topic-facts.ts`, or `build-pools.ts`. `republish-refresh-ideas` only imports/reuses `pageBodySha256` from `content-weaver-contract.ts` and explicitly excludes `topic-facts` and `content-weaver-contract` writes (`issues/open/satellite-repair-loop/republish-refresh-ideas/republish-refresh-ideas/design.md:16,25`).

---

## 1. Per-Report Findings & Shared-Cause Test

### #921 — Publishers fall back to bare hostnames (`aad.org`, `my.clevelandclinic.org`)
- **Still true on `main` (`T1`):** **Yes.**
  - `.claude/skills/arch-discover-providers/schemas/pool-observations.schema.json:279-298`: `citationEntry.required` omits `"publisher"` (kept optional at `:295-298`).
  - `.claude/skills/arch-discover-providers/schemas/citations.schema.json:60-78`: `citation.required` omits `"publisher"` (optional at `:75-78`).
  - `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md:36`: instructs `{url, title, source_url, observed_at, probe}` **"plus optional `publisher`"**, mentioning `publisher` nowhere else.
  - `.claude/skills/arch-discover-providers/scripts/build-pools.ts:654`: copies `publisher` only if present.
  - `.claude/skills/arch-discover-providers/scripts/topic-facts.ts:469`: `publisher: citation?.publisher ?? capture.publisher ?? new URL(capture.final_url).hostname` — silently fabricates a hostname with no halt or diagnostic, contradicting `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:1435` ("No name is ever derived from a URL host").
  - `.claude/skills/arch-discover-providers/subroutines/finalize/topic-facts.md:26-44`: `--publisher <name>` appears only in step 4 (targeted search), not step 2 (citations), and `topic-facts.ts:169` never requires `--publisher`.
- **Why #635 (`issues/closed/publisher-names/publisher-natural-names/`) missed the recurrence (`T1` + `T2`):**
  - Commits `f8f0314b92`..`e8ba3d4cd9` left `publisher` optional in `pool-observations.schema.json`, `citations.schema.json`, and `search-pools-citations.md:36`, and left the hostname fallback in `topic-facts.ts:469`.
  - Its criterion 1 test (`.claude/skills/write-satellite-content/test/prepare-briefs.test.ts:3466-3491`) hand-patched `facts.pages[0].facts[0].publisher = 'Cleveland Clinic'` directly into `topic-facts.json` instead of testing a citation/capture omitting `publisher` through `build-pools.ts` and `topic-facts.ts --freeze`.
  - Its `topic-facts.test.ts:236-273` test **asserted the hostname fallback as desired** (`expect(searchFact.publisher, 'an unnamed source falls back to the final-url hostname').toBe('unnamed.example')` at `:265`), while hand-setting `citationEntry!.publisher = 'Citation House'` over a fixture `citations.json` (`.claude/workspaces/seo/satellite-network/test/fixture-network/00-network/citations.json`) that itself has 0/219 `publisher` fields (`T1`: `grep -c '"publisher"'` = 0, even though `fixture-network/00-network/pool-observations.json` has 219/219!).
- **Root cause:** `publisher` is optional at both producer entry points (`pool-observations.schema.json`, `topic-facts.ts --capture`) and `topic-facts.ts:469` masks omission by synthesizing `new URL(capture.final_url).hostname`.
- **Smallest change (preferring deletion/reuse):**
  1. Require non-blank `publisher` (`"required": [..., "publisher"]`, `"pattern": "\\S"`) in `pool-observations.schema.json:279-298` and make it required (remove "optional", state "human-readable publisher name, never a URL host") in `search-pools-citations.md:36`. Keep `citations.schema.json:60-78` optional so pre-fix frozen `citations.json` files on recorded networks do not break `runRecordedCheck` (`build-pools.ts:1004-1024`).
  2. **Delete** `?? new URL(capture.final_url).hostname` at `topic-facts.ts:469`; resolve `const publisher = citation?.publisher?.trim() || capture.publisher?.trim() || '';` and if empty halt `HALT: TOPIC_FACTS_INVALID: <site>/<slug>: missing publisher for <source_url>`. Update `finalize/topic-facts.md:44,56` to document that missing publisher halts `TOPIC_FACTS_INVALID` (remedy: pass `--publisher <name>` on `--capture` or record it on the citation).
  3. Update `build-pools.ts:654` (still copies `publisher` verbatim; now always present on new observations). Update `topic-facts.test.ts:93` (stop overwriting the built `citations.json` with stale publisher-less `FIXTURE_ROOT/00-network/citations.json`, or regenerate that fixture file from its own `pool-observations.json`) and replace the `:265` hostname assertion with a fail-first halt assertion.

### #922 — Page allowlist omits names inside the page's own verified `topic_facts[].excerpt`
- **Still true on `main` (`T1`):** **Yes.**
  - Three page-allowlist call sites feed only `fact.publisher`, never `fact.excerpt`:
    - `.claude/skills/write-satellite-content/scripts/page-brief.ts:69-75` (`pageBriefAllowlist`)
    - `.claude/skills/write-satellite-content/scripts/assemble-page.ts:359-365` (also duplicates `topicPublishers` twice in the `Set`)
    - `.claude/skills/write-satellite-content/scripts/verify-network.ts:631-632`
  - `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:1436-1463` (`buildPageProperNounAllowlist`) extracts capitalized runs from `dilutor.title` (`:1449-1453`) and `provider_context` claims (`sourcedProperNouns`, `:1363-1376`), but has no input for `topic_facts[].excerpt`.
- **Second layer of the root cause (verified live via `bun -e` on `content-weaver-contract.ts`, `T1`):**
  - `PROPER_NOUN_RUN` (`content-weaver-contract.ts:1336`: `/\b[A-Z][^\s]*(?:[ \t]+[A-Z][^\s]*)+/g`) matches **2+ consecutive capitalized tokens** — including comma-separated single-word brands (`"Juvederm, Restylane"` -> flagged!) and sentence-start + brand (`"Both Juvederm"` -> flagged!) and `®`-marked pairs (`"Juvederm®, Restylane®"` -> flagged!).
  - Naive reuse of `runEntries(excerpt)` (`:1338-1356`) **fails #922 and #925** for three reasons: (a) it ignores isolated single-word brands (`Perlane®` after `"and"`, `Radiesse` after `"and"`, `Nd:YAG` before `"or"`), (b) it only trims punctuation on the outer edges of a multi-token slice (`slice[0]` start, `slice[last]` end), leaving `®,` intact inside `"Juvederm®, Restylane®"`, so plain `"Juvederm, Restylane"` still fails, and (c) it misses reversed order (`"Restylane, Juvederm"`) or `"Both Juvederm"`.
  - Live `bun -e` proved: when bare brand tokens `["Juvederm", "Restylane", "Perlane"]` (with `®™℠` and edge punctuation stripped) enter the allowlist, `unknownProperNouns`'s existing eraser (`(?<![A-Za-z0-9])${escapeRegExp(entry)}(?![A-Za-z0-9])`, `:1482`) matches **both** plain (`Juvederm, Restylane`) and marked (`Juvederm®, Restylane®`) forms AND passes `"Both Juvederm and Restylane"` — because `®` is non-alphanumeric so the negative lookahead succeeds before `®`!
- **Smallest change:**
  - Add one small exported helper in `content-weaver-contract.ts` (e.g., `excerptProperNouns(excerpt)` or pass `topicFacts?: { publisher: string; excerpt: string }[]` / `excerpts?: string[]` into `buildPageProperNounAllowlist` `named`) that:
    1. Strips trademark marks (`[®™℠]`) and splits on phrase-breaking punctuation (`,`, `;`, `(`, `)`, `[`, `]`) before extracting:
       - multi-word runs via `runEntries` (same helper as `sourcedProperNouns`), AND
       - standalone single capitalized tokens (edge punctuation stripped, preserving internal caps/colons/hyphens like `Nd:YAG` or `GLP-1`) **except** plain Title-case sentence-initial words (at string start or after `[.!?]\s+` with no `®™℠` mark and no internal uppercase/digit/colon).
    2. Pass `factsEntry?.facts` excerpts at all three call sites (`page-brief.ts:74`, `assemble-page.ts:364`, `verify-network.ts:632`), and simplify `assemble-page.ts:359-365` to drop the redundant `...topicPublishers` spread.
    3. Verify Summit seed (`"Falls are a threat..."`): `"Falls"` is sentence-initial plain Title-case, so it adds `[]` — **zero drift on committed `client-voice-spine` recordings**, and `quickref.md:35` already states `proper_noun_allowlist` is allowed (no prompt edit needed).

### #925 — Comparison pages get product-comparison titles but receive zero `topic_facts`
- **Still true on `main` (`T1`):** **Yes.**
  - `.claude/skills/arch-discover-providers/scripts/topic-facts.ts:36`: `TOPIC_PAGE_KINDS = ['blog_post', 'article', 'topic_hub', 'question_detail', 'topic_cluster', 'geo_cluster']` (omits `'comparison'`). Filtered at `:314`.
  - `.claude/skills/arch-discover-providers/schemas/topic-facts.schema.json:89-96`: `page_kind.enum` lists only those 6 kinds.
  - `.claude/skills/arch-discover-providers/subroutines/finalize/topic-facts.md:5`: explicitly restricts facts to those 6 kinds.
  - `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-comparison.md:7-30`: splices only `provider_records[]`, `ranking`, `subject`, `proper_noun_allowlist[]`, `dilutor_link_count`, `direction.section_intents` — no `topic_facts[]`, and Duties only cover comparing `ranking.order` providers.
- **How #925 extends #380 (`issues/closed/satellite-topic-facts/`):**
  - `#380` (`topic-facts-research/brief.md:5,15`, `topic-facts-writing/brief.md:7-9`) scoped `TOPIC_PAGE_KINDS` to `info_or_blog` and `local_qa` kinds only, assuming `review_or_comparison` pages were covered by `providers.json`.
  - However, `comparison` pages in this codebase are **built from product/method/treatment comparison records everywhere**: `arch-differentiate-satellite-anatomy/data/page-records/hvac.json:194-291` (8/8 seed comparison records are product/method comparisons like `Central AC Versus Heat Pump`, `Gas Versus Electric Furnaces`), `fixture-network/00-network/pool-observations.json:5979-6442` (all 8 `page_records` comparison entries are product/method/brand comparisons like `Standard vs High Efficiency Heaters`, `Acoustic vs Infrared Leak Detection`, `Kohler vs Moen`), and `search-pools-citations.md:22` searches `<industry> comparison subjects` (`T1`).
  - Downstream writing, assembly, verify, and review **already** handle `topic_facts` + `topic_bindings` generically with zero page-kind filter: `page-brief.ts:109,138`, `assemble-page.ts:359,666`, `verify-network.ts:631,794,2434`, `quickref.md:35,39`, `write-satellite-batch/SKILL.md:82`, `write-review-copy/subroutines/lanes/satellite.md:14,21` (`T1`).
- **Smallest change:**
  1. Add `'comparison'` to `TOPIC_PAGE_KINDS` (`topic-facts.ts:36`), `page_kind.enum` (`topic-facts.schema.json:89-97`), and `finalize/topic-facts.md:5`.
  2. Add `topic_facts[]` to `Inputs to splice` and one concise duty bullet in `page-kind-comparison.md` (compare the `subject`'s named options using `topic_facts[]` alongside the local provider table; do **not** restate `"Facts come only from..."` which `write-satellite-content/test/topic-fact-docs.test.ts:51-62` forbids outside `quickref.md`).
  3. Add judgments for `site-2`'s 2 comparison pages (`standard-vs-high-efficiency-heaters`, `acoustic-vs-infrared-leak-detection`) to `fixture-network/00-network/topic-facts-judgments.json`, and re-record `pilot-trials/snapshot` (see §3).

### Shared-Cause Test
Candidate: *"the page's proper-noun allowlist is built from inputs other than the sourced facts the page was given."*
- **Result: Disproved as a single root cause; true only for #922.**
  - **#921** fails *upstream* of the allowlist: `page-brief.ts:73`, `assemble-page.ts:359`, and `verify-network.ts:632` already pass `fact.publisher` into `buildPageProperNounAllowlist`, and `content-weaver-contract.ts:1455` already passes `citation.publisher` for dilutors. Fixing the allowlist builder alone cannot recover natural publisher names that `pool-observations.schema.json` omitted and `topic-facts.ts:469` replaced with hostnames (body excerpts rarely name the publisher).
  - **#922** **is** the allowlist-builder defect: the verified `topic_facts[].excerpt` is already on the brief, but `buildPageProperNounAllowlist` ignores it and `runEntries` drops single-token/`®`-marked brand names.
  - **#925** fails *upstream* of both briefs and allowlists: `comparison` pages receive 0 `topic_facts` (`topic-facts.ts:36`) and `page-kind-comparison.md` doesn't splice them.
- **Real relationship:** A 3-link pipeline chain — #921 ensures facts carry natural publishers, #922 lets pages use names inside their own verified fact excerpts, and #925 supplies verified facts to `comparison` pages (which immediately rely on #921 and #922 for brand names like `Juvederm`, `Restylane`, `Radiesse`, `Nd:YAG`).

---

## 2. Open Forks

### Fork 1 (#921): Source of a publisher's natural name & removal of hostname fallback
- **Options:**
  - **1a (Pick):** Require non-blank `publisher` on `citationEntry` in `pool-observations.schema.json` + `search-pools-citations.md:36` (the research model's recorded choice when probing each citation); keep `--publisher` on `topic-facts.ts --capture` for targeted-search sources (and optionally legacy citation overrides); **delete** `?? new URL(capture.final_url).hostname` at `topic-facts.ts:469` and halt `TOPIC_FACTS_INVALID` if neither `citation.publisher` nor `capture.publisher` is present. Keep `citations.schema.json` `publisher` optional so existing live networks' frozen `citations.json` remain valid for recorded-network refresh (`runRecordedCheck`).
  - **1b:** Parse publisher from `probe.fetched_title` / capture `<title>` (splitting on `|`, `-`, `—`).
  - **1c:** Record `publisher` on every fact entry in `topic-facts-judgments.json` instead of on `pool-observations.json` citations.
  - **1d:** Also add a script check rejecting `publisher` strings that look like hostnames (e.g. matching domain regex or equal to `new URL(url).hostname`).
- **Why 1a:**
  - One home per fact: requiring `publisher` in `pool-observations.json` feeds **both** dilutor allowlists (`content-weaver-contract.ts:1455`) **and** topic-facts (`topic-facts.ts:469`) from a single model decision already made while reading the citation's URL and `fetched_title`.
  - Pure deletion + schema line: deletes the hostname fallback that caused the #635 recurrence; zero title-parsing heuristics; zero new fields in `topic-facts-judgments.json`.
  - Follows standing design: choosing a publisher's natural name is a model choice (not a title-split heuristic as in 1b, nor a domain-regex match on model output as in 1d).
- **What each option could break later:**
  - **1a risk:** A research agent could still intentionally type `"aad.org"` as `publisher` to satisfy `minLength: 1` (mitigated by explicit instruction in `search-pools-citations.md:36` naming examples like `American Academy of Dermatology`, never a domain; if that recurs, a literal `publisher !== hostname` check can be weighed then). Existing synthetic test fixtures in `build-pools.test.ts` and `pool-parity.test.ts` that omit `publisher` on `citationEntry` must add it.
  - **1b risk:** Title parsing breaks on titles with no separator, inverted separators (`"CDC: preventing falls"`), or 3-segment titles (`"Chin Augmentation | Facial Plastic... | Stanford Medicine"` vs `"Guide - Topic - Site"`), violating standing design ("a script decides only what has one right answer").
  - **1c risk:** Leaves `citations.json` without `publisher`, so **dilutor** publisher names (`content-weaver-contract.ts:1455`) remain broken across non-topic pages and dilutor credits; duplicates the same publisher across every fact citing the same URL.
  - **1d risk:** Domain-shape heuristics reject edge cases (e.g. `Nolo.com`, `Salon.com`, `Drugs.com`) or invite regex creep; only literal equality with `new URL(url).hostname` is even arguably one-right-answer, and even that isn't needed once the silent fallback is gone.

### Fork 2 (#922): How names inside a page's verified `topic_facts[].excerpt` enter the allowlist
- **Options:**
  - **2a (Pick):** Extend `buildPageProperNounAllowlist` (`content-weaver-contract.ts:1436`) to accept the page's `topic_facts` excerpts (via `named.excerpts?: string[]` or passing `topic_facts` objects) at all 3 page call sites (`page-brief.ts:69`, `assemble-page.ts:364`, `verify-network.ts:632`). Extract: (i) multi-word runs via `runEntries` after stripping trademark symbols (`®™℠`) and splitting on phrase punctuation (`,;()[]`), AND (ii) single capitalized tokens (cleaned of `®™℠` and edge punctuation) except plain Title-case sentence-initial words (retaining sentence-initial tokens that carry `®™℠` or internal caps/digits/colons like `Nd:YAG`, `GLP-1`). Also apply the same clean-token rule to `extractPageSubjectEntities(title)` (`:1417`) so titles like `"Nd:YAG or ruby laser"` and `"Juvederm, Restylane and Radiesse compared"` admit their own named products.
  - **2b:** Feed `runEntries(excerpt)` unchanged (multi-word runs only).
  - **2c:** Add a model-recorded `entities: string[]` field to `topic-facts-judgments.json` and `topic-facts.schema.json`.
  - **2d:** Strip single-word sentence-initial false positives inside `unknownProperNouns` instead of extracting single tokens from excerpts.
- **Why 2a:**
  - Directly solves `#922` (`Juvederm®`, `Restylane®`, `Perlane®`) and `#925` (`Nd:YAG`, `Radiesse`) in ~15-20 lines inside one existing module (`content-weaver-contract.ts`).
  - Zero schema changes, zero new prompt text, zero paid re-recordings (Summit seed's excerpt `"Falls are a threat..."` has only a sentence-initial plain word, so Summit briefs are byte-unchanged).
  - Preserves the existing guard against invented proper nouns (`Invented Health Group`, `Dr. John Smith`, `Acme Consortium`, `Cleveland Clinic` still fail).
- **What each option could break later:**
  - **2a risk:** An excerpt naming a single capitalized common word mid-sentence (e.g., `"Board"`, `"Center"`) could allow a 2-word invented phrase combining it with one other word (e.g., `"Acme Center"` -> `"Acme"` left alone, 1 token). Accepted bounded trade-off: `unknownProperNoun` already only catches 2+ token runs, and every extracted token is verbatim from a verified capture excerpt supplied to that page (not site-wide). Note: verify existing `content-weaver-contract.test.ts` tests (`"GLP-1, IV"` at `:1164`, `extractPageSubjectEntities` at `:1045-1056`) stay exact — keep `runEntries` untouched for `sourcedProperNouns` so `"GLP-1, IV"` still passes verbatim!
  - **2b risk:** Fails `#922` verbatim (`Perlane®` is isolated after `"and"`, `"Juvederm®, Restylane®"` retains `®,` inside token 0, and `"Both Juvederm"` / `"Restylane, Perlane"` still fail `unknownProperNoun`).
  - **2c risk:** Adds schema/judgment/prompt complexity across both skills and requires re-recording `pilot-trials/snapshot` and `client-voice-spine`, when the verbatim excerpt is already on disk.
  - **2d risk:** Still fails comma-joined brands (`"Juvederm, Restylane"` — neither is sentence-initial!), which is the exact prose shape of `#922`.

### Fork 3 (#925): Comparison pages — supply `topic_facts`, restrict comparison subjects, or both?
- **Options:**
  - **3a (Pick):** Add `'comparison'` to `TOPIC_PAGE_KINDS` (`topic-facts.ts:36`, `topic-facts.schema.json:89-96`, `finalize/topic-facts.md:5`) and update `page-kind-comparison.md` to splice `topic_facts[]` so comparison pages compare the named `subject` from sourced excerpts alongside the local provider ranking table. Do **not** restrict `comparison` records to provider-only subjects.
  - **3b:** Keep `comparison` out of `TOPIC_PAGE_KINDS` and instruct/gate `build-pools.ts` + `search-pools-citations.md` to admit only provider-comparison subjects for `comparison` records.
  - **3c:** Both (add `comparison` to `TOPIC_PAGE_KINDS` and restrict subjects).
- **Why 3a:**
  - Every existing comparison record in the framework's own seed data (`hvac.json:194-291`) and fixture network (`pool-observations.json:5979-6442`) is a product/treatment/method comparison (`Central AC Versus Heat Pump`, `Standard vs High Efficiency Heaters`, `Kohler vs Moen`). `review_or_comparison` sites already have `topn_list` and `provider_review` for provider comparisons; `comparison` is specifically the product/method comparison under each `topn_list` group.
  - All downstream consumers (`page-brief.ts`, `assemble-page.ts`, `verify-network.ts`, `quickref.md`, `write-satellite-batch/SKILL.md`, `write-review-copy/subroutines/lanes/satellite.md`) **already** support `topic_facts` and `topic_bindings` on `comparison` pages with zero code change!
  - Standing design: a script cannot decide whether a subject is a "product comparison" vs "provider comparison" (no one right answer), so 3b could only be prompt-only advice fighting the existing `<industry> comparison subjects` query template.
- **What each option could break later:**
  - **3a risk:** Every `review_or_comparison` site's `comparison` pages now require ≥1 verified topic fact during `finalize/topic-facts` (halting `TOPIC_FACTS_UNCOVERED` if none found), slightly increasing research capture/search work (typically 2-4 pages per review site) and requiring `fixture-network/00-network/topic-facts-judgments.json` and `pilot-trials/snapshot` to include `site-2`'s 2 comparison pages.
  - **3b risk:** Turns `comparison` pages into redundant clones of `topn_list` (comparing the exact same provider roster under slightly different wording), contradicts `hvac.json` and `fixture-network`, and relies on uncheckable prompt discipline.
  - **3c risk:** Contradictory goals and extra prompt complexity.

### Fork 4: Leaf boundary for #921 and #925 & snapshot re-recording
- **Options:**
  - **4a (Pick):** **Two leaves** — Leaf 1 (`excerpt-allowlist-names`, #922) in `write-satellite-content`, and Leaf 2 (`research-sourced-facts`, #921 + #925) in `arch-discover-providers` + `page-kind-comparison.md` (with one single `pilot-trials/snapshot` re-recording at the end).
  - **4b:** **Three leaves** — Leaf 1 (`excerpt-allowlist-names`, #922), Leaf 2 (`required-citation-publishers`, #921), Leaf 3 (`comparison-topic-facts`, #925, blocked-by Leaf 2).
- **Why 4a (or why 4b stays viable):**
  - #921 and #925 edit the exact same files (`topic-facts.ts`, `finalize/topic-facts.md`, `topic-facts.test.ts`), and **both** edit model-facing research subroutines (`search-pools-citations.md`, `finalize/topic-facts.md`) whose recorded artifact is `pilot-trials/snapshot`. Combining #921 + #925 into one leaf avoids editing `topic-facts.ts` / `finalize/topic-facts.md` twice and re-recording `pilot-trials/snapshot` twice (under 4b, Leaf 2 would either leave `pilot-trials/snapshot` stale for `search-pools-citations.md` until Leaf 3, or pay for two snapshot runs).
  - Trade-off: 4b gives slightly narrower per-leaf diffs if an operator wants #921 merged before touching `page-kind-comparison.md`, at the cost of sequencing Leaf 3 behind Leaf 2 and touching the same 3 files twice.

---

## 3. Proof Per Outcome & Recorded Model-Facing Inputs

### Deterministic Proofs at the Real Boundary (no paid calls)
1. **#921 (Required citation publisher + no hostname fallback):**
   - `bun test ./.claude/skills/arch-discover-providers/test/build-pools.test.ts` — fail-first case: `pool-observations.json` with a citation omitting `publisher` (or blank `"   "`) halts `POOLS_SCHEMA_INVALID`; with `publisher: "American Academy of Dermatology"` builds `citations.json` carrying `publisher`.
   - `bun test ./.claude/skills/arch-discover-providers/test/pool-parity.test.ts` — confirms recorded-network `runRecordedCheck` still accepts a legacy `citations.json` without `publisher`, while a recorded-network refresh `pool-observations.json` still requires `publisher` on newly added citations.
   - `bun test ./.claude/skills/arch-discover-providers/test/topic-facts.test.ts` — fail-first case replacing `:265`: a capture with no `citation.publisher` and no `capture.publisher` halts `TOPIC_FACTS_INVALID` naming the page and `source_url` (never writes a hostname); with `citation.publisher` or `--capture --publisher`, freezes the natural name into `topic-facts.json`.
   - `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` — existing `#635` test (`:3466`) stays green (now backed by real producer guarantees).
2. **#922 (Excerpt names in page allowlist):**
   - `bun test ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` — fail-first cases from `#922` and `#925`:
     - Excerpt `"There are many different brands of lip fillers, including Juvederm®, Restylane® and Perlane®."` allows prose `"Common brands include Juvederm, Restylane and Perlane."`, `"Common brands include Juvederm®, Restylane® and Perlane®."`, `"Both Juvederm and Restylane use hyaluronic acid."`, and `"Restylane, Perlane"` — while still failing `"Invented Health Group"`, `"Acme Consortium"`, `"Dr. John Smith"`, and `"Falls Clinic"` (sentence-initial plain word `"Falls"` not leaked).
     - Excerpt/title with `"Nd:YAG"` and `"Radiesse"` allows `"Both Nd:YAG and ruby"` and `"Juvederm, Restylane and Radiesse"`.
   - `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts ./.claude/skills/write-satellite-content/test/assemble-page.test.ts ./.claude/skills/write-satellite-content/test/verify-network.test.ts` — real prep, assembly, and verify accept prose naming excerpt brands (`Juvederm`, `Restylane`, `Perlane`) and still reject unsourced names.
   - `bun test ./.claude/hooks/tests/client-voice-spine.test.ts` — existing Summit spine replay stays green with zero re-recording.
3. **#925 (Comparison pages get topic facts & template uses them):**
   - `bun test ./.claude/skills/arch-discover-providers/test/topic-facts.test.ts` — `comparison` pages appear in `--preview` `topic_pages`, halt `TOPIC_FACTS_UNCOVERED` when omitted, and freeze into `topic-facts.json` passing `--check`.
   - `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts` — runs `execNetworkPlan` -> `execTopicFacts` -> real `prepare-briefs.ts` over `fixture-network`, proving `site-2`'s comparison briefs (`standard-vs-high-efficiency-heaters`, `acoustic-vs-infrared-leak-detection`) receive non-empty `topic_facts` and allowlisted publishers/excerpt names.
   - `bun test ./.claude/skills/write-satellite-content/test/assemble-page.test.ts ./.claude/skills/write-satellite-content/test/verify-network.test.ts` — a `comparison` page stating a topic fact with `topic_bindings` and `claim_bindings` passes real assembly and verify, and fails on unknown `fact_id` or absent passage.
   - `bun test ./.claude/skills/write-satellite-content/test/topic-fact-docs.test.ts ./.claude/skills/write-satellite-content/test/page-kind-brief-fields.test.ts ./.claude/skills/write-satellite-content/test/review-page-contracts.test.ts` — confirms `page-kind-comparison.md` does not restate the quickref fact rule or reference invalid brief fields.

### Model-Facing Recorded Inputs & Paid Operations
| Model-facing file changed | Recording that replays it | Action under signpost 7a |
|---|---|---|
| `arch-discover-providers/subroutines/discovery/search-pools-citations.md` (#921), `arch-discover-providers/subroutines/finalize/topic-facts.md` (#921, #925) | `.claude/workflow/scripts/fixtures/pilot-trials/snapshot/` (checked by `topic-facts-snapshot.test.ts`, `satellite-trial.test.ts`, `arch-plan-satellite-network/test/*.test.ts`) | **Re-record once** via `bun .claude/workflow/scripts/run-satellite-live-replay.ts trial --record-snapshot` under standing 3b (mandatory for #925 because `topic-facts-snapshot.test.ts:65` runs `--freeze` over the snapshot's 40-page judgments, which now requires `site-2`'s 2 comparison pages; also proves live research records non-empty natural `publisher`s and covers `comparison` pages). |
| `write-satellite-content/subroutines/targeted/page-kind-comparison.md` (#925) | **None.** `client-voice-spine` Summit seed (`site-1`, `info_or_blog`) has 0 `comparison` pages (`T1`: `sitemap.json` has `home`, `about`, `walking-back-after-a-knee-injury`, `contact`). `review-page-contracts.test.ts` replays static hand/recorded bodies (`two-geo-comparison.body.md`), not a live writer session. | No paid writer/review re-recording required. |
| `write-satellite-content/kit/quickref.md` | `client-voice-spine/satellite-write/recording/` and `review/satellite/` | **Untouched** — `quickref.md:35,39` already covers `proper_noun_allowlist` and `topic_facts`/`topic_bindings` generically. |

**Smallest charting observation:** None needed for external services (no Cloudflare/Google/browser API contract changes). Baseline deterministic tests already verified green on `main` (`bun test ./.claude/skills/arch-discover-providers/test/topic-facts.test.ts ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts ./.claude/skills/arch-discover-providers/test/topic-facts-snapshot.test.ts`: 91 pass, 0 fail in 845ms, `T1`).

---

## 4. Proposed Leaf Split

Recommended **2-leaf split** (parallelizable, zero file overlap between leaves):

1. **`excerpt-allowlist-names` (closes #922)** — independent, no `blocked-by`, zero paid calls.
   - **Outcome:** Names inside a page's verified `topic_facts[].excerpt` (and single/marked brand names in page titles) enter `proper_noun_allowlist` at prep, assembly, and verify, normalizing `®`/`™`/`℠` so writers can repeat sourced brands (`Juvederm`, `Restylane`, `Perlane`, `Radiesse`, `Nd:YAG`) while unsourced proper nouns still fail.
   - **Owned files:**
     - `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (`buildPageProperNounAllowlist`, `extractPageSubjectEntities`, excerpt-name helper)
     - `.claude/skills/write-satellite-content/scripts/page-brief.ts` (`pageBriefAllowlist`)
     - `.claude/skills/write-satellite-content/scripts/assemble-page.ts` (allowlist construction at `:359-365`)
     - `.claude/skills/write-satellite-content/scripts/verify-network.ts` (`checkPage` allowlist construction at `:631-632`)
     - Tests: `content-weaver-contract.test.ts`, `prepare-briefs.test.ts`, `assemble-page.test.ts`, `verify-network.test.ts`

2. **`research-sourced-facts` (closes #921, #925)** — independent of Leaf 1 (unless Leaf 2 adds a combined comparison-excerpt-brand test, which belongs in Leaf 1's contract/assembly tests or runs after Leaf 1).
   - **Outcome:** (a) Every newly observed citation requires a natural `publisher`, `topic-facts.ts` deletes its hostname fallback and halts `TOPIC_FACTS_INVALID` if a fact's source has no recorded publisher; (b) `comparison` pages join `TOPIC_PAGE_KINDS`, receive verified `topic_facts` in research/prep/verify, and `page-kind-comparison.md` splices `topic_facts[]` alongside provider records.
   - **Owned files:**
     - `.claude/skills/arch-discover-providers/schemas/pool-observations.schema.json`
     - `.claude/skills/arch-discover-providers/schemas/topic-facts.schema.json`
     - `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md`
     - `.claude/skills/arch-discover-providers/subroutines/finalize/topic-facts.md`
     - `.claude/skills/arch-discover-providers/scripts/topic-facts.ts`
     - `.claude/skills/arch-discover-providers/scripts/build-pools.ts` (only if tightening `publisher` copy; keep `citations.schema.json` optional)
     - `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-comparison.md`
     - `.claude/workspaces/seo/satellite-network/test/fixture-network/00-network/citations.json` (sync publishers from `pool-observations.json`) & `topic-facts-judgments.json` (add `site-2`'s 2 comparison pages)
     - `.claude/workflow/scripts/fixtures/pilot-trials/snapshot/` (one re-record under standing 3b)
     - Tests: `arch-discover-providers/test/topic-facts.test.ts`, `build-pools.test.ts`, `pool-parity.test.ts`, `topic-facts-snapshot.test.ts`; `write-satellite-content/test/prepare-briefs-live-plan.test.ts` (and a small comparison-with-topic-facts check).

*(If the operator/A prefers 1 report per leaf, split Leaf 2 into `required-citation-publishers` [#921] -> `comparison-topic-facts` [#925, `blocked-by: required-citation-publishers`], re-recording `pilot-trials/snapshot` once at the second leaf.)*

---

## 5. Pitfalls Over the Work's Lifetime & What Removes Each

1. **Breaking legacy recorded-network refreshes by requiring `publisher` in `citations.schema.json`:**
   - Pre-fix live consumer networks (`lily-oak`, `medspa-810`) hold frozen `citations.json` files with no `publisher`. `build-pools.ts` `runRecordedCheck` (`:1018`) validates frozen `citations.json` against `citations.schema.json` before refresh runs.
   - **Removal:** Require `publisher` in `pool-observations.schema.json` (gating every fresh build and every newly added citation on refresh), keep `citations.schema.json` `publisher` optional, and enforce non-empty publisher at `topic-facts.ts:469` (where legacy citations without `publisher` can supply `--capture --publisher <name>` without mutating frozen `citations.json`).
2. **Stale publisher-less `fixture-network/00-network/citations.json` masking or breaking `topic-facts.test.ts`:**
   - `fixture-network/00-network/citations.json` has 0/219 publishers while `pool-observations.json` has 219/219 (`T1`), and `topic-facts.test.ts:93` overwrites the freshly built `citations.json` with that stale file.
   - **Removal:** Regenerate `fixture-network/00-network/citations.json` with its 219 publishers from `pool-observations.json` (or remove the `:93` overwrite in `topic-facts.test.ts` and check `dilutor-fit.test.ts:59` + `run-fixture-network.ts` so every fixture `citations.json` carries publishers). Also check `build-pools.test.ts` and `pool-parity.test.ts` synthetic `citationEntry` literals (each has 3 `fetched_title` fixtures, only 1 `publisher`, `T1`) and add `publisher` to them.
3. **Naively reusing `runEntries(excerpt)` for `#922` (misses single-word and `®`-marked brands):**
   - `PROPER_NOUN_RUN` requires 2+ capitalized tokens and keeps interior `®,`, so `"Perlane®"`, `"Radiesse"`, `"Nd:YAG"`, `"Juvederm, Restylane"`, and `"Both Juvederm"` would still fail `unknownProperNoun`.
   - **Removal:** Strip `®™℠`, split runs on phrase punctuation, and extract non-sentence-initial (or marked/internal-cap) single capitalized tokens in one shared helper; test verbatim with the exact `#922` excerpt and `#925` titles.
4. **Leaking plain sentence-initial words from excerpts into the allowlist (weakening `unknownProperNoun` and drifting Summit seed briefs):**
   - Adding `"There"` or `"Falls"` from sentence starts weakens 2-word invented-name detection (`"Falls Clinic"`) and mutates `client-voice-spine`'s Summit seed brief (`"Falls are a threat..."`).
   - **Removal:** Skip single plain Title-case words at sentence start (after `^` or `[.!?]\s+`) unless they carry trademark marks or internal caps/digits/colons (`Juvederm®`, `Nd:YAG`, `GLP-1`). Pin with a negative test (`"Falls Clinic"` still fails).
5. **Breaking `runEntries` / `"GLP-1, IV"` in `sourcedProperNouns`:**
   - `content-weaver-contract.test.ts:1162-1168` requires `"GLP-1, IV"` (with interior comma) to pass verbatim from a ranking label.
   - **Removal:** Keep `runEntries` unchanged for `sourcedProperNouns` and `dilutor.title`; implement the punctuation-splitting + single-brand extractor as a dedicated `excerptProperNouns` helper called alongside `runEntries`.
6. **Restating the fact-source rule in `page-kind-comparison.md`:**
   - `write-satellite-content/test/topic-fact-docs.test.ts:51-62` scans every `subroutines/targeted/page-kind-*.md` and fails if `/facts? come only from/i` appears anywhere outside `kit/quickref.md`.
   - **Removal:** Reference `topic_facts[]` in `page-kind-comparison.md` as an input and comparison duty only; rely on `quickref.md` for the fact-source rule and run `topic-fact-docs.test.ts`.
7. **`pilot-trials/snapshot` stale across 6+ test suites after #925:**
   - `topic-facts-snapshot.test.ts`, `satellite-trial.test.ts`, `satellite-trial-ledger.test.ts`, `write-satellite-publish-cadence/test/run-real-inputs.ts`, `arch-discover-providers/test/about-titles-stage.ts` & `topic-ownership-check.test.ts`, and `arch-plan-satellite-network/test/*.test.ts` all read `pilot-trials/snapshot` (`T1`).
   - **Removal:** Re-record `pilot-trials/snapshot` through `run-satellite-live-replay.ts trial --record-snapshot` (preserving `manifest.json` sha256 integrity) and run all snapshot consumers in the leaf's verification command. Note also `topic-facts-snapshot.test.ts:48-61` currently expects the pre-replan snapshot to print `STALE pages` before refreezing; a fresh `--pages plan` re-record will print `OK <n> pages` directly, so update that test's obsolete pre-replan assertion in the same leaf.
8. **Editing `kit/quickref.md` unnecessarily:**
   - Changing `quickref.md` invalidates both `client-voice-spine/satellite-write/recording/` and `review/satellite/`.
   - **Removal:** Do not edit `quickref.md` — `proper_noun_allowlist` and `topic_facts`/`topic_bindings` are already stated generically at `quickref.md:35,39`.
