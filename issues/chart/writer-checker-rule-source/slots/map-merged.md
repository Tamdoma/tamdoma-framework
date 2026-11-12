# Merged map: writer-checker-rule-source

Merged 2026-11-10 by A from [map-A](map-A.md) and [map-B](map-B.md). Tags name the slots whose own map holds the line. B's section codes (S1, X2, K4, E1 and so on) point into map-B.

## Where both maps land

- There is no checker rule table to generate from. `ITEM_KIND` maps 53 finding codes to 5 repair kinds and holds no rule text. The rules are code. (A,B)
- A universal table that generates every brief and every check is rejected by both maps. It needs a rule language, rewrites working checkers and still cannot make a wrong checker right. (A,B)
- The change both maps propose: each rule has one owner. Scripts share one function. Writer text stops restating what a script decides and receives it from the owner at dispatch. Duplicate paragraphs are deleted, not guarded by word-for-word tests. (A,B)
- The delivered issues were mostly not "a text and a checker disagree". #572 and brief-plan-projection were two scripts building one brief differently. #554 and #566 were a checker wrong about honest output. #549 was a false fact handed to the writer. #440 was missing context across lanes. #559 was the closest: the brief assigned names the checker's allowlist did not hold. (A,B)
- #584 is the two-script shape and is still present. B reproduced it free on a clone of the fixture seed: `validateProviders` accepted, `loadProvidersDossier` refused with `PROVIDERS_SCHEMA_INVALID: geography Tucson missing evidence entry`. (B probe; A read the seed only)
- Judgment rules (voice, reader focus, form silence, natural link host, framing) cannot come from a predicate. They stay text, in one place each. (A,B)
- No recording or hash pins brief or instruction text, so a text change fails no test and proves nothing about a live writer. (A agent, B E1-E4)

## Three classes, and what one owner fixes

- F1a a writer text and a checker hold different rules. One owner fixes it. (B; A section 3)
- F1b two scripts hold different rules. One owner fixes it. (B; A section 3)
- F1c a checker implements its rule wrongly. One owner does not fix it, and generating text from it would teach the defect. Needs independent pass and fail examples. (B)

## Drift and gaps found now

Satellite content lane:

- G1 #584 provider evidence, producer against consumer. Reproduced. (B X1; A D4)
- G2 Finding codes with no repair instruction: `claim_bindings_missing`, `generation_missing`, 2 of 53. The five repair documents list resolutions by hand. (A D2)
- G3 Chrome label "1-3 words": in the instruction and in the repair brief literals, enforced nowhere. `parseChromeJson` accepted `a b c d`. (A D1, B S13 probe)
- G4 Prep and repair build the page brief separately. A repair brief built without a prep brief carries `dilutors: []` while prep projects the assigned dilutors. Not shown failing end to end. (B X2)
- G5 `CLAIM_CHECK_KIND` in assembly and `ITEM_KIND` in verify map the same claim codes separately, and assembly compares anchors inline while verify calls `validateAnchorJudgments`. No divergence proved. (B X3)
- G6 Citation credit: the three "Citation rule, literal" blocks omit the third-party-host case, the heading-credit exception and the name-digit exception that the checker holds since #554. (B S5)
- G7 Draft `slug`: assembly rejects a draft whose slug differs from the brief, and the batch Work text never tells the writer to emit it. (B S1)
- G8 Hub children: text says each child exactly once with its title as anchor. Verify checks only that the destination is present. (B S10)
- G9 Cross-site copy rule: restated in quickref and in `phases/verify.md` although one shared file calls itself the source. (B S12)
- G10 Rule text kept in step by word-for-word checks: `DISPLAY_COPY_RULE` (test), the design spread and constraint rules (`check-design-instructions.ts`). (A M2, B H8)

Other lanes (B's inventory, A's was shallow):

- G11 Humanizer em-dash rule: the checker counts one match per pattern, not per occurrence. Three em dashes in one paragraph passed. Class F1c. Not shown to reach a live website writer. (B J1 probe)
- G12 Banned words: the markdown list and the yaml list differ in three entries, and the consistency script compares metadata only. (A agent D5, B J1 on what the guard compares)
- G13 Homepage directions: duplicate site direction rows accepted by `validateHomepageDirections`. Class F1c. (B work record, G4 in map-B)
- G14 Review lane: a metadata suffix edit returned no finding. (B W4 probe)
- G15 Website audit rules against the writer brief frontmatter list. The audit is read by a model. (A agent D6)
- The build gates and most website unit types are not inventoried. (B F2, B7)

## Locks from earlier charts

- K1 Plan-to-brief projection stays explicit and on the content side. (B)
- K4 The 22-character label cap stays, because measured header offsets depend on it. (B, satellite-check-latitude content-caps)
- K5 A bound copy verdict and its acceptance must not be reset by repackaging rule text. (B, copy-bound-accept)
- K7 No second schema or lifecycle overhaul here, that work lives in agent-latitude. (B)
- K8 Repair routes and receipts keep their owners. (B)
- Signposts: a network in flight receives fixes, a live network stays as it is. (A,B)

## Forks

- M1 What "one definition" means: one owner per rule with copies deleted (A,B) / a universal table / keep copies and add agreement tests.
- M2 Reach now: the free satellite leaves only / plus a rewrite of the satellite writer guidance with a paid proof / plus website, design and build pairs.
- M3 #584: a leaf here (A,B) / its own chart / leave.
- M4 Where prose and code differ (G3, G6, G7, G8): which side is the intended rule, per case. B: never pick the checker silently. (B Q3)
- M5 Repair instructions: per-code resolution carried in the repair brief (A F2a) / one shared guide injected into create and repair (B A3) / documents plus a test.
- M6 Proof for changed writer text: free tests only / a small paid recording of the changed behaviour, repair included (B O11).
- M7 The checker defects G11, G13, G14: filed as reports / charted here.

## Where the maps differ

- B proposes one injected mechanical guide for create and every repair (A3), with a small paid recording. A proposes the smaller step of per-code resolutions in the repair brief, free. They are compatible: A's is a part of B's.
- B puts the prep and repair brief construction (G4) in the first wave. A did not find it.
- A found the two codes with no instruction (G2). B did not list it.

## Split, merged

No leaf depends on another unless noted.

- P1 #584 shared rankable-provider rule. Free. (A L3, B A1)
- P2 One construction for prep and repair page briefs, G4. Free. (B A2)
- P3 Every finding code carries its repair instruction, G2 and G5. Free. (A L1)
- P4 Chrome label bounds from one owner, G3. Free. Needs M4. (A L2)
- P5 Rule text reaches display and design writers from its constant, word-for-word checks deleted, G10. Free if the emitted words stay the same. (A L4, B A4)
- P6 Satellite mechanical guidance stated once, G6 to G9. Model-facing, needs M4 and M6. (B A3)
- P7 Other lanes, G11 to G15: reports or later charts. (B A5)

## Costs on record

- Full fixture weave 2026-11-06: USD 13.79, 24 sessions, 3,517 s. (A agent, B E1)
- Satellite write stage capture USD 0.52, satellite review USD 0.68, display copy USD 0.49. (B E2, E3)
- Session budget N1: USD 15 in total, each paid call named first.
