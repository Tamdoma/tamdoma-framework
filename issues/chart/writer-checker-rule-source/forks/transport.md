# Transport: how the owner's rule reaches the writer

## Question

Scope 1a settled that create and repair writers receive the owner's facts and text at dispatch. This fork settles the channel and the shape of the repair instruction. It binds P3, P5 and P6, and P4 where the label bounds are shown to the writer.

Q1. By which channel does a rule that a script owns reach the writer?

- 1a In the brief. The script that checks the rule writes its facts (numbers, lists, names) and, where the rule is a sentence, that sentence into the brief the writer already receives: the page, chrome or display brief on create and the repair brief on repair. Instruction documents keep judgment rules and name the brief fields. The existing cases are `label_constraints` and `proper_noun_allowlist`.
- 1b In the context builder. `_shared/scripts/context-build.ts` prints one computed section from the owner's exported constant or function, the way it prints `## Log facts` today, once per batch.
- 1c Generated documents. The owner's script writes the rule block into the instruction documents in a write mode, and a check mode in the merge gate refuses a stale document.

Reshaped 2026-11-10 after the exchange. A picked "in the brief" and B picked "in the context builder" with unit facts staying in the brief. After the rebuttal both hold one position, which none of the three options above states alone, so the round offers:

- 1a By kind, each on the path that exists for it. Facts about one unit stay in that unit's brief. Rule text that is the same for every unit and holds no value computed from code lives in one file that the context builder really includes for each writer that needs it. Values that live in code (the 22-character bound, the site-package rule list) are printed by the context builder from the owner's export, and documents refer to the printed fact.
- 1b Everything in the brief, with new brief files for chrome create and display create.
- 1c Generated documents with a check mode.

Q2. What carries the repair instruction for a finding?

- 2a One record per finding code in the script: its repair kind and what the writer does about it. Each repair brief carries the instructions for the findings it holds and no others. The per-code lists leave the five repair documents. A finding code without an instruction does not compile.
- 2b One mechanical guide, the same text for create and for every repair kind, injected whole.
- 2c The five repair documents stay as they are, and a test refuses a finding code that no document names.

### Carries

- Scope Taken (forks/scope.md `## Taken`): 1a one owner per rule, no rule table and no rule language, copies deleted, judgment rules stay shared text. 2b P1 to P6 in the satellite content lane, paid proof at most USD 3 of N1, each call named to the operator first. Its binding avoidance mechanisms: each leaf names the callers of a shared function and keeps their mode differences; one real producer output passes and one independently planted break fails, expected results never from the function under test; a word-for-word guard is deleted only after its copy is gone, with proof that the real create and repair dispatch carries the owner's text; existing contracts settle the intended rule first; the 22-character label cap stays and the word count does not become a new refusal by accident.
- Signposts (forks/signposts.md `## Taken`): remove a whole class of repeat failures first, then run time, then tokens. A fragile part may be replaced by a simpler one when its existing proofs still pass. A guard goes with the part it guarded. A network still being built must be able to receive fixes and a live network stays as it is. Cheap paid tests are allowed with approval per call. This repo only.
- Earlier locks: plan-to-brief projection stays explicit and on the content side (brief-plan-projection). A bound copy verdict and its acceptance are not reset by repackaging rule text (copy-bound-accept). No second schema or lifecycle overhaul (shared-contracts, agent-latitude). Repair routes and receipts keep their owners (repair-owners).
- Standing design line: "Writer and checker share one rule definition: a model writer's instructions state the checker's rule, a kept second copy says why and has an agreement test, and tests keep independent expected results."
- Related fork paths: forks/scope.md. Merged map: slots/map-merged.md (M5 names the difference between the two maps on repair instructions).
- Operator corrections: none for this fork.

## Findings

Full exchange: slots/transport-A.md, slots/transport-B.md, slots/transport-merged.md, slots/transport-rebuttal-B.md. A and B picked 2a independently. On Q1 A picked the brief and B the context builder, and both hold the reshaped 1a after the rebuttal.

Research, all tier better-than-training (inspected code and free builder probes, 2026-11-10):

