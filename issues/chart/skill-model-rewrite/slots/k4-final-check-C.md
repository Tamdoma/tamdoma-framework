# Slot C: K4 final-shape check (answers 3 and 5a)

Read 2026-10-05 at main `852bf22ef`. Disagreements only. Paths are under `.claude/skills/` unless they start with `forks/`, `slots/` or `workflow/`.

## 1. Answer 3: guard without a human

### Sign-off
- G1 The second agent from answer 1a signs. For a row that changes a test, a fixture or byte-stable client text, it may sign only when the row is proven by code, a test or a confirmed same-field consumer (`forks/contradictions.md:20`). A weaker row never changes a test.

### What the row records
- G2 The old expectation and the new one, both verbatim. The evidence cite. The command that runs the affected test. The two results in G3.

### What stops a test being weakened
- G3 Two scripted runs per row, both recorded.
  - Old test on new text fails. This proves the test had to change. If it passes, the test file is not touched.
  - New test on old text fails. This proves the new test still pins the fixed sentence. A test weakened until it accepts anything passes on the old text and is rejected here.
- G4 A count check on the diff of test and fixture files: the number of test cases, assertions and fixture cases does not go down.
- G5 Byte-stable client text: the diff holds only the replacement named in the row. If a parser reads that text, its test runs on the fix commit.

G3 and G4 are scripts with an exit code. No judgement is needed, so no human is needed.

### Dead text
- G6 Not safe with no human. Recommended: no dead-text removal in this chart. The rows stay on the list as a named gap for K11.
- Reason 1: the framework cannot see consumer projects. No repo evidence can show that no project will resume an old phase.
- Reason 2: the one example so far is not dead. `design-create-design-system/SKILL.md:104-105` still routes it (`slots/contradictions-merged.md`, section 4, D4).
- Cost of keeping it: the characters stay. 1a keeps them anyway. Cost of a wrong removal: a resumed project loses its instructions.
- One exception that is safe: text that a framework test already requires to be absent.

## 2. No personal approvals anywhere

### Wrong facts (4a) and stale facts (scope 5a)
- H1 Wrong-by-math rows need no human. The computation is the evidence.
- H2 Stale facts: scope 5a says "The operator approves one list, line by line" (`forks/scope.md`, Answer 5a). If answer 3 replaces that, the guard is: the row quotes the dated primary source, and the second agent reads the source again and confirms the quote. A row with no quote is not fixed. Leaving a stale fact unfixed breaks no lock.

### No-evidence contradiction rows
Options:
- O1 Leave both sentences. Breaks the lock "fixed, not kept".
- O2 The agent picks by judgement. A preference becomes policy on 150 to 250 rows.
- O3 A fixed tie-break order, applied by script where possible, each pick recorded.

Recommended: O3, in this order.
1. The side edited later wins, when `git blame` gives the two lines different dates.
2. If the dates are equal: the contract or kit file wins over an example, summary or checklist.
3. If still undecided: the row stays open and that work waits (answer 2a). This is the only place a human is still needed.

Evidence for step 1. I ran `git blame` on 10 rows where code or a consumer already proves a side. The dates differed on 4, and the later line was the proven side on all 4:
- `design-create-design-system/SKILL.md:318` (2026-08-31) over `subroutines/finalize/brand-tokens.md:9` (2026-04-20).
- `test-verify/SKILL.md:287` (2026-09-14) over `SKILL.md:146` (2026-04-20).
- `test-verify/subroutines/verify/redirect-continuity.md:9` (2026-07-24) over `SKILL.md:161` (2026-04-20).
- `test-audit-satellite-network/scripts/contrast-core.ts:217` (2026-09-27) over `design-create-design-system/kit/quickref.md:43` (2026-07-22).
The dates were equal on the other 6, including C10. So step 1 decides fewer than half the rows. Ten rows is a small sample.

