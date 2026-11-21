# Design: binding-form-rule

## Binding decisions, verbatim

### Signposts (forks/signposts.md; A's picks under full autopilot, not operator words)

Questions:
2. Operator decisions (12 locks proven on Buffalo Exterminators). 2a land as decided; the consumer diff is evidence ported per mechanism after inspection on main, adapting mechanics to main's newer contracts; stale hunks dropped; a mistake found is fixed by A as a dated correction under the operator's 2026-11-20 words. 2b port consumer diffs whole. Steers every lock leaf.
3. "Decisions (lead agent, delegated)" headings (#748 to #754, #757, #760, #764). 3a ordinary forks with the lead agent's pick as the starting recommendation, kept unless main, a lock or question 4 contradicts it. 3b treat them as locks. Steers extraction, composition, assembly and browser-gate charts.
4. Where fixes sit. 4a fix the producer of the wrong state or the false check itself; no new acceptance path, gate or fallback unless a lock names it or nothing else catches the failure. 4b add an acceptance path per false positive. Steers #772, #762 and every checker leaf.
5. Proof and split. 5a recordings and synthetic fixtures; recorded evidence stays tied to the inputs it captured and changed behavior is proven separately; a paid re-record only when a leaf changes a model-facing input, under an operator-approved grant, one re-record leaf per recording family when several leaves change its inputs; deterministic work split from re-record work; one leaf per independently checkable outcome; blocked-by only on consumed output. 5b fresh live runs, one leaf per seed. Steers grants, the needs sheet and leaf split.
6. Consumers. 6a consumer repos are evidence, never edited; no migration of deployed sites; a producer that changes a field makes its consumer fail loud with no old-shape fallback, and a kit-file change's finding line names the re-copy. 6b leaves carry migrations. Steers every producer and kit leaf.

A's picks under full autopilot (signposts: A), 2026-11-20, not operator words:
- 2a, adapting mechanics to main's contracts (C Q9 9a), and where the map finds a site shape a lock's proof did not cover that breaks on main or the consumer copy, the leaf carries that case as a done-criterion with one right answer and A records the fix as a dated correction (D Q1 O2, narrowed to found breaks). Reason: the consumer diff is two "add issues" commits over 208 files and carries hunks already on main (D P2); the operator asked for anticipated breakages. Rejected 2b, a live Korvat run (D O3).
- 3a, bounded by 4a: a lead-agent pick that adds a check is kept only when nothing else catches that failure (D Q3 O2). Reason: removing over adding. Rejected 3b.
- 4a. Reason: removing over adding; #772 and #762 both have a producer-side fix (D P4, C P4). Rejected 4b.
- 5a, with re-records batched per recording family behind the leaves that change its inputs (D Q2 O2, C Q8 8a), and recorded evidence tied to its captured inputs (B Q1 O1). Reason: price and speed; six earlier charts already wait on paid grants. Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; migrations are unasked scope. Rejected 6b.
Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, registrars, Lens, hosting ledger) without a grant on a throwaway target; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

### Chart fork: forks/contracts.md (A's picks under full autopilot, not operator words)

Question:

#### 4 · When should the checker treat a section as a form?

The checker decided "form" from the component's whole prop list, so every hero with optional form props failed on the props its page never shows (147 false findings). The lead agent decided to read form-ness from what the section shows and delete the prop-list sweep.

Research: better-than-training · `candidate-binding.js` `checkBinding` CTA rule, `component-loader/index.js` `required` flag, read 2026-11-21 · the sweep is the only rule that catches a required form prop the section leaves empty · it narrowed the lead agent's deletion.

- **4a (recommended)** Form-ness comes from what the section shows or binds; the sweep stays only for props the component marks required. Optional unshown props pass, required ones still fail.
- **4b** Delete the sweep, the lead agent's pick. A required `action` the section omits passes with nothing else to catch it.

Pitfalls avoided: an optional unshown pair gives 0 findings, a shown blank submit label fails, a required unbound action fails, and a formless binding of a form-capable component takes the link rules (done-criteria).

