# Map A: writer-checker-rule-source

Written 2026-11-10 by the door, before reading B's map. Evidence marked (A) was read or run by the door. Evidence marked (agent) came from a read-only fact agent and is not rechecked unless it also carries (A).

## 1. The working statement names a table that does not exist

- The statement says "the checker's rule table is the only definition". There is no rule table (A).
- `ITEM_KIND` in `write-satellite-content/scripts/verify-network.ts` maps 53 finding codes to one of 5 repair kinds and holds no rule text (A, read whole).
- The rules themselves are code: about 6,700 lines across `verify-network.ts` (3,141), `content-weaver-contract.ts` (1,614), `prepare-briefs.ts` (1,165) and `assemble-page.ts` (771) (A, wc).
- Building a rule table that both code and text are generated from is a rewrite of that code. Signpost 3a allows a rewrite only when it replaces a fragile part with a simpler one.

## 2. What exists today: three ways a rule is shared, one way it is not

- M1 One function, both sides call it. `buildPageProperNounAllowlist` has four callers (prep, assembly, verify, display) after `claim-gate-scope/page-noun-builder` (agent, design.md:16,23). `loadDisplayCheckCtx` feeds the display check and the display repair brief, with a comment "so check and repair can never drift" (A, `verify-network.ts` `repairBrief`). The client-link projection helper serves prep and repair (agent, `repair-client-link/repair-brief-projection` design.md:17).
- M2 One text constant, and a test that the documents contain it word for word. `DISPLAY_COPY_RULE` in `home-display.ts`, tested against `display-copy.md` and `repair-display.md` (A, `test/home-display.test.ts` "the writer and repair subroutines state the same rule text the check uses").
- M3 Rule data placed in the brief by the script. The chrome repair brief carries `label_constraints: { min_words: 1, max_words: 3, max_length: MAX_LABEL_LENGTH }` (A, `repairBrief`). `max_length` comes from the shared constant. The two word bounds are literals.
- M0 Text written again by hand. The form-silence rule sits in five instruction files (agent, `form-copy-stance/form-topic-silence` design.md:10,15-16). The category-total rule is a checker function plus one quickref bullet, "without new sharing machinery" (agent, `ranking-label-total/category-total-credit` design.md:19).

## 3. What the delivered issues actually were

Source: brief.md and design.md of each closed leaf (agent, code not opened).

