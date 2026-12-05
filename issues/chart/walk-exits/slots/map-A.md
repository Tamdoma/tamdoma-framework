# Opening map, slot A (2026-12-03)

Written before reading map-B.md or map-C.md. Facts gathered by four read-only fact passes over current source (framework main 8db219ee4b) and A's own reads; claims cite current files under `.claude/`.

## 1. Loops

- L1 (reinforcing) Free producer, forbidding consumer. An upstream free choice emits what a downstream rule forbids: prep's `section_intents` (prep.md:38) vs page-kind-thank_you.md:22 (#1004); a drawn `research_method` (generate-persona.ts:551-567 draws without citations) vs a site with no such evidence (#1006); rank placement covered on one planned page only (ranked-window.ts:87-91) vs the client link that needs a covering list (#1008). The writer obeys the downstream rule, the reviewer flags the conflict on every site, and the next rewrite restores it because the upstream file still carries it. Cut at the producer: the conflict cannot form.
- L2 (reinforcing) One-case fixes with a test pinning the case. #912 fixed `Label: body` once in the shared matcher (39324d9017), and #1002 was filed against a file the fix no longer touches. ranked-window.test.ts:45-72 pins "one covering planned page" with the client at rank 1 only, so the mid-rank case (#1008) shipped green. verify-network.test.ts:7253 pins the halt that is #1003's loop. Cut: fix the rule, and treat a test pinning the defect as a false expectation (standing design).
- L3 (balancing, failing) Stuck state with no exit. A record whose clearing rule keys on something the recovery path changes: `takeDeferredProgressionsForRerun` matches the deferral only on an equal handoff path (hook-state-tracking.ts:2600-2605), and a round-2 rewrite writes a new handoff, so the covering rewrite never clears it (#1010). The WITHDRAWN_DILUTOR_LINK halt names `predeploy-dilutor-swap.ts` as remedy (verify-network.ts:2952), and that rerun halts PREDEPLOY_NO_CANDIDATES (predeploy-dilutor-swap.test.ts:853-858) (#1003). `--check` reads observations before config, so a bad path reads as "not researched" (build-providers.ts:643-649) (#1005). Operators exit by hand-editing state. Cut: key the clearing rule to the work's durable truth (units covered, URL withdrawn, path readable).
- L4 (reinforcing) Duplicate truths drift. Two path conventions in one skill ("Run from the skill directory", build-pools-file.md:11; repair text prints repo-root form, build-pools.ts:316-317). Two allowlist sources for dilutors (manifest links at verify-network.ts:750 vs ledger `withdrawn_dilutors`, update-cycle.ts:43-55). Cut: one source each.

## 2. Charts (signpost 6a order)

1. `walk-exits` (framework): a walk never needs a hand edit or a false re-research to pass a stuck state. Reports #1010, #1003, #1005, three independent leaves.
   - #1010: the rerun retire matches by covered units, not handoff path. Changes one match. Adds a few lines, deletes none.
   - #1003: the ledger's `withdrawn_dilutors` is read as "not planned" by the outbound allowlist, so a page still linking a withdrawn URL with no chosen replacement gets the existing `outbound_link_unplanned` repair (remove the link, cite in plain text). The special WITHDRAWN_DILUTOR_LINK halt for that case goes. Removes code.
   - #1005: both scripts resolve path arguments from the repo root through `_shared/libraries/repo-paths` (`resolveRepoPathField`, repo-paths/index.ts:178), `--check` reads the config before the observations verdict, and the docs drop "Run from the skill directory". Removes a convention.
2. `rank-window-cover` (framework): every rank-placement page prints the client inside its ranked list. #1008. Every unfixed planned page gets a covering window, distinct opening when one is free, repeated when not (signpost 2a). Removes the single `coverTarget` special case. Small.
3. `satellite-content-gaps` (this chart, framework): satellite pages say only what the site does and repeat no frame across their own pages. #1004, #1006, #1007.
   - #1004: page-kind rules outrank direction. One precedence line in page-kind-thank_you.md:20, page-kind-contact.md and quickref.md:34, plus prep.md:38 saying intents stay inside the page kind's rules. Text only.
   - #1006: the About page states only a research method its pages carry out. Fork between rewriting the six evidence-promising identities (ed-03, 06, 08, 15, 16, 19) so no method promises an evidence type, and drawing against citations.
   - #1007: within-site repeats. copy-evidence.json already holds per-page `headings` and `opening_paragraph` (verify-network.ts:1452-1462). Fork between the judge rule covering within-site framing (text) and a verbatim within-site floor.
4. `photo-use-rule` (framework): the photo rule fails a real object shown in an impossible state, use or orientation. #1009. One rule text (satellite-review-records.ts:39-40, version 1.2.0 to 1.3.0) and its two byte-equal doc copies (photo-gate.md:56, rendered-satellite-review.md:97), guarded by check-photo-relevance-rule.ts. Text only.

## 3. Per report

- #1002 close: already fixed. 39324d9017 (#912, 2026-11-29, inside release 69d3618) moved the label/body split into the shared matcher (mockup-paragraph-coverage/scripts/lib/matcher.ts:14-31). A ran it 2026-12-03: `Phone: 01 234 5678` and `**Phone:** 01 234 5678` against a corpus rendering `Phone` and `01 234 5678` apart both MATCHED. `,` and `;` joins stay MISSING by design: stripping them everywhere would let missing copy match.
- #1003 keep: walk-exits leaf.
- #1004 keep: content leaf (precedence text).
- #1005 keep: walk-exits leaf.
- #1006 keep: content leaf.
- #1007 keep: content leaf.
- #1008 keep: rank-window-cover. Fact pass could not reproduce "two pages got 7-11" exactly from source (candidate order gives 7-11, 8-11, 9-11), but the defect class stands: only one planned page is ever covered (ranked-window.ts:87-91).
- #1009 keep: photo-use-rule.
- #1010 keep: walk-exits leaf.

## 4. Material forks

- walk-exits F1 (#1010): what supersedes a deferral? (a, A's pick) a verified same-skill dispatch whose handoff covers every unit of the deferred handoff, kept inside `takeDeferredProgressionsForRerun`; (b) any current unit outcome for those units, read at advance-phase; (c) TaskStop clears it. (c) reopens unverified work; (b) moves the judgment into advance-phase and duplicates the retire.
- walk-exits F2 (#1003): (a, A's pick) withdrawn URLs leave the allowlist and the existing unplanned-link repair removes them; the halt for a rejected idea goes; (b) a null choice drops the dilutors.json row and opens a repair (report's ask, but dilutors.json is not the allowlist source, verify-network.ts:750, and finalize falls back to brief dilutors, finalize-network.ts:237-238); (c) keep the halt and add a "drop" subcommand.
- walk-exits F3 (#1005): (a, A's pick) repo-root resolution via repo-paths for every path argument; (b) require absolute paths and refuse relative ones; (c) fix only the check order.
- rank-window-cover F1: when covering windows run out (client rank 1 has one), (a, A's pick) repeat a covering window; (b) cap rank-placement sites at plan time (plan drift, signpost 5a).
- content F1 (#1006): (a) rewrite the six methods so none promises a specific evidence type; (b) filter the draw by citations (adds an input to a drift-locked draw); (c) About stops stating the method. A leans (a): data only, no code, draws stay deterministic. Existing personas keep their stored text (5a).
- content F2 (#1007): (a) the judge rule covers within-site repeated framing, with the copy-evidence it already reads; (b) a verbatim within-site heading floor. A leans (a) plus the floor as evidence, not a verdict: a repeated heading on provider profiles can be legitimate, so which repeat is a defect is a model's choice (standing design).
- photo F1 (#1009): (a, A's pick) reword the rule once: a real object shown in a state, use or orientation it cannot have; (b) also steer generation prompts away from risky close-ups (adds a second place to change).

## 5. Pitfalls

- A test pinning the defect blocks the fix (verify-network.test.ts:7253, ranked-window.test.ts:45-72): each leaf rewrites that expectation as false, with its reason.
- Rule text drift: the photo rule has three copies kept equal by check-photo-relevance-rule.ts; the leaf changes all three in one diff.
- Plan drift: changing editorial-identities.json must not change existing networks' draws (generate-persona draws by id; a text change keeps ids). Proof: an existing persona's id stays the same.
- #1010 over-clearing: retire only on verified effort and full unit coverage, never on TaskStop alone.

## 6. External operations

None. Every leaf proves with repo tests and synthetic fixtures. #1009 needs no image generation: the rule change is text, and the rule's judgment is a model choice read by the reviewing seat.
