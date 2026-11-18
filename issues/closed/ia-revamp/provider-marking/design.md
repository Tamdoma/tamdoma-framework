# Design: provider-marking

## Binding decisions, verbatim

The merged keyword-intent-geo design (`issues/open/ia-revamp/keyword-intent-geo/design.md`) stays binding for everything this fork does not change. (A)

### From forks/provider-marking.md (whole fork, verbatim, headings two levels down) (A)


Opened 2026-11-16 by door t1xr from watch t1xw relay; operator words verified in t1xw transcript (ecd93fe8-...jsonl 20:28Z), verbatim:
- "o2, send it back to c-framework, tell it to chart it out on autopilot, and then tell it to send the nudge back to you. We won't stop the competition-read-skill, let it go, it's been too long. I just want to make sure it works."
- "in fact, I want you to change the testing, and redo it. This is not good."
- "But only for local businesses."
- Earlier (20:26Z): "Why is it searching for these things in tests again. Didn't we change what it will do (only search commercial types of queries)?"
O2 as relayed: tighten local provider marking in arch-research-keywords so only terms carrying a hiring word (exterminator, company, service, near me, and similar) count as provider-seeking; Buffalo rats would pick "rat exterminator" (20) over "pest control for rats" (50, Google shows the county health department first).

Mode: autopilot. Door decides with B, C, D (D weighted); operator-only items (paid calls beyond grants, grants) are asked.

#### Facts
- Marking is model judgment in `.claude/skills/arch-research-keywords/subroutines/mapping/group-terms.md` (Local route bullet, example marks "ant control"). `check-groups.ts` checks only membership. Head rule `keyword-research.ts:657-658`: provider terms plus city phrase, highest volume first.
- Recorded Buffalo heads (`.claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/phrases.yaml`): bed bug control, pest and rodent control near me, carpenter ant control, wasp nest disposal, mouse pest control, "mosquito mosquito control", pest control for rats, exterminator and fleas, pest control for ticks in house, best backyard mosquito control, bald faced hornet nest removal, best exterminator for mice, among others. groups.yaml marks broad sets (bed-bugs: 38 terms incl. "bed bug heat treatment", "bed bug removal").
- National and e-commerce mark nothing (unchanged, recorded).
- competition-read-skill (implement, seat t1xv) reads one Google page per head term; its current Buffalo capture finishes on old terms (door decision, operator "let it go"); saved reads are reused when query and place are unchanged.
- keyword-intent-geo merged (main d35f2003ad). A defect in merged work goes in a new leaf.

#### Questions
- Q1 Rule: what counts as provider-seeking on the local route, and where does the rule live (group-terms.md text and example only; plus a check; plus a settings word list)? Handle odd heads seen above (duplicated words, "best", "and fleas", "in house").
- Q2 Tests: what re-records (Buffalo keyword run: 1 model run, DataForSEO answers saved so about $0) and what proves the fix (a criterion that every Buffalo head carries a hiring word or is the city phrase? judged how, given function over form)?
- Q3 Leaves: new leaf in issues/open/ia-revamp; competition-read-skill amendment (blocked-by the new leaf for its final Buffalo capture; redo capture and tests on corrected heads); effect on ia-skill-revamp and serp-wireframing fixtures.
- Q4 Grants: model runs and DataForSEO for the re-record; Google loads for competition's redo (grants[1] 1200 loads).

