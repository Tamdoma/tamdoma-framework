# Slot C: K4 contradictions, blind round

Read 2026-10-05 at main `852bf22ef`. Paths are under `.claude/` unless they start with `slots/` or `forks/`. Short skill paths are under `skills/`.

Evidence tier for everything below: better-than-training, repository, read 2026-10-05, unless marked. The sample counts in section 1 are model tier: three read-only agents, one per skill. I re-read about 45 of their line cites and all matched. I did not re-judge every class.

## 1. Finding

### Sample (three skills, not arch-create-ia)

| Skill | Characters | TRUE | UNSURE | LOOK-ALIKE | TRUE with repo evidence for a side |
|---|---|---|---|---|---|
| `design-create-design-system` | 49,394 | 8 | 5 | 8 | 7 (1 weak) |
| `test-verify` | 67,640 | 6 | 3 | 8 | 5 |
| `arch-create-wireframe` | 84,098 | 8 | 7 | 6 | 3 (1 weak) |
| Total | 201,132 | 22 | 15 | 22 | 15 |

- F1 Rate: about 1 true contradiction per 9,000 characters. Skill markdown is 5.19 MB (985 files). A straight scale gives about 570. Large data-like skills will hold fewer, so my estimate is 300 to 600 true ones. The chart's "about 200 to a few hundred" is low.
- F2 Look-alikes are as common as true ones (22 and 22). A finder that does not classify doubles the list.
- F3 About one third of the true ones have no repo evidence for either side (7 of 22).
- F4 Each sample also found 3 to 6 cross-boundary mismatches when the brief asked for them. Examples: blueprint names the wireframe file `[template-type].md` (`workspaces/website/blueprints/local-business-website.md:670`) and the skill writes `wireframes/<wireframe_stem>.md` (`arch-create-wireframe/kit/process-wireframing.md:133`). The design-system skill says large text is 18px (`design-create-design-system/kit/quickref.md:43`) and the shared code says 24px (`test-audit-satellite-network/scripts/contrast-core.ts:217-218`).
- F5 Cost per skill of this size: about 120K to 140K tokens and 4 to 5 minutes.

True examples, one per skill:
- `design-create-design-system/subroutines/tokens/color-system.md:46` "Info (blue family)" against `libraries/tailwind-colors.md:136` "Info | cyan-600".
- `test-verify/subroutines/verify/invariant-adherence.md:43` "must hard-fail with `HALT:`" against `:49` "FAIL if ... uses an unsupported recipe kind".
- `arch-create-wireframe/SKILL.md:129` "Only definition ... is batched" against `subroutines/prep/compute-template-batches.md:36` "Only the definition and pattern-referencing steps".

Look-alike example: `test-verify/subroutines/verify/render-coverage.md:52` halts on a missing dist and `meta-content-coverage.md:64` fails on it. They are three runners with their own rules.

### Options

- O1a The rewriter reports contradictions while rewriting.
- O1b The 4a auditor reports them from the diff.
- O1c A read-only scan before the rewrite, by an agent that is not the rewriter. It reads every markdown file of the skill and returns candidates with both sides quoted, a class (true, look-alike, unsure) and the evidence found for a side.

Recommended: O1c, with O1a and O1b as late catches. A late catch stops that hunk, becomes a list row, and is fixed in its own commit under the rewrite.

Cross-skill and skill-vs-blueprint: the same scan brief carries two fixed checks.
- X1 Every blueprint that dispatches the skill: route, inputs, output paths, file names.
- X2 Every producer and consumer joined by a handoff key or deliverable path: path, heading, column, value form.
Rows that touch two skills go to one shared list (section 5).

### Pitfalls

- P1 One reader misses things. The prototype found 8 on arch-create-ia and later rounds found C10 and five more tensions (`CHART.md`, Contradictions found). Removed in part: run the scan on arch-create-ia first and count how many of the known items it finds. That gives a measured miss rate before the scan is trusted elsewhere.
- P2 Look-alikes get "fixed" and a real distinction is lost. Removed: a row is fixed only when classed true. Unsure and look-alike rows change nothing, and the rewriter is told to keep both sentences apart.
- P3 Wrong line numbers. Removed: the brief requires re-reading each cited line, and the list is checked by script (file exists, line holds the quote).
- P4 O1a alone mixes finding with rewriting. That is the judgement that lost 30 facts in the prototype.

## 2. Deciding

### Options

- O2a The operator picks every side.
- O2b An agent proposes a side from an evidence order. The operator approves one list per skill.
- O2c As O2b, and the operator must answer only the rows that have no evidence. The other rows are shown and can be vetoed.

Recommended: O2c.

Evidence order. A proposed side needs the highest tier that exists, with file:line.
- E1 Code that enforces or consumes the value: validator, verifier script, hook.
- E2 A test or fixture that expects it.
- E3 A consumer in another skill, a blueprint or the handoff schema.
- E4 Inside the skill: the contract file over an example, the specific file over a summary.
- E5 A dated outside source, for domain facts only (scope 5a rule).
- E6 None.