- Two scripts held one rule separately (4): #572 repair brief copied planner-only fields, `brief-plan-projection` the same on prep, #559 the name allowlist built four ways, open #584 `build-providers.ts` against `content-weaver-contract.ts` `validateDossierGeography`.
- The checker was wrong about honest output (2): #554 inline credit refused, #566 a category total read as a provider figure.
- The writer was told something false (1): #549 `contact_form_fact`.
- Not this class (#440, three leaves): path identity, dispatch ids, a stale directions file. One of them did end in one shared validator.
- A writer text and a checker holding different numbers for the same rule: none of the six.

So the class is wider than the statement. It is "one rule, two implementations", and the second implementation is more often a script than a text.

Fixes that created one definition: #559, #572, directions-revalidation. Fixes that patched one side or restated text: #549, #554, #566, brief-plan-projection.

## 4. Drift that exists right now

- D1 Chrome label "1-3 words". Stated in `subroutines/shared/chrome-copy-instruction.md` "Label rules" and in the repair brief literals. No script enforces it: `_shared/libraries/chrome-copy.ts` checks 22 characters only (A, grep and read of `requireLabel`). Harmless direction (writer stricter than checker), still two copies.
- D2 Finding codes and their repair text. The five `targeted/repair-*.md` documents list by hand what to do for each code. Of 53 codes in `ITEM_KIND`, 2 are named in no writer-facing document: `claim_bindings_missing`, `generation_missing` (A, probe over `subroutines`, `SKILL.md`, `kit`, `write-satellite-batch`). A repair worker that receives one of them has no instruction for it.
- D3 `kit/quickref.md` is reported to say "There are no word counts and no banned-word lists" while D1 is a word count (agent, quickref.md:43, not rechecked).
- D4 #584 (open): producer puts unrated providers in an unranked tail, consumer demands evidence for every provider (seed text, A read the seed, code not opened).
- D5 Website lane, banned words: `_shared/libraries/humanizer-contract/rules/banned-words.md` and `humanizer-validator/kit/rules/banned-words.yaml` differ in three entries, and `verify-rule-consistency.ts` compares metadata only (agent, not rechecked).
- D6 Website lane: `test-audit-deliverable/libraries/rules/writing.md:10` wants six frontmatter fields, `write-content/libraries/writer-brief.md:37` lists three (agent). The audit is prose read by a model, not a script.

The agent runs for the website, design and build lanes were shallow. Those lanes are not inventoried.

## 5. Recordings and cost

- No recording or hash pins brief text or writer documents. The only pinned writer output is page body bytes (`phases/contract-test.ts`, agent). The `source_skill_tree` pin covers `design-create-components` only (agent).
- So a change to writer or repair text breaks no test. It also means no test proves a live writer still converges on the new text.
- Last full fixture weave: USD 13.79 and 3,517 s wall (agent, `sites/site-*/04-content/recording-meta.json`). A re-record needs a new grant.
- Repair documents are 2.6 to 8.8 KB each and load once per repair kind present in a batch (A, `write-satellite-batch/SKILL.md` map and "one `## Subroutine:` section per distinct ... `repair.kind`").

## 6. Material forks

- F1 What "one definition" means here.
  - a. A rule table that code and text are both generated from (the working statement). Largest change. Rewrites working checkers. Invites a table language that grows its own edge cases.
  - b. Remove the second copy where it is found, with the mechanism that fits: scripts share one function (M1), and text stops restating what a script decides and reads it from the brief instead (M3). No new machinery. Leaves judgment rules as text.
  - c. Keep copies and add a test per pair that they agree (M2). Cheapest today. It is an exact-words check, and every new rule needs a new test that someone must remember.
  - A leans b. It deletes copies instead of guarding them.
- F2 Repair instructions. Today a hand-written list per repair kind in markdown mirrors `ITEM_KIND`.
  - a. One record per code in the script: repair kind plus the resolution sentence. `repairBrief` puts into each brief only the resolutions for that brief's items. The per-code lists leave the five documents. A code without a resolution cannot compile.
  - b. Keep the documents, add a test that every code is named.
  - a also cuts tokens: a worker reads resolutions for its own findings, not the whole list.
- F3 Reach. Satellite content lane only, or also the website lane (D5, D6) and design.
- F4 #584. Import it here as a leaf of the same class (two scripts, one rule, one shared function), chart it alone, or leave it.
- F5 Proof that a live writer still works after repair text moves. Free tests only, or one paid repair run under N1.
- F6 What stops the pile growing again. A standing rule in the leaf-writing guidance, a mechanical check, or nothing beyond the removal.

## 7. Practitioner questions

- When a checker changes, what makes the writer's instruction change in the same commit?
- Can every finding the checker can emit be acted on by the worker that receives it?
- Which rules are judgment (voice, reader focus, the silence rule) and so can only live as text? Who checks those? Today the verify judge line, a model.
- Does a network in flight get the new repair text? Repair briefs are written at verify time, so yes for anything carried in the brief (A, `repairBrief`). Documents come from the installed framework version.

## 8. Pitfalls over the lifetime

- A consumer repo that patched a rule locally is flagged by the next framework update (#584 seed says so for its own patch).
- Moving text out of a document changes model-facing input with no test that fails. Removed by a done-criterion that drives a real repair brief through the check for each repair kind, on recorded fixture content.
- A resolution sentence that names a brief field the brief does not carry. Removed by building both in the same function.
- Live networks: untouched. Nothing here changes a frozen renderer or a recorded plan.

## 9. Split A would propose

- L1 Repair resolutions keyed by finding code, carried in the repair brief (F2a). Fixes D2. Free proof.
- L2 Chrome label bounds from one constant: the word bounds join `MAX_LABEL_LENGTH`, the check enforces them or the text drops them (D1, D3). Free proof.
- L3 #584 shared rankable-provider set, if imported (D4). Free proof, the seed names a 3-case test.
- L4 `DISPLAY_COPY_RULE`: carry the rule in the display briefs and delete the word-for-word test (M2 to M3). Small, optional.
- Website lane D5, D6: recorded only unless reach widens.
- No leaf depends on another.

## 10. Is the working statement the right change

No, not as written. There is no table to generate from, the past failures were mostly two scripts or a wrong checker, and a generator is new machinery. The simpler change that removes the same class: delete each second copy, so scripts share a function and documents point at brief data the script wrote. What cannot be generated: judgment rules. Those stay text, in one file each, referenced by the others.
