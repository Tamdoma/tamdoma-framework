# Design: batch-library-map

## Binding decisions, verbatim

Copied from chart `issues/chart/batch-library-selection` and the earlier records it carries. Each block is the record's text as written.

### Signposts (forks/signposts.md), taken by the operator

Operator, 2026-11-09 (door pane t3k), verbatim: "1a | 2a | 3a | 4a | 5a - but you can spend money on tests if it's cheap | 7b | n1 what you recommend, I want to find those wins, do the tests | n2 yes, outside."

Operator, 2026-11-10 (door pane t3k), verbatim, answering the split round that asked question 6 and the reach conflict again: "1a, 2b, 3 - this repo only. Seed the issue into akrogon if needed"

- 1: 1a. Remove a whole class of repeat failures first, then run time, then tokens.
- 2: 2a, confirmed 2026-11-10 as "this repo only". A finding that needs a change in akrogon is filed there as a seed (seed-issue) and is never charted in this session.
- 3: 3a. A fragile part may be replaced by a simpler one when its existing proofs still pass.
- 4: 4a. A guard goes with the part it guarded, and the leaf names what still catches the failure.
- 5: 5a with the operator's change: cheap paid tests are allowed, inside N1.
- 6: answered 2026-11-10 by split option 2b. A network still being built must be able to receive fixes. A live network stays as it is.
- 7: 7b. Every win found is charted.

Operator, 2026-11-11 (door pane t3k), verbatim, with the answer to round 2 of writer-checker-rule-source (its forks/transport.md): "Something to think about. Do we even need that many scripts and checkers all over the place? They're just blocking everything all the time. I think we need to reduce the overall complexity of the framework because the new models are so good so that we don't constrain them too much by deterministic code that is pointless. What do you think?" Then, answering round 3 of that chart (its forks/check-reduction.md), question 1 option 1a: "1a | 2a | 3a | 4a | 5a"

- Direction for the rest of the session: a rule a chart touches must first earn its place under the operator's check-retirement decision of 2026-10-16 (issues/chart/agent-latitude/forks/check-retirement.md): a blocking check names the outcome it prevents and one valid variation it accepts, and the operator decides every change to what blocks. A rule that does not earn its place is deleted with its check and its instruction text.

How they bind this leaf: 1a ranks the work (two lists that drift are a repeat failure class, tokens come last). 3a allows replacing the second list when the existing proofs still pass. The direction on checks means this leaf adds no blocking check: nothing new refuses a skill, and no check compares two lists. 2, 5, 6 and 7 do not apply: no akrogon change, no paid call and no network is touched.

### Single library map (issues/closed/skill-lane-rebuild/skill-injection/injector-and-routes/design.md), taken by the operator

Operator 2026-09-12: "9a". Keep `context_loading` as the single subroutine-to-libraries map. The 48 skills that only carry a flat `libraries.required` list get a `context_loading` table in the injection issue so no skill injects its full library set by default.

Operator 2026-09-12: "11c". The route lives in the skill. Each skill's frontmatter declares named routes (`routes: {default: [...], <name>: [...]}`). A blueprint phase names a route by name only, or nothing, which means `default`. The handoff carries no subroutines or libraries. The injector script selects subroutine files from the skill's routes, the phase's route name and handoff data (unit types present, repair field present); conditional per-unit lines in batch skills stay data-driven. The hook checks only that the named route exists in the skill. No path where the model chooses. Q13 closes with this: undeclared phases get the skill's default route, so the 62 undeclared phases need no work. Foreclosed: route on the blueprint phase record (11a); checked copy on the handoff (11b); blocking undeclared phases (13a).

How they bind this leaf: the parent's `context_loading` is the one list. The builder selects by handoff data. The handoff gains no field.

### Delivery of the starting text (issues/chart/fork-context-size/CHART.md, Forks taken), 2026-10-04

- [delivery](forks/delivery.md): 2026-10-04, paged injection, 10 lines of 28,000 chars (280K), L1 superseded for page lines, no snapshot.
- [overflow](forks/overflow.md): 2026-10-04, 12a 13a 14a 15a. Two checks (handoff validation, every page), clear reason words, slot release via failure hook, prep regroups with a size helper, repair splits by size, long lines fail, dead rule replaced.
- [component-build split](forks/component-build-split.md): 2026-10-04, 9a 10a 11a 16a. One owner phase per job: shared-file jobs in phases that run alone, 6 subroutines moved out of the whole default, finalize split into once-each steps, verification-gates split into 3 gates with prohibitions as a writer library, offer skip lines for Tailwind and Layouts.
- [checks and acceptance](forks/checks-acceptance.md): 2026-10-04, 31a 32a 33a. Live check in the completion path compares page fingerprint lines, failed runs stop with a reason word, static coverage in hooks:verify (contracts:verify added), scripted and hand acceptance on an installed host, tenth page warns.