Failures this invites, and what limits them:
- H3 A later edit can be a bulk reformat, not a decision. The script reads the commit that last changed the words of the line, ignoring whitespace and moved lines (`git blame -w -M`).
- H4 A wrong pick changes model behaviour while every test stays green. No run shows it, because the before-runs come after the fixes. Limit: every tie-break commit carries a fixed tag in its message, so one `git log --grep` lists them all for a later skim, and each is one revertable commit.
- H5 The rule must keep earning trust. On every row that has evidence, the script also records what the tie-break would have picked. If agreement drops below the 4 of 4 seen here, the rule is stopped and the rows wait.
- H6 File rank alone is not a safe rule. `SKILL.md` was the wrong side in two of the rows above.

## 3. Answer 5a: can TYPE serve the three consumers?

No, not for every value. TYPE names the template family. It does not name single pages.

TYPE values by scope: `arch-create-ia/kit/contracts.md:11-47`.

| Consumer | Values TYPE gives | Values TYPE cannot express |
|---|---|---|
| `write-content/subroutines/prep/extract-unit-specs.md:602-620` | `homepage` (HOME), `service-*` (SERVICE), `location-*` (LOCATION), `service-area-*` (SERVICE-AREA), `solution-*`, `industry-*`, `product-*`, `category-*`, buying guide, comparison, cart and checkout (FUNCTIONAL) | `about`, `contact`, `privacy, terms`, `pricing`, `case-study-*` |
| `dev-build-astro/subroutines/phases/page-assembly.md:131-136` | All four rows | None |
| `design-create-components/scripts/verify-local-business-coverage.ts:141-143` | `homepage` (HOME), `service-detail` (SERVICE) | `industry-detail` |

- J1 write-content. About, contact, privacy and terms all have TYPE SECONDARY (`arch-create-ia/kit/contracts.md:22`). They need three different unit subroutines (`extract-unit-specs.md:606-607,611`). Pricing has TYPE CUSTOM. A case study has TYPE RESOURCE, the same as a blog post (`:614-615`). These rows need the page URL or slug as well as TYPE. The table already matches by name pattern (`service-*`), so the smallest fix is to rename the column from "IA Page Type" and state that single pages are matched by slug.
- J2 page-assembly. TYPE works. HOME, CUSTOM and SECONDARY get a dedicated file and every other TYPE gets a dynamic route. This is a markdown fix. The test pin reads a different sentence (`hooks/tests/page-assembly-fidelity-carrier.test.ts:61`) and is not affected.
- J3 Local verifier. The contract applies to PLB and SAB only (`design-create-components/kit/contracts.md:110`). The local TYPE list has no INDUSTRY (`arch-create-ia/kit/contracts.md:13-22`). So `industry-detail` has no TYPE in the scope where it is checked.
- J4 The verifier's three tokens are not IA values at all. They are write-content's unit-spec page-type keys (`write-content/kit/templates.md:316,320`). The same keys are used as `variant` in `design-create-compositions/subroutines/build/page-composition.md:156`. So "read TYPE" is the wrong repair for this consumer. It reads a third field that already exists under another name.
- J5 The repair is not a text fix. The handoff page entry has no TYPE field (`workflow/orchestrator/handoff-schema.md:386`, fixture `design-create-components/kit/fixtures/local-business-coverage/plb-plumbing-positive/handoff.json:7-12`). The repair changes a handoff field, verifier code, a parsed contract row that the code compares as a literal (`verify-local-business-coverage.ts:141`), five fixtures and `subroutines/analysis/gap-analysis.md:170`.

Recommended: the verifier repair goes to a code leaf, not a K4 fix commit. It changes a gate's input contract and needs its own failing test first. In this chart the row is recorded, the parsed contract row and the trigger sentence stay byte-stable, and design-create-components is rewritten around them. J1 and J2 are markdown fixes and stay in this chart.

## 4. Result

- Answer 3: scripted red-green proof in both directions plus a count check replaces the per-row approval. Dead text is not removed in this chart.
- No approvals anywhere: a later-edit tie-break, checked against rows that have evidence, decides part of the no-evidence rows. The rest still wait.
- Answer 5a needs a change: TYPE cannot express `about`, `contact`, `privacy`, `terms`, `pricing`, `case-study` or local `industry-detail`. The verifier reads write-content's page-type key, not an IA value, and its repair is a code leaf.