Taken (A's picks, 2026-11-21, with focused-check corrections):

4. Form rule, 4a (signposts 3a: main contradicts the lead agent's deletion, since the sweep is the only catcher of a required form prop). `isForm` from `binding.shown` and `binding.props`; the sweep keeps only Props-required action/submit props and runs whatever `isForm` says. Port Buffalo's two fixture-input edits in `test/action-check-fixtures/cases/{form-unwired,marker-missing-submit}` so their bindings show the props their expected findings name (B F5); the link-branch case uses a valid href with an absent paired label or an unresolved ref-bound href (B F5); fixtures use `interface Props` (D C8 note); the composition-spine, writer-proof and internal-gate-function live-check replays still exit 0, and a flipped verdict goes to the operator, never a recording edit (D C8). Rejected 4b (a required unbound action passes with no catcher). Pick against the lead agent's recommendation, recorded in CHART.md.

### Source decision: #748 lead agent (starting recommendation under signpost 3a)

#### Decisions (lead agent, delegated by Ivan Juras, 2026-11-19)

The operator said: "consult with the consultants (agy neon and claude code fable 5.2 high) and start implementing. Seed the issues with your decisions. Think about it from the systems perspective." Consultants: AGY (gemini-4-neon-high) and Claude Fable 5.2 high. Decisions applied locally and verified:

1. Form-ness comes from the binding: the props a section's `binding.shown` lists or binds. It no longer comes from the component's Props. The Props-wide action/submit sweep in `candidate-binding.js` is deleted. The existing `shown` loop already checks every shown prop and honors `outside`.
2. Add the basic guardrail on built output. `verify-href-gate.js` fails an href with a fragment (`#id`, or `/route#id`) when the target built page has no element with that id (`missing-fragment`). This catches any "link to a form/section that never renders", however the composition expressed it.

Not in scope: a composition-time anchor check that knows which variant renders the id.
Done when: an optional `action?`/`submitLabel?` on a component that a binding never shows gives 0 findings; a shown, blank `submitLabel` still fails; a fragment link to a missing id fails href-gate.

Excluded binding decisions: the other picks in forks/contracts.md belong to their own leaves; signposts 1 and 7 do not apply to this leaf.


/home/ivan/.akrogon/releases/ceb444fa08d15c8f39ccbbe1bcf5edea0bae2b40/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: deterministic rule over binding and Props shape; fixtures use `interface Props` so they do not depend on `loader-props-forms`; no model-facing text changes, so no re-record. Fixture business data is invented.

## Held disagreements

- not a decision, the decision stands: against the #748 lead agent's item 1 ("The Props-wide action/submit sweep in `candidate-binding.js` is deleted"). Fact: no other rule in `candidate-binding.js` catches a required action/submit prop the binding leaves unbound (A grep, D map R19, 2026-11-21). Consequence if deleted: such a section passes with nothing to catch it. Raised by D; A's pick narrows the sweep; unanswered by the operator.

## Leaf architecture

Owned surfaces: `candidate-binding.js` `checkBinding` CTA rule (`isForm`, sweep, comment); action-check fixture cases; one check-extracted-entries fixture case.

State the change alters and its consumers: which sections take the form branch and the link branch. Consumers: `check-candidate-bindings.js` (Gate 12, Gate 13), `check-extracted-entries.js` (`checkBinding` with `producer: dev-extract-batch`). `lib/action-check.js` keeps its own pattern copies ("Keep in sync"); the action fixture suite is the agreement test. Open for the plan: whether any validator or kit text describes the old Props-based form test (if so, the leaf corrects it and names the recording consequence).

Exclusions: `looksLikeRef` (`path-like-copy`); `sectionComponent` use (`variant-component-lookup`); `componentPropsFor` forms (`loader-props-forms`); blank-shown predicate in the entry checker (`shown-rule-one-definition`); fixtures must not assert those leaves' counts; the contact rule (`office-phone-set`); a composition-time variant-aware anchor check (#748 Not in scope).
