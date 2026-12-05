# Opening map, merged (A, 2026-12-03)

Sources: map-A.md, map-B.md, map-C.md, written blind. The session's map was started in a folder named satellite-content-gaps. A renamed it walk-exits (the first chart in signpost 6a order) before this merge. Tags name the slots whose own map holds the line.

## Loops

- L1 Free producer meets a fixed downstream rule. The writer obeys, reviewers flag every site, and the stored upstream file restores the defect on rewrite: #1004, #1006, #1008 (A,B,C), plus #1009 through photo-generate.ts:64-65 (C). Cut at the producer (signpost 1a).
- L2 A one-case fix, pinned by a test, lets the neighbouring case return: #1002, #1008 (ranked-window.test.ts:45-72), #1003 (verify-network.test.ts:7253), #1009 (A,B). Cut: state the rule over the whole set, and treat a test pinning the defect as a false expectation.
- L3 A stuck record whose clearing rule keys on something the recovery changes, so walks end in hand-edited state: #1010 (retire keyed on an equal handoff path, hook-state-tracking.ts:2600-2605), #1003 (halt remedy names a rerun that halts PREDEPLOY_NO_CANDIDATES), #1005 (an unreadable path reads as "not researched", build-providers.ts:643-649) (A,B,C). Cut: judge from durable truth, with one existing exit per terminal state. B calls this the most valuable cut.
- L4 Duplicate truths drift, and consumers patch locally, which blocks framework:update: two path conventions in arch-discover-providers (A,C), two dilutor allowlist sources (A), consumer patches for #1002 and #1008 (B,C).
- B1 (balancing) Each report adds a check, and the checks then block valid work. This bounds the session: only #1007 may add a finding (B).

## Charts (A's split)

1. walk-exits (framework): a walk never needs a hand edit of state or a false re-research to get past a stuck state. #1010, #1003, #1005, three independent leaves. A puts them in one chart; B and C gave each its own chart. Same loop (L3), same signpost (4a), no shared fork.
2. satellite-content-gaps (framework): satellite pages state only what the site does, print the client inside its ranked list, show no object in an impossible use, and repeat no frame across their own pages. #1004, #1006, #1007, #1008, #1009. A groups them; B used four charts and C used four.
3. #1002: no chart (A,B). C keeps it (see Differences D1).

## Designs where slots agree

- #1005: `runCheck` reads and validates `--network-config` before the observations verdict. Both scripts resolve path arguments through `_shared/libraries/repo-paths` `resolveRepoPathField`. The docs run from the repo root, and "Run from the skill directory" goes (A,B,C). A missing `--output-dir` is not itself an error, since a fresh network has none yet (B,C).
- #1008: drop the single `coverTarget` and the `fixedCovers` gate. Every unfixed planned page gets a covering window, with an unused opening first and a repeat after. Fixed (shipped) windows and the checker's prose branch for stored windows stay (A,B,C).
- #1006: rewrite the evidence-promising `research_method` texts in editorial-identities.json in place. All 20 ids stay, and deployed personas are snapshot-kept (network-plan.ts:1104-1106, "pool or naming-rule edits cannot move a deployed persona") (A,B,C). The set is six (A,B: ed-03, 06, 08, 15, 16, 19) or seven, adding ed-11 "sample agreements and terms" (C). Settled in that chart.
- #1009: one rule text change, version 1.2.0 to 1.3.0, with its two byte-equal doc copies changed in the same diff and guarded by check-photo-relevance-rule.ts (A,B,C). A version bump re-judges photos once on the next run, accepted under 5a (B,C).

## Differences