Rules:
- R1 E1 to E3 rows: an agent other than the proposer confirms the cite. The operator sees the list and may veto.
- R2 E4 rows are shown one by one. Agreement inside the skill is weak evidence.
- R3 E6 rows need the operator. They are grouped by concept across skills so one answer covers many rows. Until answered, both sentences stay as they are and the row is recorded as open on that skill.
- R4 Text is fixed toward enforced behaviour. If the text looks right and the code looks wrong, the row is filed as a code issue and stays out of this chart.

Evidence for R4: `test-verify/subroutines/verify/invariant-adherence.md:43` says HALT. The fixture expects FAIL (`test-verify/kit/fixtures/invariant-adherence/unsupported-recipe/case.json:17`) and the fixture runner returns FAIL (`test-verify/scripts/verify-invariant-adherence-fixtures.ts:87`). Whether HALT was the intent cannot be read from the repo.

Load on the operator: about one third of true rows are E6 (F3). At 300 to 600 rows that is 100 to 200 answers before grouping.

### Pitfalls

- P5 "Code wins" hides a code bug. Removed by R4: the row is filed, not silently closed.
- P6 E6 rows block a skill forever. Removed by R3. This conflicts with the lock "every contradiction found is fixed". See Q1.
- P7 The agent invents evidence. Removed by R1 and the cite check in P3.

## 3. Commit shape

### Options

- O3a One commit per skill holding all its fixes.
- O3b One commit per list row. The commit holds every occurrence of that row, including other skills and blueprint lines.
- O3c Fixes inside the rewrite commit. Excluded by scope 5a.

Recommended: O3b, all before the skill's base commit. It matches the stale-fact rule in scope 5a ("each line one fact with every occurrence"). A cross-skill row is committed once, before the earlier of the two rewrites.

How the 4a audit treats it:
- A1 Fix commits are outside the rewrite diff. The rewrite diff starts at the base commit, which is after the fixes.
- A2 Each fix commit gets its own small check by the independent agent: it touches only the lines named in the approved row, and the result states the approved side.
- A3 The skill's tests run on each fix commit.
- A4 The size baseline is measured at the base commit. Fixes do not count as saving.

### Pitfalls

- P8 Many small commits. At 6 to 8 per skill this is acceptable. O3a makes a veto or a revert of one row hard.
- P9 A fix edits a parsed table or a byte-stable template. Allowed, because scope 3a limits the rewrite and not the fixes. Removed as a risk by A3.

## 4. Test-pinned

Real cases:
- T1 `handoff.inputs.pages[i].pageType` holds two vocabularies in one skill, both pinned. The ecommerce fixture uses `CUSTOM` for the homepage (`design-create-components/kit/fixtures/ecommerce-coverage/shop-positive/handoff.json:12`). The local-business fixture uses `homepage` (`.../local-business-coverage/plb-plumbing-positive/handoff.json:10`), and the verifier hardcodes `homepage` and `service-detail` (`design-create-components/scripts/verify-local-business-coverage.ts:141-143`). arch-create-ia says the homepage is `CUSTOM` (`arch-create-ia/kit/contracts.md:142`). With IA output as written, the local-business contract never triggers. Any fix changes a verifier or fixtures.
- T2 The HALT or FAIL case in section 2. The fixture pins FAIL. A separate check requires the string `INV_UNSUPPORTED_RECIPE_KIND` to stay in the text (`test-verify/scripts/verify-spec-contracts.ts`, `checkInvariantAdherenceSpec`). Fixing toward FAIL passes. Deleting the HALT sentence fails.
- T3 `test-verify/scripts/verify-spec-contracts.ts` also pins literal phrases such as "60 characters" and whole `coverage_basis:` lines. These are protected text (K3).
- T4 Not pinned: the stale `rel=next/prev` text. No `.ts`, `.js` or `.json` file under `.claude/` contains it.

### Options

- O4a Tests win. The pinned side is kept even when wrong.
- O4b Fix-all wins. Tests change whenever needed.
- O4c By case. If the pinned side is the chosen side, fix the other occurrences and leave tests alone. If the pinned side is the wrong side, the fix commit changes the text and the test or fixture together, and that row needs its own operator approval.

Recommended: O4c, with one hard rule. A rewrite commit contains no test, fixture or code file. A path filter on the diff checks this. "Passes all existing tests" then means the tests as they stand at the base commit, after approved fixes.

### Pitfalls

- P10 Tests are edited to make a rewrite pass. Removed by the path-filter rule.
- P11 O4a keeps T1 broken forever, against the "fix all" lock.
- P12 A pinned-wrong fix changes product behaviour. Removed by per-row operator approval.

## 5. Joining stale facts

### Options

- O5a Two lists and two approval flows.
- O5b One list per skill with a kind column, one approval flow. One shared list for rows that touch more than one skill or a blueprint.

Recommended: O5b. Row fields: id, kind (contradiction, stale fact, wrong fact), every occurrence, both sides, proposed side, evidence tier and cite, tests affected. The kinds differ only in the evidence they need: repo evidence for a contradiction, a dated outside source for a stale fact (scope 5a).

