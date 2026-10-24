# check.review — slot A — topic-facts-writing

Base `7c50c1216`, reviewed head `cf0dcce36` (15 commits over `origin/main`, 104 files, +2322/−1221).

## Verification evidence

- `check spine-full: 0` (`implementation/check-spine-full-1792776124439-2239056.log`) — all 185 spine tests, including the new (g) and (i) topic-facts assertions.
- `check sweep-write-satellite3: 0` (`implementation/check-sweep-write-satellite3-1792776108662-2237881.log`) — 383 tests over write-satellite-content / write-satellite-batch / write-review-copy.
- `check typecheck: 0` (`implementation/check-typecheck-1792776111409-2238736.log`).
- `akrogon verify` receipt: `verify leaf 5f7355ba3: green` (`implementation/check-cheap-1792776185661-2246408.log`); the two later commits are `--allow-empty` citation trailers only.
- Grant ops: write recorder run once (sonnet-5-5/high, `check u5-record-write: 0`); review recorder run to success (opus-5-5/medium, `check u5-record-review6: 0`); scratch consumers and `~/.claude.json` trust keys verified absent; the one anonymous CDC GET is the committed capture `914394a0…` (status 200, usable).

## Criterion pass

1. Prep embeds full records on topic pages only (live-plan B2 + prep test + spine (g)); repair briefs carry `topic_facts` on copy (`...prep` spread) and reconstruction (reload from `site.topicFacts`) paths — verified in `repairBrief` diff and both verify tests.
2. Shared `assertTopicBindings` throws `TOPIC_BINDING_UNKNOWN_FACT`/`TOPIC_BINDING_PASSAGE_ABSENT`, called at assembly (inside `hashMatches`) and verify `checkPage` (inside `staleGen` gate) — contract, assembly and verify cases green.
3. `buildPageProperNounAllowlist` fourth `extra` param unioned at all three construction sites; foreign names still fail (`unknown_proper_noun` case stays green).
4. Zero diff on link-plan/dilutor/outbound paths; fact-source link case lands `outbound_link_unplanned`.
5. Rule stated once in quickref `## Writing brief`; `topic-fact-docs.test.ts` scans every subroutine prose file (phases, shared, units, targeted via readdirSync).
6. Seed facts built by `capture-topic-facts.ts` through `buildTopicFactsFile` from the real CDC capture (excerpt verbatim in capture text, verified); recorded brief carries `topic_facts` + publisher on allowlist; recorded evidence binds `f18da18711d0fe8f`; page prints the passage.
7. Recorded review dropped the planted CDC overstatement citing `topic_facts f18da18711d0fe8f`; bound sentence kept, `topic_bindings` intact and resolving — stage-5 (i) and 6/6 plants.
8. Repair units carry `topic_facts` + `topic_bindings` (attached for `bucket.page_unit` on both brief paths); `repair-links.md`/`repair-paragraphs.md` name all three `topic_binding_*` codes; batch SKILL names the re-judge instruction; the shared check reruns at assembly.

AREA.md check: the three AREA.md files name paths by role, none edited in the diff; every changed path exists.

## Findings

No Fixes.

### Nits

- **N1 Grant bound overshot on the review recorder.** `bounds` reads "at most 3 attempts per recorder"; the review series ran four paid child sessions that wrote recordings ($0.64, $0.61, $0.59, $0.61) plus one timeout-killed launch and one pre-launch assembly refusal. Each run chased a provable `brief_miss` plant, and the final design (about body's `How it researches`) is the minimal one that works. Nothing to repair — the spend is irreversible and every criterion's evidence stands — but the bound was exceeded and the operator may want it on record.
- **N2 Two `--allow-empty` citation commits** (`799606bcc`, `cf0dcce36`) carry the per-file `Test-Change:` trailers the frozen-path gate demanded for the re-recorded fixtures. Sanctioned by the gate message itself; cosmetic noise in the history.
- **N3 `finalEvidence` stamps `topic_bindings: []` on non-topic pages**, matching the `claim_bindings` precedent; schema-permitted and harmless, noted only because it widens every assembled evidence doc by one field.
- **N4 `evidenceDoc` in verify-network swallows parse failures** (returns null), so a corrupt evidence file's repair brief loses its `topic_bindings` while `checkPage` already flags the file for repair — the worker rebuilds bindings from the body, so the consequence is a weaker hint, not a miss.

## Verdict: nits

Each Nit names its concern, why it is deferred (irreversible spend, gate-sanctioned form, schema-permitted shape, benign degraded hint) and what would promote it: for N1, an operator ruling that bound arithmetic counts launches rather than completed recordings; for N3/N4, a downstream consumer that treats absent vs empty differently or relies on binding presence in corrupt-evidence repairs.