#### Maps (B, C, D) and door picks (autopilot, D weighted)
slots/provider-marking-{B,C,D}.md.
- PM1 Rule lives in group-terms.md text and example only; no settings word list and no word check in check-groups.ts (B, D; C wanted a word floor: rejected, a regex fails trade job names like "wasp removal" used in ia-spine.test.ts:905 and is pest-specific). A marked local term passes four model-judged tests (D): T1 names a provider of this trade, or "company", "service", "near me" (a trade's own job name counts with "service" or "near me"); T2 names the whole service, no subtype or wider trade; T3 no extra word (best, cheap, 24 hour, a place in the home or yard); T4 normal words in normal order, none repeated. Failing terms stay in the group with their volume. The example drops "ant control" and shows one rejected term per test, with non-pest examples (B).
- PM2 Tie order: localHeadTerm's last tie-break moves from text order to the model's provider-list order; the model lists provider terms best-first (C, D F2: text order picks "exterminators near me for rats" over "rat exterminator" at 20). Record phrase / no-city tie-breaks stay before it.
- PM3 City phrase fallback (`city_only`) stays as taken; a service with no passing term gets the city phrase (D F4). B's "judge the city phrase too" not taken: it reopens the taken no-service-skipped rule.
- PM4 Tests: re-record the Buffalo keyword run only (saved answers seeded, DataForSEO $0); national and e-commerce untouched, FX/README.md:41 gains the local-only exception (D). Proof is judged, not matched: check slot B records a verdict per Buffalo head against T1-T4, any fail goes back to text; unit case for PM2 tie order; the existing marked-or-city assertion stays (ia-spine.test.ts:846). No exact head list.
- PM5 Leaves: new leaf issues/open/ia-revamp/provider-marking. competition-read-skill: blocked-by provider-marking for its final Buffalo capture; its in-flight capture finishes (operator); the redo reads only heads whose query changed; old-term reads kept as superseded fixture; no grant change (at most 66 loads of 1200). ia-skill-revamp and serp-wireframing: no change (they record later on corrected heads).
- PM6 Grants (operator): provider-marking needs recorded keyword runs (bound 3, about $0.86 each) and a DataForSEO ceiling ($1.00, expected $0). Asked at handoff.

### Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the grouping instruction changes, so the Buffalo skill run is recorded again once under the grant from seeded saved answers ($0 DataForSEO). The marks are model judgment, so the proof is a judged per-head verdict by the check slot (function over form), not a word match. The tie order is a script, proven on hand-written inputs. National and e-commerce plans and candidate lists do not change, so their replay passes without a re-record. (A)

## Leaf architecture

Owned: `.claude/skills/arch-research-keywords/subroutines/mapping/group-terms.md` (Grouping rules "Local route" bullet :28 and the Local example :31-41), `localHeadTerm` in `.claude/skills/arch-research-keywords/scripts/keyword-research.ts` (:657-670), `.claude/hooks/tests/fixtures/ia-spine/README.md` (re-record rule, :41), the re-recorded `.claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/**` and a stage 2 unit case in `.claude/hooks/tests/ia-spine.test.ts`. No new script, route, subroutine, setting or check: `check-groups.ts` and `checkGroups` (:605-633) keep checking membership only. (A,B,D)

Rules:
- `group-terms.md` Local route bullet: keeps "`provider` is required, and `{}` is allowed", "Every marked term sits in that service's own group", "A service may have none" and "never add them here". It states T1-T4 (PM1), says a failing term stays in its group with its volume, says the model takes the trade's provider words from the business records, and asks for each service's provider terms best-first. The example marks no "ant control" and lists one rejected term per test, from trades other than pest control (B). (A,B,D)
- `localHeadTerm` (:657-670): the sort is volume, then not naming the office city (`hasWord`), then position in `marked`; the city phrase, which is not in `marked`, sorts after every listed term. Today the last key is `compareText` (:667). The all-null branch (:669-670) is unchanged. The function comment (:657-658) says "then provider-list order". (C,D)
- The hub head (`hubHead`, :771-776) uses the same tie order as `localHeadTerm`: volume, then the provider-list order in place of `compareText` (PM7). (A)
- `README.md`:41: a change limited to the local route's `provider` rule in `group-terms.md` re-records only the Buffalo case, because the national and e-commerce runs write no `provider` map and their plans and candidate lists, which the replay checks, do not change. (D)

Consumers relying on changed state: competition-read-skill reads one Google page per head term, and its final Buffalo capture waits for this leaf (PM5, its own amendment). ia-skill-revamp and the serp-wireframing leaves have no recorded fixtures yet and record later on the corrected heads; no line changes there (PM5). (A,C,D)

Spine: `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts` (runs in `hooks:selftest` under `hooks:verify`); this leaf re-records the Buffalo phrases stage with `bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-phrases.ts --case buffalo`, which seeds `phrases/buffalo/answers/` into the run folder so DataForSEO reuses them at $0 (`capture-phrases.ts`:18-20). (A)

Runs: Buffalo, one recorded skill run expected, two more for a text fix after the check slot's review, inside the 3-run grant; the last Buffalo recording cost about $0.86 of model use (`phrases/buffalo/meta.json`). DataForSEO expected $0 inside a $1.00 ceiling; a fresh paid answer means the seeding missed and is reported. (D)

Exclusions: competition reads and their redo (competition-read-skill), page decisions and title suggestions (ia-skill-revamp), pins through `overrides.yaml` (unchanged), the national and e-commerce head rule (unchanged). (A)

Risks (D): model marking varies per run and the fixture holds one run; a wrong head on a real project is fixed by a pin after the IA stop. Head volumes drop (rats 50 to 20) and more heads become the city phrase, often with unknown volume. A natural hiring query can still return a mixed results page; wording does not promise the page's make-up (B).

## Held disagreements

- Word floor (PM1): C holds that a `provider_words` settings list plus a `checkGroups` refusal should give the script a floor. Taken: text and example only, because a word list fails trade job names such as "wasp removal" (`ia-spine.test.ts`:905) and is pest-specific (B,D).
- City phrase (PM3): B holds that the model should judge the city phrase by the same test and a service with no passing candidate should be logged unresolved. Taken: the city phrase fallback with `city_only` stays, because judging it reopens the taken rule that no service is skipped (D).
