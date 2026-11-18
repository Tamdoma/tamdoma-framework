# Plan: publisher-natural-names

Base: 7aa04d702ba1 (`AKROGON_BASE`). Serial-solo: one unit, no workers. No grants, no env (`akrogon status` prints no `Missing:` lines), no paid calls.

## Surface findings

- F1 The publisher chain already exists at base: `build-pools.ts` writes `publisher` into `citations.json` (line ~634), `citations.schema.json` has the optional field, `search-pools-citations.md` lists optional `publisher` on the citation entry, `_shared/scripts/site-draws.ts readPlanCitations` carries it, `topic-facts.ts` resolves `citation?.publisher ?? capture.publisher ?? hostname`, `prepare-briefs.ts` reads it and `page-brief.ts` feeds fact publishers plus dilutor-matched citation publishers into `proper_noun_allowlist`, `unknownProperNoun` keeps blocking unlisted names.
- F2 The only code change left is `CAPTURE_MIN_CHARS` in `topic-facts.ts` (`usable` at line ~229) plus its doc text, and V10's error-page-token print for the capture model.
- F3 `usable` is consumed only by `topic-facts.ts` (preview listing + freeze guards). No other reader.
- F4 `prepare-briefs.test.ts` fixture `page-brief-baseline-fixture.ts` already seeds `topic-facts.json` with fact publisher 'Fact Publisher' and `citations.json` with dilutor publisher 'Fixture Publisher'; the byte baseline prove the allowlist union. The new test adds the #635 `unknownProperNoun` verdicts.
- F5 Fixture capture records under `fixture-network/00-network/captures/` are read but never rewritten by `buildCaptureRecord`; no test asserts their stored `usable` flag.
- F6 Model-facing input change, named not re-recorded (standing design): `topic-facts --preview` output (`captures[]` entries) feeds the recorded `finalize/topic-facts` research session in the homepage-chain recordings; this leaf changes `usable` verdicts and adds `error_page_tokens` to it. `usable`/`chars` on capture records likewise feed that session's reads. Report must name this input change.

## Decisions

- D1 `usable` becomes `status` 2xx AND normalized `text.length > 0`. `CAPTURE_MIN_CHARS` and its export are deleted (V10 P17: the 2000-char floor has no source). `chars` still records and prints. The `> 0` clause is not a count check: it keeps non-text bodies (PDF/images write empty text) unusable, the protection the floor was proxying for. Excerpt-in-capture stays the real gate on short junk.
- D2 Publisher resolution is unchanged: `citation?.publisher ?? capture.publisher ?? new URL(capture.final_url).hostname`. The hostname tail stays because `TopicFact.publisher` is schema-required and a fact from an unnamed targeted-search source still needs a stored value; #635's defect was the name never reaching this chain, not the fallback itself.
- D3 V10's token line lands in `--preview`: each `captures[]` entry gains `error_page_tokens`, the `ERROR_PAGE_TOKENS` substrings found in the record's normalized text (error-page tokens only, per the V10 corr line; bot-check tokens are not named for printing). `ERROR_PAGE_TOKENS` becomes an export in `build-pools.ts`; `topic-facts.ts` imports it instead of duplicating the list. Evidence only, never a threshold.
- D4 Doc edits: `subroutines/finalize/topic-facts.md` (three floor sentences → usable definition + printed tokens evidence), `SKILL.md` `captures/` line (name what `usable` means), `topic-facts.ts` comments (floor comment at ~224, PDF comment at ~557). `search-pools-citations.md`, `citations.schema.json`, `build-pools.ts` publisher line and `page-brief.ts` need no change (F1).
- D5 Test surgery: the old C2 floor test is deleted as a proxy (the floor itself is the removed check); the kept guards it was proxying for each get their own case (2xx refusal, PDF unusable, excerpt-absent halt, preview prints).
- D6 No schema or frozen-record change: `publisher` stays optional in citations and required in facts; records frozen before this leaf keep stored values until their next freeze (report note, brief criterion 1 tail).

## Read-first

- `.claude/skills/arch-discover-providers/scripts/topic-facts.ts` (buildCaptureRecord, preview writer, freeze publisher line)
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` (ERROR_PAGE_TOKENS ~166, publisher write ~634)
- `.claude/skills/arch-discover-providers/test/topic-facts.test.ts` (fixture spine, runFacts/writeCapture/defaultJudgments helpers)
- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` + `test/page-brief-baseline-fixture.ts` (makeRepo/writeBaselineNetwork/runPrep, guide-01 brief)
- `.claude/skills/write-satellite-content/scripts/page-brief.ts` (allowlist inputs)
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (buildPageProperNounAllowlist, unknownProperNoun)
- `.claude/skills/arch-discover-providers/subroutines/finalize/topic-facts.md`, `SKILL.md` (floor text)

## Needed interfaces (all existing)

`buildCaptureRecord`, `runFacts(main)` helpers in test; `writeBaselineNetwork`/`runPrep`/`unknownProperNoun` in prepare-briefs test. New export: `ERROR_PAGE_TOKENS` from `build-pools.ts`.

## Checklist (one unit, serial-solo)

U1 — implementation:
- `.claude/skills/arch-discover-providers/scripts/topic-facts.ts`: remove `CAPTURE_MIN_CHARS`; `usable` per D1; preview `error_page_tokens` per D3; comments per D4.
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts`: export `ERROR_PAGE_TOKENS` (one-word edit).
- `.claude/skills/arch-discover-providers/subroutines/finalize/topic-facts.md`: floor text → usable def + tokens evidence + `--publisher` line.
- `.claude/skills/arch-discover-providers/SKILL.md`: `captures/` line names the usable rule.
- Criterion 2.

Tests (this pass, committed before product code):
- `.claude/skills/arch-discover-providers/test/topic-facts.test.ts`: replace C2 floor test with the criterion-2 cases; add precedence and token cases.
- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`: add the #635 Cleveland Clinic prep + unknownProperNoun case.

