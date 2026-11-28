# Final-shape check B: satellite-sourced-names

Tiers: [ran] = command run this session, [read] = read on main, [inferred].
Paths are under `.claude/` unless they start with `issues/`. Four problems, no pick reversed.

## P1 F3 omits the fixture network's own comparison pages (implementer must guess, and the "no writer re-record" scope is unchecked)

- [ran] `workspaces/seo/satellite-network/test/fixture-network/` draws two comparison pages: committed briefs `sites/site-2/04-content/briefs/acoustic-vs-infrared-leak-detection.json` and `standard-vs-high-efficiency-heaters.json`. Its `00-network/topic-facts-judgments.json` judges 40 pages and none is a comparison page by the current kind list.
- [inferred] Once `comparison` joins `TOPIC_PAGE_KINDS`, every real freeze over this fixture halts `TOPIC_FACTS_UNCOVERED` (`skills/arch-discover-providers/scripts/topic-facts.ts:438-447`) until the leaf hand-adds two judgments and their captures. Standing design allows hand-written fixture inputs. The shape names only the pilot snapshot.
- [inferred] After that, those two committed briefs gain `topic_facts` at prep (`skills/write-satellite-content/scripts/page-brief.ts:138`). Any byte baseline or writer recording bound to site-2's comparison briefs moves. The shape's F4 line says the research leaf's only paid call is the snapshot re-record. That holds only if no writer recording replays those two briefs. Not checked by me. 99 test and script files name `fixture-network` [ran grep], so the plan needs to list which ones freeze or prep it.
- The three client-voice-spine trees draw no comparison pages [ran], so C's "no re-record" claim for F2 is not touched by this.
- Fix: add to F3 "fixture-network gets hand-written comparison judgments and captures; the plan lists the baselines and recordings that read site-2's two comparison briefs".

## P2 F2 skip rule leaves three guesses

"skipping plain Title-case sentence-initial words" does not say:

- What starts a sentence. An excerpt is a verbatim span and may begin mid-sentence (`skills/arch-discover-providers/subroutines/finalize/topic-facts.md` "The excerpt rule"). Is the excerpt's first token always treated as sentence-initial?
- Whether the split on `, ; ( ) [ ]` creates new "initial" positions. "including Juvederm®, Restylane®" splits into segments whose first tokens are the brands. If a segment's first token counts as initial, the #922 case itself is skipped.
- Whether the skip applies to the first token of a multi-word run, or only to single tokens. "The American Academy of Dermatology" should yield "American Academy" and must not yield "The".
- Fix: state it as "a token is skipped only when it follows the excerpt start or `. ! ?`, is plain Title-case, and the skip drops that one token, never the run after it". The #922 excerpt and "A fixture fact excerpt." (`skills/write-satellite-content/test/page-brief-baseline-fixture.ts:244`, which must add nothing for the byte baseline to hold [ran]) are the two cases that pin it.

## P3 F2 "in place of `extra`" hits callers the shape does not name

- [ran] `buildPageProperNounAllowlist` has a fourth production caller, `skills/write-satellite-content/scripts/home-display.ts:75`, passing `[]`. Tests pass publisher strings as `extra` at `skills/write-satellite-content/test/content-weaver-contract.test.ts:1067,1071` and a third reads it at `test/prepare-briefs-live-plan.test.ts:248`.
- Not a break. The shape lists three call sites, and an implementer changing the parameter type meets five more. Name `home-display.ts` and say the two `extra` string tests are rewritten to fact records, not deleted (they pin the #635 publisher behavior).
- [read] `skills/write-satellite-content/scripts/assemble-page.ts:359-364` also spreads `topicPublishers` a second time outside the builder. That duplicate goes with this change. Say so, or it stays as a fourth home.

## P4 F1 dropped C's synthetic citation literals

- map-merged F1 "Fixture repair" named `build-pools.test.ts` and `pool-parity.test.ts` citation literals that lack `publisher`. The final shape keeps only the `citations.json` fixture line. With `publisher` required in `pool-observations.schema.json`, those literals halt `POOLS_SCHEMA_INVALID`. [read] `skills/arch-discover-providers/test/build-pools.test.ts:45` types the literal with `publisher?`. The other `test/fixtures/observations-*.json` files were not counted by any seat.
- Fix: restore the line and add "every `test/fixtures/observations-*.json` citation".