How they bind this leaf: section order, the ten pages, the fit and its reason words and the fingerprint lines stay as they are. `libraries/prohibitions.md` stays a library the page-assembly writer receives. Excluded here: the other taken forks of that chart (routeless phases, scope, Direct-mode route, extension contributions, leftover owners), which this change does not touch.

### Selection (forks/selection.md), A's picks under autopilot

A's picks, 2026-11-11, autopilot. These are A's answers, not operator words.

- Q1: 1a. Reason: one list for one fact, restoring the operator's 2026-09-12 decision 9a, and the fix is a deletion. Signpost: remove a whole class of repeat failures first. Rejected: 1b keeps two sources, 1c keeps the disagreement.
- Q2: 2a. Reason: today's worker text is the one the recordings and real sites were built with, and five of the six entries are read only by batch workers. Signpost: a fragile part may be replaced when its existing proofs still pass. Rejected: 2b drops required guidance and ages recordings, 2c saves nothing.
- Q3: 3a. Reason: single-pack loading needs a category input that is not established, and the worker forbids library reads. Rejected: 3b.
- Q4: 4a. Reason: the change is which sections are printed, a render shows it exactly, the two check subroutines name no rule pack, and no machinery exists to run the check worker live. Signpost: free proofs first. Rejected: 4b. Standing dissent, B: a render proves which instructions arrived and not that the changed check worker still finds a defect and accepts a valid variation.

Binding decisions for the leaf:

1. A batch run takes its libraries from the parent's `context_loading`: the always set, then the libraries of each subroutine its unit types and repair kinds select, deduplicated in encounter order. A repair that also carries a unit type selects both subroutines.
2. A batch run with no selected subroutine prints the always set only, never the parent's full-mode list.
3. `batch.libraries` is removed from every worker skill, from the builder's frontmatter type, from `replay-injection.sh` and from test fixtures. No check is added that compares two lists.
4. The parent entries for `phases/page-assembly`, `phases/content-extraction`, `targeted/failing-checks`, `targeted/missing-fields` and `targeted/rendered-review` in dev-build-astro become what an assemble or extract worker prints today beyond the always set, in today's order. `libraries/astro-syntax-quickref.md` stays in the always set. `../_shared/libraries/html-artifact-fidelity.md` is added to the parent's library inventory.
5. The parent entries for `targeted/apply-site-annotations`, `checks/universal`, `checks/quality-criteria` and `checks/category-rules` stay as they are.
6. Proof is free: rendered library sections before and after, bytes recorded. No model call, no token figure derived from bytes.

Drawing of the chosen option 1a, verbatim from the round:

```text
1a
+----------------------+
| parent map           |
|   job -> libraries   |
|        |             |
|  normal run + batch  |
+----------------------+
```

Wording corrections from B's rebuttal, accepted by A as restatements: no-libraries workers and explicit empty lists stay valid, the builder treats an absent entry as empty, and the existing map coverage still rejects missing assignments where it applies (R2). 2a preserves assemble and extract library content and order and changes check and untyped site-annotations loading (R3). Category transport is unproven, not impossible (R4). The key is removed from live worker declarations, the reader type, the replay logic and synthetic fixtures, found by syntax as well as by the literal string (R5).

Held disagreement carried into this leaf: B holds 4b. This leaf proves which text a check worker receives. It does not prove that a `universal` or `quality-criteria` check worker judges as before without the six rule packs.

### Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

How its rules apply here:

