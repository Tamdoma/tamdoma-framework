# Slot B: heading repeats, Q1

Blind notes, 2026-10-29. No other slot's heading-repeats files were read. Seed #505 is operator-supplied, unverified intake. Its consumer logs, verdicts and bodies are absent here. Repository findings and fixture measurements below are better-than-training evidence inspected today. Recommendations and predicted effects are model inference.

## 1. Pick, reason and cost

**D1: Defer Q2's heading-check change to the work that settles #505. Do not add a heading floor or expand the judge's heading obligation in this chart.** Withdraw my earlier recommendation to ship the exemption edit now. The new report describes a judge already detecting headings and then generating more repairs after successful assembly. That shifts the uncertainty from missing detection to stable acceptance and coordinated repair. An instruction contradiction still exists, but deleting it is not evidence of a converging repair path.

Keep the separately settled Source-line authoring change independently deliverable. The chart can hand off that smaller leaf without #505 only if its destination and exclusions explicitly defer the unresolved heading outcome. It cannot hand off its current full heading destination as achieved. If retaining that destination is required, park the heading handoff for #505's disposition. Do not silently import #505 as another source under the existing handed list.

Cost: heading improvement waits, and the chart record needs a scope correction. Benefit: no new detector, repair path or paid model loop is added to a gate whose repair behavior is in question. Preserve the generation-side coverage/outline correction as a candidate for the combined investigation, not as a claim that repeated headings or non-convergence are already fixed.

## 2. Rejected options and effects on #505

| Option | Position and likely effect on #505 |
|---|---|
| **O1: Keep round-1 exemption deletion as the complete heading fix** | Reject. The report already has heading-shape findings despite the exemption. Clarifying the rule may increase recognized findings without changing repair coordination or acceptance. It could worsen cost and cannot establish convergence. |
| **O2: Normalized identical headings become floor findings; shapes stay with the judge** | Reject as a loop repair. Exact collisions become reproducible and mechanically testable, which is an improvement in diagnosis. However, all affected members can still receive parallel rewrites and choose the same new heading. The shapes judge remains, and changed bodies still invalidate its verdict. This does not replace the source of escalating shape findings. It can add substantial repair work on existing fixtures. |
| **O3: Drop heading work from this chart pending #505** | Pick D1. It avoids expanding the current problem, but does not repair #505. The remaining citation instruction change can proceed with an honest narrower destination. |
| **O4: Generation-side part presentation and heading guidance alone** | Reject as a sufficient acceptance repair. Removing mandatory separate sections and using existing per-site direction can reduce forced outline repetition. It is the strongest generation-side candidate because it removes a competing outline instruction. Yet the current repair batches still lack sibling replacement decisions, and the next judge still examines the network afresh. It may reduce initial findings, but offers no demonstrated convergence guarantee. Do not add another synonym pool or a second per-site outline allocator. |

Leaving shapes with the judge is a material distinction: a floor for identical text could be a useful separate product decision, but it cannot be sold as replacing the unstable shape judgment while that judgment still blocks acceptance.

## 3. Evidence

**F1: The floor rechecks current normalized text, not a history of findings.** `write-satellite-content/scripts/verify-network.ts:rawPageSentences` extracts paragraph prose, including list-item paragraphs, not headings. `normalizeSentence` lowercases, replaces Unicode punctuation with spaces and collapses whitespace. `repeatFindings` groups those normalized strings and requires occurrence on at least two distinct sites. It has no paraphrase/shape matching and no memory of the old finding.

After a repair, a sentence re-flags only if its **current normalized text** still collides across sites. “Exact text” is therefore too strict: case or punctuation changes do not escape the check. If A and B both contain X, changing only A to non-colliding Y clears the X collision for both. If both change to the same Y, both can be flagged again. A new match with another site can also flag. There is no guarantee that the number of collisions falls after independent rewrites.

The comparison set includes affected sites and collected read-only peers. Emission iterates only affected `sites`. Two affected sites sharing a sentence both get repair entries. An affected/peer collision repairs only the affected site. Peer-only collisions emit no repair. Inspected tests explicitly cover affected/affected and affected/peer routing in `verify-network.test.ts`; these were not rerun in this exchange.

**F2: A heading floor would use the same per-site repair batches if routed as proposed.** `verify-network.ts` maps `cross_site_sentence_repeat` and `cross_site_copy_review` to `paragraphs`, emits one bucket per page and sets `group: bucket.site_id`. `_shared/scripts/batch-lane.ts:repair` preserves that group and partitions within it. `write-satellite-batch/SKILL.md` maps paragraph repairs to `targeted/repair-paragraphs`. That subroutine resolves the page's findings using its direction and voice. A new heading code would need an explicit paragraph mapping and resolution instruction; treating it as an existing prose-sentence finding would blur distinct contracts.