- D1 #1002. Close (A,B): the reported `Label: value` case is fixed by 39324d9017 (#912), which is inside release 69d3618. A ran the current matcher on 2026-12-03: `Phone: 01 234 5678` and `**Phone:** 01 234 5678` MATCHED, and the comma and semicolon forms stayed MISSING. Keep (C): move render's `wordStream` fallback into the shared matcher so `,` and `;` splits match. A's reading: no report or run shows a `,` or `;` label pair failing, and signpost 7a (1a) charts only a defect seen in current source. Moving the word-stream fallback into the mockup gate also loosens what the mockup gate accepts.
- D2 #1010, where the supersede lives. (A) widen the existing `takeDeferredProgressionsForRerun` match from equal handoff path to "the verified rerun covers every unit of the deferred handoff". (B) add the failed-record supersede rule (advance-phase.ts:343-347) to the deferred loop at advance-phase.ts:981-991. (C) both, plus a TaskStop terminal marker so `recheck-completion` stops judging the frozen shell snapshot. B rejects re-judging the snapshot (a shell may still write files).
- D3 #1003, where the withdrawn URL leaves the plan. (A) the outbound allowlist reads the ledger's `withdrawn_dilutors` as not planned, so the existing `outbound_link_unplanned` repair removes any still-linked withdrawn URL, and the WITHDRAWN_DILUTOR_LINK halt goes. (B) verify's apply pass drops the dilutors.json row on a null choice or an empty candidate list, and the halt and its remedy line go. (C) like B, but only for withdrawn URLs: it records `applied` with `dilutor_url: null` and keeps NO_REPLACEMENT_CHOSEN for voluntary refreshes. A fact to weigh: the allowlist comes from manifest links (verify-network.ts:750), and finalize falls back to brief dilutors when a page has no dilutors.json row (finalize-network.ts:237-238).
- D4 #1004. (A) a precedence line: page-kind rules outrank direction. (B,C) thank_you takes no free `section_intents`. prep.md stops asking for them, page-brief.ts:157 stops requiring them, and a stored legacy entry is ignored. B and C's way removes the free choice. A's way adds a rule beside it.
- D5 #1007. (A) the judge rule widens to within-site framing, and repeated groups are handed to the judge as evidence only (standing design: which repeat is a defect is a model's choice). (B) a deterministic floor flags a heading or opening carried by three or more pages of one site, routed to the paragraphs repair lane. (C) a floor plus a widened judge, with provider profiles exempt by page kind.
- D6 #1009. (A) the rule only. (B) the rule plus a crop of each tool where it meets a body or surface. (C) the rule plus a prompt nudge in photo-generate.ts away from hand-and-tool close-ups. B rejects C's nudge as a growing deny-list.
- D7 grouping. (A) two charts. (B) seven. (C) eight.

## Pitfalls (with the step that removes each)

- Tests pinning the defect: verify-network.test.ts:7253, ranked-window.test.ts:45-72, the photo rule version pins. Each leaf rewrites them as false expectations with a reason (A,B,C).
- Plan drift on identity edits: keep ids, and prove an existing network's draw is unchanged (A,B,C).
- Clearing a deferral that marked missing effort: retire only on a verified same-skill completion covering every unit (A,B,C), reusing an existing freshness predicate rather than writing a second one (C).
- Dilutor link count after a drop: the page passes with one dilutor fewer (B).
- Repair storms from a within-site floor: the threshold and a keeper rule, or judge-only (B,C vs A).
- Stale sibling docs after removing a key or convention: grep the skill's kit docs (C).
- repo-paths in temp fixtures: absolute paths pass through unchanged (C).

## External operations

None for any leaf as mapped (A,B,C). A paid vision proof for #1009 is needed only if the content chart chooses a live judge proof (B,C). A recorded TaskStop payload is needed only if #1010 re-judges the shell snapshot (B).

## Dispositions

- #1002 close (A,B; C dissents in D1). Comment: "Already fixed in current source. Commit 39324d9017 (#912, 2026-11-29, included in release 69d3618) moved the Label: body split into the shared matcher (`.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/matcher.ts` `labelBodyPair`). `normalizer.ts` was left unchanged on purpose. On 2026-12-03, `Phone: 01 234 5678` and `**Phone:** 01 234 5678` matched a mockup rendering `Phone` and `01 234 5678` as separate elements. The Stopsol local edit to normalizer.ts can be overwritten by framework:update. Comma and semicolon joins were not changed: no failing case was reported, and stripping them everywhere would let missing copy match."