- No auth, backend mutation or secret is in scope.
- Each done-criterion is proven by a render or by the builder's own output, the cheapest test that catches its failure. A render is a real invocation of the builder (`inject-context.ts --render` or `buildContext`) on a handoff file.
- Tests exist only as proofs of the done-criteria. The handoffs for check batches and repair batches are small files the leaf's own tests write in a temp folder. That is test input, not machinery.
- New behavior shows one deliberate break turning its test red. For criterion 4 the break is the old batch branch put back in `buildContext`: the `universal` case then shows the six packs and its check turns red. The break is proof guidance and is not part of the criterion. (A,B)
- Tests read the source they check. A test that needs "what the parent map says" reads the parent's frontmatter. It keeps no hand-copied list of another file's entries, except the fixed expected result of a recorded handoff (the nine and two library sections), which is the independent expected result of criterion 3.
- Recorded-output rule: the page-assembly and extraction prompts have recordings. Their model-facing input does not change, shown by the byte-identical render of criterion 3, so no recording is made again and no fresh call is needed. The check workers' starting text does change. No recording of a check worker exists and no criterion of this leaf runs a model stage, so no fresh call is made (fork Q4, 4a). What stays unproven is stated under the held disagreement above.
- No prompt hash and no prose format is pinned by a kept test. The byte-identical comparison of criterion 3 is done once and written into the implementation report.
- A fix found in another leaf's code follows the in-branch rule only with a fail-first test in the owning code's tests. None is foreseen.

## Leaf architecture

### Owned surfaces

- `.claude/skills/_shared/scripts/context-build.ts`: the `Frontmatter` type loses `batch.libraries`. In `buildContext` the library list for a parent with `context_loading` becomes: `always.libraries`, then, when `selected` is not empty, the `libraries` of each selected entry of `targets.subroutines`, else for a batch run nothing, else `targets.full.libraries`. The existing `new Set` keeps each file once in first-met order. The branch for a parent without `context_loading` (`libraries.required` whole) is unchanged.
- `.claude/skills/_shared/scripts/replay-injection.sh`: its inline copy of the same expression follows the same rule. The script removes its two temp files on exit and leaves a third, `$INJECTED.list`. Its exit cleanup covers that file too, so the replay runs of criterion 7 leave nothing behind. (A,B)
- `.claude/skills/dev-build-astro/SKILL.md`, frontmatter only:
  - `libraries.required` gains `../_shared/libraries/html-artifact-fidelity.md` with a purpose line. Precedent for a `../_shared/` path in an inventory and a map: `test-audit-design-impeccable/SKILL.md`.
  - `phases/page-assembly`, `targeted/failing-checks`, `targeted/rendered-review`: `libraries/content-collections-guide.md`, `libraries/content-separation-patterns.md`, `libraries/islands-patterns.md`, `libraries/mockup-to-components-guide.md`, `libraries/seo-structured-data.md`, `libraries/schema-graph-rendering.md`, `libraries/prohibitions.md`, `../_shared/libraries/html-artifact-fidelity.md`, in this order.
  - `phases/content-extraction`, `targeted/missing-fields`: `libraries/content-separation-patterns.md`.
  - `always`, `targets.full`, `targeted/apply-site-annotations` and every other entry: unchanged.
- Worker skills that declare `libraries` under `batch`: dev-assemble-batch, dev-extract-batch, test-check-batch, test-schema-batch, test-meta-tag-batch, arch-template-build-batch (lists), design-compose-batch, design-variant-batch, test-rendered-satellite-batch (empty lists). The key is deleted. Nothing else in these files changes. This list is the charting inventory of 2026-11-11. The implementer repeats the search by YAML shape.
- Test code and fixtures that build or read the key: `.claude/hooks/tests/context-paging-walk.test.ts` (the `fm.batch?.libraries` line in its declared-file walk), the fat-library worker in `.claude/hooks/tests/batch-size-fit.test.ts`, `.claude/hooks/tests/fixtures/size-fit/size-fit-batch/SKILL.md` and `size-fit-parent/SKILL.md` (the pad library and the prose that explains it), and the synthetic frontmatter in `slot-render.test.ts`, `step-commit.test.ts`, `batch-scripts.test.ts` and `handoff-fit.test.ts`.
- `.claude/hooks/tests/context-loading-coverage.md`: regenerated by `bun .claude/hooks/tests/scan-context-loading.ts` (without `--check` it writes the file).
- The leaf's own tests for criteria 1, 2, 4, 5, 7 and 8, placed with the existing hook tests.

### Literal interfaces