The seed's “writers cannot see each other” needs precision. `routeCopyVerdict` already includes the colliding peer passages and site/page identities in each affected page's repair detail. Writers can see those reported old passages. They do not receive a shared decision about the replacements their parallel siblings are about to write. Merely adding more peer examples does not establish coordinated repair.

**F3: A floor does not remove the verdict-refresh loop.** After collection and `repeatFindings`, verify loads the network verdict. An existing verdict whose bound evidence hash differs halts as stale. The evidence hash includes current body hashes, so repair stales judgment even when its text change successfully resolves a deterministic collision. A missing verdict can coexist with floor findings, but an existing stale verdict still takes the stale branch. `verify.md` step 2 instructs the session to judge the evidence file again. Adding a heading floor without changing this control flow does not isolate its repair from whole-network rejudgment.

**F4: The repository already specifies a round bound.** Closed `satellite-sameness/copy-repair-limit/brief.md` and `design.md` (#465) deliberately removed per-page lifetime counters and made old `copy_repairs` rows inert. They retained the agent-followed shared HALT Protocol rather than a new mechanical counter. `_shared/common-boilerplate.md`, HALT Protocol, currently says at most two repair rounds per check per artifact, shared across skill rounds and orchestrator redispatches. A returning identical finding ends rounds early. Exhaustion is `HALT: INCOMPLETE`, not acceptance.

Thus “no round bound” is not accurate for the current written contract. The actual questions are whether the reported release carried this contract, what artifact/check identity the session used, and whether it followed the bound. None is established by the absent consumer logs. Do not revive the lifetime ledger limit that #465 removed. Closed `local-verify-parsers/prose-sentence-split/brief.md` (#428) also preserves headings outside the prose floor, after fragment-based false findings created unfixable work. Closed #400 selected a prose floor plus model judgment rather than unconditional identical-heading rejection. These decisions do not forbid a new choice, but show its cost and required scope.

**F5: Measured repeated headings on committed fixture bodies.** Read assembled `*/04-content/pages/*.md`, removed frontmatter, HTML footer blocks and triple-backtick fences, then extracted H2–H6 ATX headings with the collector's heading pattern. Compared each fixture snapshot separately, requiring a heading on at least two distinct site IDs. Normalization used the same lowercase/punctuation/whitespace behavior as `normalizeSentence`. Counts are raw candidates before section-root-title exemptions and affected/peer filtering, not asserted gate failures.

| Fixture snapshot, under `.claude/workspaces/seo/satellite-network/test/fixture-network/` | Sites | Pages | H2–H6 occurrences | Heading texts shared across sites | Occurrences of those texts | Pages carrying them |
|---|---:|---:|---:|---:|---:|---:|
| `sites/` | 4 | 75 | 335 | 13 | 86 | 62 |
| `homepage-chain/seed/sites/` | 2 | 29 | 128 | 7 | 31 | 19 |

Literal equality and normalized equality produced the same totals for each snapshot. Do not add these counts as independent networks: the fixtures can share historical content.

In the four-site snapshot, `Next steps` occurs 23 times across two sites, `Next step` 21 times across four, `Conclusion` 12 times across two, and `Why this site exists` four times across four. In the two-site snapshot, `Next step` occurs 19 times, with six other shared heading texts occurring twice each. The four-site snapshot has no adjacent `03-ia/sitemap.json` files, so no section-root exemption was guessed from heading text. These historical snapshots establish real repeated fixture input, not the output of a fresh current-generation run. The inspected satellite-write recording has four pages for one site and supplies no cross-site comparison by itself.

## 4. Pitfalls and what removes each

**R1: Stable findings are mistaken for converging repairs.** Remove this by separating detector determinism from replacement coordination and the acceptance bound. A two-site rewrite that selects the same new heading is a necessary counterexample for any proposed floor remedy.

**R2: Generic heading repairs consume scope without fixing shared outlines.** The measured fixtures include conventional headings as well as formulaic editorial ones. Do not classify all 62 candidate pages as defective from this count alone, or silently add a growing exception list. Decide the intended heading contract before changing a gate.

**R3: A revised detector leaves old verdict handling untouched.** Check collection, repair, evidence freshness and rejudgment as one sequence. A hand-written verdict can prove routing and staleness behavior without paying a model, but cannot prove that a real judge stops inventing new shape findings. Keep those claims separate.

**R4: Deferring Q2 is presented as completing Q2.** Remove the heading outcome from the handed leaf/destination explicitly, or hold that handoff. Source-line instructions remain independently deliverable. Do not widen this chart into a repair-history subsystem merely to avoid recording the dependency.

## 5. Additional question

**Q1a:** In #505's actual logs, what stable check/artifact identity carried the two-round budget, and why did further judged repair rounds proceed? Obtain that evidence before deciding that another counter, another judge instruction or a deterministic heading detector is the missing control. The required disposition after exhausted rounds is unresolved work with evidence, not an automatic pass.
