# Signposts angles, slot C

> Note for A: `INTAKE.md` lists `#1010` under `Provenance` but omits its source body. I read `issues/seeds/1010-satellite-content-writing-cannot-close.md` directly so all nine reports (`#1002`–`#1010`) are covered below; worth appending `#1010` to `INTAKE.md` and checking whether B saw it.

Most of the 2026-12-02 `issue-loops` signposts (`Question` / `Taken`) were shaped for `/learn-issues` staleness, test-harness isolation, cross-repo ownership and legacy migrations. None of those dominate `#1002`–`#1010`: every report here is a live consumer-walk failure inside `framework`. Only `issue-loops` #2 (gate authority), #4 (chart order) and #7 (carried needs N5–N9) carry forward, and #2 needs its mirror side because half of today's set are *under-catching* quality leaks rather than over-strict gates.

## 1. Signposts questions

### 1 · Quality leaks that pass automated gates (`#1004`, `#1006`, `#1007`, `#1008`, `#1009`): fix upstream generation or stack downstream gates?
Five reports passed automated checks and surfaced at copy review or the human gate.
- **1a (recommended)** Eliminate or constrain the upstream input that manufactures the defect first: remove freeform receipt-prone intents on `thank_you` (`#1004`), stop drawing unbacked `research_method` promises (`#1006`), give rank-placement pages covering windows in the planner (`#1008`), and steer image prompts away from high-failure prop-in-use close-ups (`#1009`). Add a downstream check only as a deterministic floor over evidence already collected (`#1007`), never a new LLM veto layer or growing prompt laundry list.
- **1b** Keep current upstream pools and creative latitude intact; add new downstream validators and expanded judge rubrics to catch mismatches during verify and review.
- **1c** Fix only deterministic contract bugs (`#1004`, `#1008`) and leave persona, repetition and visual leaks (`#1006`, `#1007`, `#1009`) to the human gate.
- **Steers:** `#1004`, `#1006`, `#1007`, `#1008`, `#1009` — whether charts shrink upstream surfaces or stack new checkers and judge rules.

### 2 · Walk deadlocks and false fallthroughs (`#1003`, `#1005`, `#1010`): current durable truth and clean exits, or strict historical/quota enforcement?
Three reports stall a walk or trigger expensive external re-research because state transitions lack a safe terminal exit.
- **2a (recommended)** Current durable truth and terminal recovery win: a later valid dispatch covering the same units supersedes an earlier deferral and `TaskStop` cannot stay pinned to a frozen stop snapshot (`#1010`); a permanently withdrawn dilutor with no fitting replacement drops the planned link and opens a reword repair even if page dilutor count falls (`#1003`); unreadable or unresolved paths fail fast as path errors instead of returning `MISSING` and triggering provider discovery (`#1005`). Hand-editing runtime JSON is never an acceptable exit.
- **2b** Keep strict per-attempt reconciliation and dilutor minimums, halting for operator-supplied replacements or adding manual override subcommands.
- **2c** Patch only the single reported branch in each script while keeping all existing deferral, recheck and path-fallback machinery intact.
- **Steers:** `#1003`, `#1005`, `#1010` — decides whether charts simplify gate state around current truth and allow graceful degradation, or layer new escape hatches.

### 3 · Satellite anti-footprint diversity vs. truthfulness and client placement (`#1006`, `#1007`, `#1008`): which invariant yields on collision?
Three satellite reports hit a product trade-off evidence cannot settle: unique windows across sibling review sites vs. printing the client in every rank list (`#1008`), varied persona methods vs. truthful About pages (`#1006`), and zero within-site heading reuse vs. naturally parallel sibling pages (`#1007`).
- **3a (recommended)** Truthfulness and client-in-list placement are hard invariants; diversity adapts inside them. Every rank-placement page prints the client in its ranked list (spending distinct covering windows first, then relaxing window uniqueness or capping rank-placement sites at plan time — never demoting the client link into method prose) (`#1008`); no site claims a `research_method` its pages do not perform, even if that narrows the identity pool (`#1006`); within-site repeat floors block cross-article boilerplate strictly while allowing intentional structural headings on homogeneous page kinds such as provider profiles (`#1007`).
- **3b** Anti-footprint uniqueness is the hard invariant: keep single-cover windows (move extra sites off rank-placement), keep specialized methods and require research to satisfy them, and ban within-site heading repeats uniformly across all page kinds.
- **3c** Surface all three as non-blocking warnings for the human gate rather than enforcing either invariant.
- **Steers:** `#1006`, `#1007`, `#1008` — settles exact edge-case behavior when a client is rank 1 or sites outnumber distinct covering windows, whether specialized personas are pruned, and what `#1007` exempts.