- Render command, run at the repo root with repo-relative paths: `bun .claude/skills/_shared/scripts/inject-context.ts --render meta-batch-slot-1 <handoff.json>`.
- Recorded assemble handoff: `.claude/hooks/tests/fixtures/schema-spine/recordings/worker/handoff.json` (worker `dev-assemble-batch`, four `page` units). At the base it renders 150,386 bytes with these library sections in order: `libraries/astro-syntax-quickref.md`, `libraries/content-collections-guide.md`, `libraries/content-separation-patterns.md`, `libraries/islands-patterns.md`, `libraries/mockup-to-components-guide.md`, `libraries/seo-structured-data.md`, `libraries/schema-graph-rendering.md`, `libraries/prohibitions.md`, `../_shared/libraries/html-artifact-fidelity.md`.
- Recorded extract handoff: `.claude/hooks/tests/fixtures/writer-proof/recordings/extract/handoff.json` (worker `dev-extract-batch`, two `page` units). At the base it renders 80,286 bytes with `libraries/astro-syntax-quickref.md` and `libraries/content-separation-patterns.md`.
- Worker maps that select parent subroutines, unchanged: `batch.units` and `batch.repairs` in each worker's frontmatter. dev-assemble-batch: unit `page` to `phases/page-assembly`, repairs `failing_checks` to `targeted/failing-checks`, `rendered_review` to `targeted/rendered-review`, `site_annotations` to `targeted/apply-site-annotations`. dev-extract-batch: unit `page` to `phases/content-extraction`, repair `missing_fields` to `targeted/missing-fields`. test-check-batch: units `universal`, `quality-criteria`, `category-rules` to `checks/universal`, `checks/quality-criteria`, `checks/category-rules` of test-audit-deliverable.
- Library-file bytes at the base, for criterion 10. The metric is the sum of the selected library files' byte sizes. It leaves out the rendered section headers, separators and page fingerprints, so it differs from the rendered section bytes (84,671 for the nine assemble sections) and from the whole-render figures of criterion 3 (A,B): assemble 84,229, extract 35,793, each check kind 33,040, site-annotations repair 84,229. Expected after: assemble 84,229, extract 35,793, `universal` 0, `quality-criteria` 0, `category-rules` 33,040, site-annotations repair with the `page` unit type 84,229 and without a unit type 54,340.

### State the change alters, and who relies on it

- Library choice of a batch run. Consumer: `buildSlotRender` and `buildContext` callers, which are the injector (`inject-context.ts`), handoff admission (`validate-handoff-schema.ts`) and the size fit (`batch-size-fit.ts` `fitSlot`). All of them call the builder, so they follow without their own change. Decision: no second selection is written anywhere.
- Shared text of a batch. Consumer: `batch-size-fit.ts` `probeFit`, which renders a handoff with no work items and reports `handoff-over-limit batch=shared`. After the change a library on a subroutine entry is no longer part of that shared text. It is measured when `fitSlot` renders the first candidate batch that selects it (callers in `batch-lane.ts`). Decision: accepted. The fat-library case keeps its `handoff-over-limit batch=shared` result by declaring its file on the fixture parent's always set. An oversized library on a subroutine entry is refused by the existing candidate fit, which for a one-unit batch reports `unit-over-limit`. No reason word is added or changed. `fitSlot` and `emitHandoffs` in `batch-lane.ts` write handoffs to a temporary stage, remove it afterwards and publish to the requested handoff folder only when every check passed. That staging is unchanged, so criterion 8 speaks of published handoffs. (A,B)
- A batch run with no work items. Consumer: `probeFit`. Decision 2: it prints the always set only. Without this rule the non-batch fallback to `targets.full` would print the parent's whole full-mode list into the probe.
- A worker frontmatter that still carries `libraries` under `batch`. Consumer: none after the change. The builder ignores unknown keys, as today. Decision: nothing new refuses it (signposts direction on checks, fork decision 3).
- A subroutine with no entry in the parent map (design-compose-batch's unit subroutines). Consumer: `buildContext`, which reads a missing entry as no libraries. Unchanged. The existing scanner still reports missing assignments where it applies today.
- The declared-file walk in `context-paging-walk.test.ts`. It reads the parent's inventory and map, so with the batch line removed it still reaches every library a batch worker prints, the fidelity library included once the inventory names it.
- Recordings of assemble and extract prompts. Consumer: the recording replay tests. Decision: their input text is unchanged (criterion 3), so they stay valid.

### Exclusions, with owners

- One rule pack by deliverable category, one section-pattern file by business scope, the fidelity library only for units with `fidelity_source`: recorded in the chart's Off route. Each needs its deciding fact carried in the handoff first.
- The size of the libraries themselves: owned by `skill-model-rewrite`.
- A cache-friendly layout of the starting text: recorded in the chart's Off route.
- A live run of a check worker: not in this leaf (fork Q4, B's dissent recorded above).
- The Work sections of the worker skills: unchanged. They already say the injected context carries the parent's libraries.

### Dependencies

None. No prerequisite leaf, no input, no grant.
