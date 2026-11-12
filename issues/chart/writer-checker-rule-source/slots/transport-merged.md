# Merged notes: transport

Merged 2026-11-10 by A from [transport-A](transport-A.md) and [transport-B](transport-B.md). Tags name the slots whose own notes hold the line. B's codes (F16, D5, E18, R14 and so on) point into transport-B.

## Transport today, where both notes land

- Page create, page repair, chrome repair and display repair workers read the brief themselves at `spec_path`. The satellite batch has `batch.reads` and no `batch.inject`, so the context builder prints no brief. (A,B)
- Chrome create and display create have no brief. Chrome create is the prep session following a document. Display create is a direct handoff with an empty `spec_path`. (A,B)
- Repair briefs are written at verify. Create page briefs are written at prep. (A,B)
- The context builder reads the installed skill, kit and selected documents at dispatch and already prints one section from code, `## Log facts`. (A,B)
- Unit facts (assigned URLs, allowed names, ranked windows, identity, findings) belong in the brief under every option. (A,B)
- B only, measured with free builder probes: the chrome repair writer receives `repair-chrome.md`, which points at `shared/chrome-copy-instruction.md`, and the builder does not inject that file. The batch Work text forbids reading unnamed files. So the chrome repair writer does not receive the chrome rule body today. (B F16, E18)
- B only: the default design route injects the site-package rule block twice, once in each selected document. (B F16, E18)
- B only: brief files read by the worker are outside the fit measurement, which measures the built context. (B E23)
- A only: `DISPLAY_COPY_RULE` is read by no script. It is prose in a constant, and its only readers are two test assertions. (A)
- A only: the prep fingerprint covers brief contents, so changed brief content makes the next prep rewrite the briefs. (A)
- A only: `ITEM_KIND` holds 52 codes, not 53. (A)

## Q1 Channel

Options with picks:

- 1a everything in the brief. (A, before reading B). Reason: the path workers already read, per-unit facts need it anyway, no change to the shared builder. Cost: chrome create and display create need a new brief or keep a document as owner, and common text repeats per unit.
- 1b common rule text and checker-owned bounds printed once per dispatch by the context builder from the owner's export, unit facts stay in the brief. (B). Reason: covers batch and direct routes with one channel, no new brief files, a fix reaches the next dispatch without a prep or verify rerun, and the text is inside the fit measurement. Cost: a change in a builder every skill uses, to be proven not to change other skills' contexts.
- 1c generated documents. Rejected by both: the copy and its check stay. (A,B)

Where the slots differ:

- A's objection to 1b: the builder is shared machinery. A satellite section needs a satellite import in it or a new declaration in skill frontmatter. That is new machinery under scope 1a. B's R18 answers part of it: select by the existing skill, route and unit families, no generic registry.
- B's objection to 1a: no brief exists for chrome create, display create or the design routes, so 1a invents brief files to carry text that is the same for every unit, and saved briefs become one more snapshot to refresh.
- A after reading B: B's evidence moves A. The routes without a brief are real, and the chrome repair gap shows a pointer to a file is not delivery. A now holds: unit facts in the brief, common rule text through the context path. A's remaining point: where the common text has no value computed from code (the display rule prose, the P6 guidance), the existing static injection of one file already is "once per dispatch from one owner", and only values that come from code (the 22-character bound, the site-package rule list) need the builder to call code. B has not answered this split.

Pitfalls and what removes each:

- Only batch workers receive the text. Removed by a done-criterion covering direct prep, display copy, both design routes and each affected batch create and repair selection. (B R14)
- A brief field or section the document never names is ignored. Removed by the document naming it and the paid proof on a real dispatch. (A)
- The page brief schema forbids undeclared properties. Removed by extending the schema in the same leaf with one real brief passing. (A,B)
- A fact added on one of the two repair-brief paths only. Removed by P2 landing one construction, with later fields added there. (A)
- Current defaults replacing per-site frozen contracts. Removed by keeping the resolved roots and the frozen renderer distinction. (B R15)
- Text appended after the fit measurement. Removed by placing it in `buildContext`, which fit and render share. (B R16)
- Copied mechanical prose left behind. Removed by deleting it in the same leaf, and deleting only the guard of the removed copy. (B R17)
- A saved `label_constraints` contradicting a new computed bound. Removed by dropping rule values from the brief once the builder carries them, or refreshing through verify. (B)

## Q2 Repair instruction

- 2a one typed record per finding code with its repair kind and remedy, the repair brief carries the remedies for the findings on that unit, the per-code lists leave the five documents. (A,B)
- 2b one whole guide for every repair. Rejected by both for remedies: most tokens, binds no code to an action. (A,B)
- 2c documents plus a presence test. Rejected by both. (A,B)

Additions:

- The brief carries remedies for all findings on the unit, not only the kind that won the routing priority. (B D6)
- "A code without a remedy does not compile" holds only when the emission types are closed. `ITEM_KIND` is `Record<string, string>` today and assembly decodes codes from error strings. Declared internal codes get the compile guarantee. Decoded strings keep a runtime boundary that fails by name on an unknown code. (B Q13, R22)
- Common constraints and artifact procedure (draft conversion, swap mode, hashing, full chrome and display shape) stay shared text and are not split into per-finding records. (B Q14, R20)
- `KIND_ORDER` and display's forced kind stay. (A,B)
- A saved repair brief is a snapshot. Verify is the refresh step. (A,B)
- Proof: the changed repair input needs a real repair dispatch, paid, inside the USD 3 cap, each call named first. (A,B)

## Corrections after B's rebuttal

- `ITEM_KIND` holds 53 codes. A's count of 52 missed `body_h1` (a digit in the key). Recounted by A with a parser: 53, by kind paragraphs 10, links 36, review 3, chrome 2, display 2. (A,B)
- B did not say the design routes have no brief. Design has YAML specs written by `design-prep.ts`. The create writers without a brief are chrome and display. (B)

## Open questions

- Does the builder path cover the direct routes explicitly? (B Q11) A agrees it must.
- Which rule-valued brief fields disappear once the builder carries the rule? (B Q12)
- For common text with no computed value, is one statically injected file enough, with the builder calling code only for computed values? (A)
- Does P5's design text move into the builder path, or is P5 cut to the display rule? (A) B's notes include the design routes in 1b.
- Does P2 land before P3, P4 and P6? (A)
