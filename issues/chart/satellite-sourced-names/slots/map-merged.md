# Map merged: satellite-sourced-names

Sources: map-A.md, map-B.md, map-C.md (blind). The map briefs asked the fork questions, so these returns are also each seat's blind fork notes. Tags name the seats whose own lines agree.

## Reports on main
- #921 still true (A,B,C): `topic-facts.ts` buildTopicFactsFile falls back `citation?.publisher ?? capture.publisher ?? hostname`; `publisher` is optional in `pool-observations.schema.json` citationEntry, `citations.schema.json` and `search-pools-citations.md` citations line (B,C).
- #635's proof missed it (A,B,C): its criterion covered only a citation that names a publisher; `test/topic-facts.test.ts` pins the hostname fallback as wanted (B,C); the #635 test hand-set the publisher in topic-facts.json (C); the one recorded research session filled the field by chance, 219/219 (B); fixture `fixture-network/00-network/citations.json` has 0/219 publishers while its `pool-observations.json` has 219/219 and `topic-facts.test.ts` copies the stale file over the built one (C).
- #922 still true (A,B,C): `buildPageProperNounAllowlist` reads no excerpt text; three call sites map `fact.publisher` separately: `page-brief.ts`, `assemble-page.ts`, `verify-network.ts` (B,C). `PROPER_NOUN_RUN` flags 2+ capitalized tokens and a comma does not break a run (A,B,C). Link stripping is not a cause: facts are stated in prose (B).
- #925 still true (A,B,C). Comparison records are product, method or treatment comparisons in the framework's own seed data (`arch-differentiate-satellite-anatomy/data/page-records/hvac.json`, 8/8) and fixture network (8/8) (C) and the pilot recording (9/9) (B). Downstream prep, assembly, verify and review already handle `topic_facts` on any page kind (B,C). Why #380 missed it: its kind list was copied from two site types (B,C).
- Shared cause (A,B,C): not one cause. #922 is the allowlist builder; #921 is research output; #925 is the fact kind list.

## Fork F1 publisher source (#921)
- O1 (B,C) required `publisher` on citation entries in `pool-observations.schema.json` and the research instruction ("the organization's name as the page prints it, never a host"); keep `citations.schema.json` optional so frozen files on recorded networks still load; keep `--publisher` on targeted-search captures; delete the hostname tail; a fact with neither name halts `TOPIC_FACTS_INVALID` naming the URL and the remedy. One home per source; feeds both topic facts and dilutor publishers (`content-weaver-contract.ts` dilutor citation publisher read). Cost: an old network halts at its next topic-facts refreeze until re-captured with `--publisher` (consumer work, 4a).
- O2 (A) required `publisher` on each judged fact; delete citation and capture publisher reads. Rejected by B,C: dilutor publishers still read `citation.publisher`, so one source gets two name fields; changes the judgments shape in committed fixtures.
- O3 derive from capture or probe title (A,B,C reject): a script cannot pick the publisher segment; standing design.
- O4 hostname-shape check on the value (B,C reject): no one-right-answer source; the silent fallback is the defect.
- Deletion candidate (B): `readCitationPublishers` if `FitInput.citations` already keeps `publisher` (`_shared/scripts/site-draws.ts`); plan checks.
- Fixture repair (C): regenerate the stale `citations.json` fixture or drop the overwrite in `topic-facts.test.ts`; add `publisher` to synthetic citation literals in `build-pools.test.ts` and `pool-parity.test.ts`.

## Fork F2 excerpt names (#922)
- O1 (C) one helper `excerptProperNouns` beside `runEntries`: strip `®™℠`, split runs on `, ; ( ) [ ]`, take multi-word runs plus single capitalized tokens, skipping plain Title-case sentence-initial words (keep marked or internal-cap tokens like `Nd:YAG`, `GLP-1`). Builder takes the page's facts; all three call sites pass facts. Summit seed's excerpt ("Falls are ...") adds nothing, so client-voice-spine briefs stay byte-identical (no re-record).
- O2 (A) every capitalized token with marks stripped. Same as O1 without the sentence-initial skip. Cost (C): "There"/"Falls" enter the allowlist, "Falls Clinic" passes, Summit brief drifts.
- O3 (B) `runEntries(excerpt)` unchanged plus mark strip inside `unknownProperNouns` for body and entries. Cost (A,C): reordered lists ("Restylane, Juvederm") and "Both Juvederm" still fail; B accepts the writer rewording.
- Rejected (A,B,C): delete `unknownProperNoun` (kept under framework-proxy-gates 3a; the defect is its missing input). Rejected (C): model-recorded `entities` field (schema and re-record).
- Keep `runEntries` unchanged for provider claims (C: `"GLP-1, IV"` test).
- Title entities: C would also run the clean-token rule on `extractPageSubjectEntities(title)`. A, B: not asked by the reports.