Evidence: S1 is already both kinds. It is a stale fact in arch-create-ia and it drives a check in test-audit-technical-seo (`CHART.md`, Stale facts found).

### Pitfalls

- P13 A cross-skill row is approved twice with different sides. Removed: such rows live only in the shared list, and skill lists refer to them by id.
- P14 Stale facts get approved on repo evidence alone. Removed: the kind column sets the required evidence.

## 6. Pilot order and C10

### C10 side

Recommended: the `kit/contracts.md:135-137` form. `CUSTOM`, `SECONDARY`, or the row's TYPE name in uppercase. The 31 lowercase template rows change to the TYPE name.

Evidence:
- V1 The consumer reads that form: `design-create-compositions/subroutines/prep/page-planner.md:54,63-65` ("Named template (SERVICE, LOCATION, PRODUCT, etc.)").
- V2 `design-create-components/kit/contracts.md:83`: "Treat canonical IA tokens as uppercase". The verifier uppercases before matching (`design-create-components/scripts/verify-ecommerce-coverage.ts:143`).
- V3 The handoff schema example uses `CUSTOM` (`workflow/orchestrator/handoff-schema.md:386`).
- V4 The lowercase names are write-content's `unit_type` values, a different field (`write-content/kit/contracts.md:370`).
- V5 arch-create-wireframe never reads `pageType`. It keys on TYPE (agent finding, model tier).

Options not recommended: lowercase everywhere (breaks V1 and V2), or accept both (hides the contradiction and leaves the checker rule loose).

Not settled by this choice: T1. It is a new cross-skill row and belongs to the design-create-components list. It does not block the IA checker.

### Order

1. Scan arch-create-ia (also the miss-rate test, P1).
2. Build the list: C1-C8, C10, the extra tensions in `CHART.md`, S1, S2.
3. Operator approval.
4. Fix commits, tests on each.
5. IA checker built with the pageType rule against the fixed contracts.
6. Base commit named. Sizes measured.
7. Three before-runs.
8. Rewrite, 4a audit loop, three after-runs.

The baseline is taken after the fixes. A checker rule on a contradicted table fails the before-runs or passes them by chance (`slots/ia-check-C.md:12`).

### Pitfalls

- P15 No run shows what the fixes themselves changed. Accepted: fix commits are judged by evidence and approval, not by runs. Pre-fix runs would cost three more runs and the checker could not judge pageType on them.
- P16 `slots/probe-repair.patch` will not apply cleanly after fixes to files it rewrites. The templates are safe, because the probe left them unchanged. The 15.1% figure must be measured again.

## 7. Missed

- M1 A third kind: wrong facts. One statement against arithmetic, with no second sentence and no date. `design-create-design-system/libraries/wcag-contrast.md:34` gives Green 600 `#16a34a` on white as 4.5:1. I computed 3.30:1 with the WCAG formula. `libraries/tailwind-colors.md:178` labels `#0d9488` as 4.5:1 and it computes to 3.74:1. Recommended: same list, kind "wrong fact", evidence is the computation.
- M2 One side can sit outside markdown. `design-create-design-system/kit/pattern-brief-template.yaml:56` says fonts "MUST be Google Font" and `SKILL.md:261` says there is no preferred provider. The scan must read kit YAML and JSON templates too.
- M3 Dead text. `design-create-design-system/SKILL.md:319` serves a `per-site-design-system` phase. A test lists that token as one that must be absent from the blueprint (`workflow/scripts/test-satellite-network-blueprint.ts:91`). Under 1a the rewrite must keep this text. It needs its own decision (Q2).
- M4 A repeating class: step pointers. "Invoke during Step 6" (`arch-create-wireframe/subroutines/patterns/section-referencing.md:9`) points at the wrong step (`kit/process-wireframing.md:118,131`). C5 is the same class. Fixing each pointer leaves the class in place. Naming steps instead of numbering them is a style change and belongs to K5 and the authoring leaf.
- M5 The count changes the plan size. At 300 to 600 true rows, scanning and fixing is a workload of the same order as the rewrite.

## 8. Operator questions

- Q1 A true contradiction with no evidence and no operator answer yet: may the skill be rewritten with both sentences kept and the row recorded as open? Recommended: yes. The other choice is that the skill waits.
- Q2 Dead text (M3): remove it in a fix commit with evidence that nothing reaches it, or keep it? Recommended: remove, as a list row.
- Q3 T1: which vocabulary does `inputs.pages[i].pageType` carry? This needs a verifier or fixture change either way.

## 9. Result

Recommended: scan before the rewrite (O1c), agent proposes by evidence order and the operator answers only no-evidence rows (O2c), one commit per row before the base commit (O3b), tests change only inside approved fix commits (O4c), one list with a kind column (O5b), C10 takes the `kit/contracts.md` uppercase form, and the baseline is taken after the fixes. The main new fact is the count: about 1 true contradiction per 9,000 characters, so 300 to 600 across the skills, with about one third needing an operator answer.
