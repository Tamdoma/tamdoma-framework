# Design: content-prep-forecast

## Binding decisions, verbatim

Copied from chart `issues/chart/in-flight-plan-upgrade`. Each block is the fork's `## Taken` section as recorded. Where a `## Taken` section points at the avoidance mechanisms under its Findings, that list is copied below it.

### Replan contract (forks/replan-contract.md), taken by the operator

Operator, 2026-11-11 (door pane t3k), verbatim: "1a | 2a | 3b | From now on, do these on autopilot."

The first three picks answer this round. The last sentence switches the session to autopilot and is recorded in INTAKE.md and the mode record.

- Q1: 1a. A free preview first lists what the replan will change per site. The operator starts the replan after reading it. Then the existing steps run from the plan step: changed pages are written again, the others are kept where the existing check allows, and design, build and review run at the size they have today. No new change tracking. Foreclosed: 1b (no preview), 1c (discard everything after the plan), 1d (plan files only).
- Q2: 2a. A replan may change whatever today's planner picks from the same inputs and seed. Only what a fix or a changed input touches moves, and the preview shows it. A replan never changes or buys a domain. Foreclosed: 2b (name, persona and domain frozen), 2c (missing fields only).
- Q3: 3b. The plan is rebuilt in full. Withdrawn links stay out of the fresh pick. Every other early record of the network is dropped: chosen replacements, open choices and any other change idea recorded before first deploy. Replacements come from the normal pick. Foreclosed: 3a (put recorded choices back on top), 3c (leave as today).

Reason: none stated beyond the picks. They match the round's recommendations.

Binding from the chosen options:

- The preview and the real run share one calculation of the proposed state (early records dropped, withdrawn links skipped, the effective domain). The preview writes nothing.
- The preview states the redo at the size each step really has, names links that still wait on a fresh fit check, shows old and new names and addresses in plain text, names every early record that will be dropped, and gives no dollar total.
- The route's entry at the plan step is declared in the blueprint and proven. No bypass flag.
- A configured name override stays binding on the planner.
- A missing input found by the free proof is added to the existing finished-unit check. No second checker.
- Withdrawn links are an input to the fresh pick. The proof shows a withdrawn top candidate never lands.
- The whole-route proof runs with an open choice, an applied one, an empty one and a sibling site with none, and shows that no page, evidence, outcome, saved choice or package keeps authority from a dropped record.
- The proof covers a replan that adds a page and drops a page, to show how many finished pages are redone.

Standing consultant points carried into the leaves (B rebuttal R1, R2): whether adding or dropping a page redoes more than the changed pages is unproven, and whether any never-deployed network holds ideas other than link repairs is unknown.

Drawings of the chosen options, as shown:

```text
1a
preview: "site 2: 3 pages
changed, name same"
   |
you start the replan
   |
changed pages written
again, rest kept
```

```text
3b
new plan
 + broken links stay out
 + new replacements picked
 (old choices and other
  early notes dropped)
```

### Where each decision lands for this leaf

- Replan contract Q1 (1a, a free preview lists what the replan will change, no new change tracking): applies. This leaf delivers the content part of the preview's answer.
- Replan contract binding "the preview states the redo at the size each step really has": applies, for content. Standing consultant point R1 applies: adding or dropping a page may emit more than the changed pages, and the answer must list the set that is really emitted (criterion 3).
- Replan contract binding "the preview and the real run share one calculation, the preview writes nothing": the planner side is owned by `predeploy-replan-route`. This leaf applies the same rule to content prep: one decision code for the read-only answer and the real run, and no write (criteria 2 and 4).
- Replan contract binding "a missing input found by the free proof is added to the existing finished-unit check, no second checker": owner `replan-walk`. This leaf adds no input and no checker. It only makes the existing decision callable without writing.
- Replan contract Q2 and Q3 and their other bindings (dropped early records, withdrawn links, name override): excluded here. Owner: `predeploy-replan-route`.
- Scope, Address and Edges: excluded here. Owners: `predeploy-replan-route`, `site-address-lookup`, `renderer-address-binding`. This leaf covers sites with no open update cycle only, which is the only state a replan leaves.

### Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Interpretation for this leaf:

- No auth, secret or outside call is involved. No model stage runs: the answer is which pages would be written, not the writing.
- Every test is the proof of one done-criterion. Criterion 1 keeps existing behavior and runs first. Criterion 2 is new behavior: one deliberate break (the read-only answer skipping the added page) turns its test red.
- The cheapest sufficient test runs content prep's own entry and the read-only call on networks built in temp folders the way the existing content prep tests build theirs (charting proof P11 shows those tests pass today). That is temporary setup inside a test, not machinery.
- This leaf is product code, not proof machinery: content prep's own run consumes it.
- Writer and checker share one rule: the read-only answer and the real run are one decision, never two copies with an agreement test.

## Leaf architecture

Owned surfaces:

- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`: the unit list of a site with no open cycle (`unitFor`, the keep set from the sitemap's slugs), the list of files `pruneSiteContent` would delete, and the order of work in `main`.
- `.claude/skills/_shared/scripts/unit-outcomes.ts`: only as far as `unfinishedUnits` or `unitStatus` must accept the briefs that would be written instead of reading them from disk.
- Content prep's own tests under `.claude/skills/write-satellite-content/test/`.

Literal interfaces:

- Today's order in `main` of `prepare-briefs.ts`: write ranked-window data, prune content, write briefs and request data and manifests, then call `unfinishedUnits`, which reads the on-disk inputs. `unitFor` and `briefJson` are private to that file.
- `requestIdFor` in `unit-outcomes.ts` hashes the unit list of the whole network's request. `main` calls `unfinishedUnits(artifactRoot, ...)` with the network root and all sites' units, and `outcomesPath` puts the outcome store at `<network root>/unit-outcomes.json`. Bodies and page evidence sit under each site's folder.
- The fields of a page brief are computed in one place since leaf `page-brief-construction`: the exported `pageBrief` in `.claude/skills/write-satellite-content/scripts/page-brief.ts`, which `briefJson` calls.
- Open for the plan: the name and shape of the read-only entry (an exported function, and whether a command wraps it), and how the caller names the plan files' location.

State this leaf changes, and who relies on it:

- The decision "which units are emitted" becomes callable before any write.
  - `main` of `prepare-briefs.ts` is the existing consumer. Decision: it calls the same code, and its outputs keep their bytes (criterion 1).
  - `unfinishedUnits` reads briefs and outcomes from disk today. Open for the plan: compute the briefs in memory and compare them with the recorded outcomes through the same comparison, or another way that copies no rule.
  - Other callers of `unfinishedUnits` and `unitStatus` across the batch lanes: unchanged behavior. Open for the plan: list them and confirm none changes.
- Plan files read from a caller-named location instead of the site's own folders. Decision: only the plan inputs move. The outcome store is always read from the network's real root, bodies and page evidence from each site's real folder, and nothing is written to either place.
- Request scope (decision): the read-only answer is computed over the projected request of the whole network, the same unit list the real run hashes, and returns results per site. A site-local request would give a wrong answer, because one site's changed page list changes the request for every site.
- Sites with an open update cycle (idea units through `resolveSiteIdeas`): outside this leaf. The read-only answer covers sites with no open cycle and says so when asked about another site.

Exclusions and their owners:

- The preview that prints the answer: `predeploy-replan-route`.
- Adding a missing input to the finished-unit check: `replan-walk`.
- Any change to what content prep emits or deletes: none. This leaf changes when the decision can be asked, not the decision.

Dependencies: none.

### Review corrections

This leaf was added after slot B's implementer review (chart `slots/leaf-review-B.md`, F7, agreed (A,B)): the preview needs content prep's real answer, no read-only selector exists, and the leaf that needs it comes before the leaf that owned content prep's files. Slot B then checked this leaf's text (chart `slots/final-shape-B.md`). One correction made, agreed (A,B): the outcome store sits at the network root and the answer keeps the whole network's request scope, with a sibling-site arm in criterion 3 (F13). No held disagreement.