## Fork F3 comparison facts (#925)
- O1 (B,C) add `comparison` to `TOPIC_PAGE_KINDS`, `topic-facts.schema.json` page_kind enum (C) and finalize/topic-facts.md Purpose. Cost: each comparison page needs one answering excerpt or freeze halts `TOPIC_FACTS_UNCOVERED` (designed halt, more research reads per review site).
- O2 (A) research instruction: comparison records compare providers only. Rejected (B,C): the framework's own seeds are product comparisons; a script cannot check it; makes comparison a clone of `topn_list`.
- O3 both (all reject).
- Template: C adds `topic_facts[]` to `page-kind-comparison.md` inputs plus one duty (no recording replays that file; must not restate "facts come only from", `topic-fact-docs.test.ts`). B: change only if the plan's writer run ignores facts.

## Fork F4 split
- O1 (B,C) two leaves: research-sourced-facts (#921, #925: same files `topic-facts.ts`, finalize/topic-facts.md, tests, and one shared pilot-trials snapshot re-record under 3b) and excerpt-allowlist-names (#922, writer scripts, no re-record). No blocked-by.
- O2 (A) three leaves. Cost (B,C): two edits of the same files and two re-records of one snapshot, or an order that exists only for the recording.

## Proof
- #921: build-pools test (citation without publisher halts `POOLS_SCHEMA_INVALID`), topic-facts test (no name halts naming the URL, fail-first replacing the hostname assertion), recorded-network check still accepts a legacy citations.json (B,C).
- #922: content-weaver-contract tests with the #922 excerpt: plain, marked, reordered and "Both Juvederm" pass; "Invented Health Group" and "Falls Clinic" fail; prep, assembly and verify accept the page (B,C). client-voice-spine replay stays green (C).
- #925: topic-facts preview lists comparison pages and halts uncovered; `prepare-briefs-live-plan.test.ts` shows comparison briefs carry facts (C).
- Recorded text: `search-pools-citations.md` and finalize/topic-facts.md feed `.claude/workflow/scripts/fixtures/pilot-trials/snapshot/`; re-record once with `bun .claude/workflow/scripts/run-satellite-live-replay.ts trial --record-snapshot` under the standing 3b answer; `topic-facts-snapshot.test.ts` needs the two comparison pages judged (B,C). `kit/quickref.md` untouched (C); B would add one clause to it (writer recordings).
- No external operation besides the paid re-record (A,B,C).

## Pitfalls
- R1 field goes optional again: schema `required` plus freeze halt (B,C).
- R2 a recording passes by chance: deterministic no-name halt test (B).
- R3 old networks halt at refreeze: halt names the `--publisher` re-capture; consumer work (B,C).
- R4 the model writes a host into the field: residual, accepted; instruction names examples (B,C).
- R5 three allowlist call sites drift: one helper (B,C).
- R6 sentence-initial words leak: skip rule plus "Falls Clinic" negative case (C).
- R7 snapshot stale across its consumers after #925: one re-record, run every snapshot consumer (C lists them); `topic-facts-snapshot.test.ts` pre-replan `STALE pages` assertion changes (C).
- R8 overlap with `issues/open/satellite-repair-loop/republish-refresh-ideas/`: B says it names `content-weaver-contract.ts`, `prepare-briefs.ts`, `quickref.md`; C says it only reuses `pageBodySha256` and excludes these writes. No owned-file overlap if quickref stays untouched.

## Where seats differ
- F1: A alone on the judged-fact home.
- F2: sentence-initial skip (C) vs all tokens (A) vs runEntries (B); title entities (C only).
- F3: A alone on instruction-only; template line C yes, B conditional.
- F4: A alone on three leaves.
- quickref clause: B yes, C no.