### 4 · Drifted sibling implementations (`#1002`, `#1005`, `#1007`): consolidate to one shared source or apply local point patches?
Several failures come from parallel copies drifting apart: `mockup-paragraph-coverage` missed separator fixes landed in `render-paragraph-coverage` (`#1002`), `build-providers.ts` and `build-pools.ts` resolve paths under conflicting roots (`#1005`), and satellite verify lacks within-site repeat checks already built for website `write-content` (`#1007`).
- **4a (recommended)** Consolidate and delete redundant logic where two surfaces solve the same problem over the same shape (share text normalization across mockup and render paragraph coverage in `#1002`; unify path resolution and cwd rules across `arch-discover-providers` scripts in `#1005`), and keep implementations separate only where the evidence shape genuinely differs (satellite `copy-evidence.json` structured fields vs. website markdown in `#1007`).
- **4b** Patch each reported file locally without touching sibling libraries or callers.
- **4c** Unify all website and satellite coverage and repetition checkers into `_shared/` in one pass.
- **Steers:** `#1002`, `#1005`, `#1007` — controls chart scope, refactoring boundaries and net code deletion vs. duplication.

### 5 · Already-planned networks and consumer local patches (`#1002`, `#1004`, `#1006`, `#1008`): how much backward compatibility?
Stored network plans are drift-locked (`checkDrift` halts `PLAN_DRIFT`), consumer repos carry local patches blocking `framework:update` (`#1002` in `stopsol`, `#1008` in `maintenance-bar`), and existing `editorial-direction.json` files re-inject removed claims on rewrite (`#1006`).
- **5a (recommended)** Preserve `PLAN_DRIFT` and update-cycle compatibility on existing networks without adding migration layers: do not invalidate stored persona IDs (`#1006`) or already-shipped pages' windows on update runs (`#1008`); neutralize bad claims/intents at prep or writer consumption where cheap (`#1004`, `#1006`); ensure `#1002` and `#1008` cleanly supersede consumer local edits so `framework:update` unblocks.
- **5b** Target new networks only — change pools, draws and window rules freely and leave existing networks pinned or manually repaired.
- **5c** Add migration commands to retrofit existing networks' `persona.json`, `editorial-direction.json` and briefs.
- **Steers:** `#1002`, `#1004`, `#1006`, `#1008` — places fixes on the right side of the `PLAN_DRIFT` boundary and avoids migration-script sprawl.

### 6 · Chart order, visual-gate cap (`#1009`) and carried-needs reports (`N5`–`N9`)?
- **6a (recommended)** Sequence by operational blockage: (1) walk deadlocks and false re-research (`#1010`, `#1003`, `#1005`), (2) `framework:update` unblockers and client link placement (`#1008`, `#1002`), (3) satellite content truth and within-site repeat floor (`#1004`, `#1006`, `#1007`), (4) bounded photo-gate/prompt tightening (`#1009`, capped at concise functional-realism criteria and prompt guidance without adding new review passes or reshuffling blueprint phases). Keep `#795`, `#809`–`#811`, `#848`, `#855`, `#856`, `#858` parked on carried needs `N5`–`N9`.
- **6b** Fix highest-frequency human-gate rework first (`#1007`, `#1006`, `#1004`, `#1009`), then deadlocks (`#1010`, `#1003`, `#1005`), then `#1008` and `#1002`.
- **6c** Merge all eight satellite reports (`#1003`–`#1010`) into one combined satellite chart and leave `#1002` standalone.
- **Steers:** Chart split, `akrogon next` landing order, scope ceiling on `#1009`, and exclusion of `N5`–`N9`.

## 2. Foreseeable operator-only needs

None foreseen for charting `#1002`–`#1010` (all nine can be charted and proved from `framework` code and synthetic fixtures; any paid model launches fall under the standing grant). Carried needs `N5`–`N9` remain with their parked reports outside this set.

One conditional watchpoint: if `#1009`'s chart elects to verify the updated photo-gate rule with a live vision check against the three actual rejected images from `MDConsultingNY/maintenance-bar` rather than contract tests or synthetic fixtures, access to those consumer-repo image files would be a late-found need.

## 3. Strongest system loop

Across `#1002`–`#1010`, upstream producers emit unconstrained promises, plans, or attempt records that downstream rules contradict or cannot discharge: `network-plan` draws unbacked `research_method` claims (`#1006`), `prep` invents `thank_you` receipt intents that the writer rule forbids (`#1004`), `ranked-window` withholds client-covering windows from sibling rank sites (`#1008`), `predeploy-dilutor-swap` withdraws URLs that `applyDilutorResolutions` refuses to drop (`#1003`), and `content-writing` freezes `EFFORT_UNVERIFIED` stop snapshots that survive `TaskStop` and covering rewrites (`#1010`). Downstream gates then fail in opposite directions from the same split: narrow or drifted checks miss real defects until the human gate (`#1002`, `#1007`, `#1009`) or misclassify bad paths into full external re-research (`#1005`), while stateful walk gates deadlock with no sanctioned exit (`#1003`, `#1010`). Every miss forces expensive manual workarounds — hand-editing `.hook-state.json` or `dilutors.json`, carrying local consumer patches that block `framework:update` (`#1002`, `#1008`), or running two to three extra review and build rounds (`#1006`, `#1007`, `#1009`). Worse, because the offending claims and intents stay baked into upstream artifacts (`editorial-direction.json`, briefs, `persona.json`), later rewrites silently re-introduce defects the operator already removed (`#1004`, `#1006`). Answering each symptom by stacking another downstream validator, prompt clause, or special-case exemption only deepens the producer–gate split and sibling drift; the loop breaks only when producers stop emitting unbacked inputs, gates judge current durable state with terminal recovery, and duplicated implementations collapse to one source of truth.