Docs affected (one line each): `subroutines/finalize/topic-facts.md`, `arch-discover-providers/SKILL.md`. No agent docs affected.

## Recorded verification (this pass)

All runs through `akrogon run-check`; logs under `implementation/check-*`.

- `check plan-c2-topic-facts` (final code): 9 pass 0 fail — `check-plan-c2-topic-facts-1794936914126-2025452.log`
- `check plan-c1-briefs` (final code): 62 pass 0 fail — `check-plan-c1-briefs-1794936986857-2055315.log`
- Intended red, floor restored (`>=2000`): C2 '2xx capture with text is usable at any size' fails `Expected: true / Received: false`; precedence and C5 freezes halt `capture for ... is unusable` on the seeded 1.9k capture — `check-plan-c2-red-floor2-1794936954290-2039539.log`
- Intended red, tokens line removed: `--preview` test fails `error_page_tokens` absent — `check-plan-c2-red-tokens-1794936962596-2049308.log`
- Temp break `usable` without `status < 300`: the 404 record reads `usable: true`, C2 case fails — `check-plan-c2-red-status-1794936968699-2053028.log`
- Temp break `usable` without `text.length > 0`: PDF test fails `a PDF is not readable source text and must be unusable` — `check-plan-c2-red-text-1794936972572-2053767.log`
- Temp break dropping `citation?.publisher`: precedence test fails `Expected: "Citation House" / Received: "Capture House"` — `check-plan-c1-red-precedence-1794936976882-2054778.log`
- Temp break dropping `fact.publisher` map in page-brief.ts: new case fails `Expected to contain: "Cleveland Clinic"`, plus two existing covers fail ('topic-page briefs carry their full fact records and publishers', byte baseline) — `check-plan-c1-briefs-1794936982289-2055009.log`
- `check plan-typecheck` (`bun run skills:typecheck`): 0 — `check-plan-typecheck-1794936998068-2055869.log`
- `check plan-adjacent-tests` (topic-facts-snapshot, build-pools, pool-parity): 66 pass 0 fail — `check-plan-adjacent-tests-1794937008535-2056039.log`

The product-code edits are left uncommitted in the worktree for the implement pass; the test commit carries only the two test files.

## Criterion proofs, condition traces and red evidence

C1 (citation publisher carried → brief allowlist → unknownProperNoun pass/fail; frozen values keep):
- Proof: `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` (new case: baseline network, fact publisher overwritten to 'Cleveland Clinic', prep run, allowlist contains 'Cleveland Clinic' + 'Fixture Publisher', `unknownProperNoun` passes the name and returns 'Invented Health Group'). Size: minutes. Rerun trigger: any edit to page-brief.ts, prepare-briefs.ts, content-weaver-contract.ts, site-draws.ts.
- Companion: `topic-facts.test.ts` precedence case (citation publisher wins over capture publisher; hostname is last resort for a targeted source with no recorded name).
- Traceable conditions: (a) fact.publisher reaches the allowlist — temp break: drop `fact.publisher` map in page-brief.ts → red case: the Cleveland assertions; (b) citation publisher precedes capture publisher — temp break: drop `citation?.publisher ??` in topic-facts.ts → red case: precedence case expects 'Citation House' gets 'Capture House'; (c) absent names still fail — same case asserts 'Invented Health Group' verdict, no break needed (kept guard); (d) frozen records keep stored values — no write path touches frozen files; traced: freeze is the only writer and it writes a new artifact, no back-edit exists.
- Base state: mechanism green at base (F1/F4); the criterion-1 new cases are shown red only via the temp breaks (a)/(b).

C2 (2xx short capture supplies fact; absent excerpt halts; length prints):
- Proof: `bun test ./.claude/skills/arch-discover-providers/test/topic-facts.test.ts`. Size: minutes. Rerun trigger: any edit to topic-facts.ts or capture record shape.
- New cases, base-red at AKROGON_BASE (floor still applied): short 2xx capture `usable: true`, `chars` = normalized length < 2000, preview lists `usable/chars`, freeze stores a fact on it carrying the capture publisher; absent excerpt on the same capture halts `TOPIC_FACTS_EXCERPT_ABSENT` writing nothing; 404 record `usable: false`; `--preview` prints `error_page_tokens` ('not found' present, `[]` for clean).
- Traceable conditions: (a) 2xx still required — temp break `usable: status >= 200` alone would keep 404 false; the reachable break is dropping `status < 300` → temp `usable: status >= 200 && text.length > 0` → red case: the 404 assertion; (b) non-empty text required — temp `usable` = 2xx only → red case: existing PDF test ('a PDF is not readable source text and must be unusable'); (c) excerpt must occur — red at base is impossible for a kept guard, its refusal case is in the same test (TOPIC_FACTS_EXCERPT_ABSENT, fail-shaped); (d) length prints — `chars` assertion same test.
- Deleted floor assertions: judged proxies (D5); each kept guard it covered is re-cased above.

## Grant lines / blockers

No grants, no paid or live operations, no env names. No blockers.

## Commit order

1. Test commit (this pass): both test files, `Test-Change` trailer on each.
2. Implement pass: U1.