- Q1. Page create, page repair, chrome repair and display repair workers read the brief themselves at `spec_path`: `write-satellite-batch/SKILL.md` `batch.reads` has `create: [spec_path]`, `repair: [path, spec_path]` and no `inject` (A read, B probe with a marker in the brief). Chrome create is the prep session following `shared/chrome-copy-instruction.md` and display create is a direct handoff with `spec_path: ''` from `design-prep.ts` `displayCopyHandoff`, so neither has a brief (A, B). The chrome repair writer is pointed at the chrome rule file and the builder does not include it (B probe). The default design route includes the site-package rule block twice (B probe). `DISPLAY_COPY_RULE` in `home-display.ts` is read by no script, only by two test assertions (A grep). `context-build.ts` `buildContext` already prints one section from code, `## Log facts`, and fit and render share that function (A, B). The prep fingerprint in `prepare-briefs.ts` covers brief contents (A). Brief files are outside the fit measurement (B). What it changed: "everything in the brief" needs two new brief files and repeats common text, and "everything through the builder" would move prose into code for no gain, so the question was reshaped to by-kind.
- Q2. `ITEM_KIND` in `verify-network.ts` holds 53 finding codes (A parser count after B's correction: paragraphs 10, links 36, review 3, chrome 2, display 2). It is typed `Record<string, string>` and assembly decodes codes from error strings, so a compile guarantee needs closed emission types and covers declared codes only (B). `repair-links.md` is 8.8 KB and names 43 codes, `repair-paragraphs.md` 8.3 KB and 39 codes (fact agent). The page brief schema forbids undeclared properties (B). All `repairBrief` branches return to one loop in `main`, where remedies can be attached once (B). What it changed: 2a gained three parts, remedies for every finding on the unit, the compile guarantee limited to declared codes, and shared procedure text kept out of the per-finding records.
- Order of leaves. P3 attaches remedies at one point in `main`, P4's bound and P6's prose use the context path, so none waits for P2 (B rebuttal 3, accepted by A).

Rebuttal (B), four points:

- 1 accepted. B accepts A's split: prose with no computed value is owned by one injected file, and the builder calls code only for computed values. `DISPLAY_COPY_RULE` need not stay a constant. A file reference alone is not delivery.
- 2 accepted. The smallest selection is explicit guarded appends inside `buildContext` on the existing `skillName` and `selected` values, importing the existing owner exports. No frontmatter key and no registry.
- 3 accepted. No mandatory P2-first order.
- 4 accepted. 53 codes, A's 52 was a miscount.

Standing disagreements: none.

Pending proof, named in the round: the changed repair input needs one real repair dispatch on fixture content, paid, inside the chart's USD 3 cap.

## Taken

Operator, 2026-11-11 (door pane t3k), verbatim, after the round was shown twice (the second time in simpler words on the operator's "elid"): "1a | 2a | Something to think about. Do we even need that many scripts and checkers all over the place? They're just blocking everything all the time. I think we need to reduce the overall complexity of the framework because the new models are so good so that we don't constrain them too much by deterministic code that is pointless. What do you think?"

- Q1: 1a, the reshaped by-kind option. Facts about one unit stay in that unit's brief. Rule text that is the same for every unit and holds no value computed from code lives in one file that the context builder really includes, once, for each writer that needs it. Values that live in code are printed by the context builder from the owner's export, and documents refer to the printed fact. Foreclosed: everything in the brief with new brief files, generated documents with a check mode.
- Q2: 2a. One typed record per finding code with its repair kind and remedy. The repair brief carries the remedies for every finding on that unit and no others. The per-code lists leave the five repair documents. Foreclosed: one whole guide for every repair, the five documents kept with a presence test.
- The operator's question about the number of scripts and checkers is a new material question, not an answer to this fork. It is opened as its own fork: forks/check-reduction.md.

Binding avoidance mechanisms of the chosen options, carried into each affected leaf:

- A change in `buildContext` comes with a free proof that the rendered contexts of unaffected skills are unchanged, and the added text sits inside `buildContext` so fit and render measure the same input.
- Each affected leaf proves on the real builder that each writer route it names (batch create, batch repair, direct prep, display copy, the design routes where P5 reaches them) receives the owner's text once. A reference to a file is not delivery.
- The selection in `buildContext` is explicit guarded appends on the existing skill name and selected documents, importing the owner's existing export. No frontmatter key, no registry.
- A static file becomes the owner of prose with no computed value. `DISPLAY_COPY_RULE` and its two equality assertions are deleted when the file owns the text. Copied mechanical prose is deleted in the same leaf, and only the guard of the removed copy goes.
- The compile guarantee covers finding codes declared in code, which needs the emission types closed. Codes decoded from error strings keep a runtime boundary that fails by name on an unknown code. No catch-all remedy.
- Shared procedure text (draft conversion, swap mode, hashing, full chrome and display shape) stays shared text and is not split into per-finding records. `KIND_ORDER` and display's forced kind stay.
- The page brief schema is extended in the same leaf as any new brief field, with one real copied and one real synthesized repair brief passing its validator.
- A saved brief is a snapshot. Verify is the refresh step for a repair brief. The leaf does not claim an installed update refreshes saved files.
- The changed repair input is proven by one real repair dispatch on fixture content, paid, inside the chart's USD 3 cap, with the exact runs named to the operator at the handoff review before any spend.
- No leaf waits for P2. Each names the one point it adds to.

Chosen option's drawing, verbatim from the round as first shown:

```text
1a
page facts      -> brief          -> writer
shared text     -> one file       -> writer
number in code  -> printed at start -> writer
```

Correction 2026-11-11, handoff review, operator verbatim "1a | 2a |" (forks/paid-proof.md): the binding line "one real repair dispatch on fixture content, paid, inside the chart's USD 3 cap" becomes one bounded recorder invocation with the unit `site-1/chrome`, at most 3 sessions, after the prerequisite leaf `weave-recorder-session-limit`. It proves the delivered remedy through one real chrome repair. No real page repair by a model is tested. Page remedies are proven free.
