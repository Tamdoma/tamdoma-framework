# Leaf Review — Slot C (Defects Only)

Checked `forks/page-copy.md` `## Taken`, `writer-follows-spec/slots/leaf-drafts/writers-write-full-unique-pages`, and all 10 leaf drafts under `scratchpad/leaves/website-at-source` against HEAD, `shapes.md` ("Leaf files", "Preflight and validation"), and `standing-design.md`.

---

## 1. Final-shape check: `forks/page-copy.md` `## Taken`

### D1. `2a` contradicts `writers-write-full-unique-pages/design.md` and leaves `#844` unowned
- **Where:** `forks/page-copy.md` `## Taken` `2a` (`anchor_text` is a hint, never link text; rewords `#722`'s pointer line; `#844` joins `sources`) vs. `issues/chart/writer-follows-spec/slots/leaf-drafts/writers-write-full-unique-pages/{brief.md,design.md}`.
- **Evidence:**
  1. `writers-write-full-unique-pages/design.md` (`### 722 town pages` Correction point 1 and `2a`) still specifies `"its anchor text source, which must be a render-ready IA label"` and exempts `"the spec's internal link anchors"` from batch repeats — both contradict `2a` (`anchor_text` is a hint, never verbatim link text).
  2. Neither `brief.md` nor `design.md` of `writers-write-full-unique-pages` yet carries `#844`, the § 7 link rule, the 14 unit-file deletions, `kit/templates.md` subhead rewording, or `2a`'s standing dissent (`## Held disagreements`). Meanwhile `website-at-source/EPIC.md` omits `#844`, leaving `#844` with no completion owner (`shapes.md` § Leaf files).
- **Consequence:** Handoff drops `#844` from any live leaf; `#722` later lands with contradicting anchor-text rules.
- **Fix:** Update `writers-write-full-unique-pages/{brief.md,design.md}` before handoff (or record under `CHART.md` `## Pending steps`): add `#844` to `sources`/criteria/owned surfaces, copy `2a` and its `## Held disagreements`, change Correction `2a`'s exemption to target routes, and drop the `"render-ready IA label"` requirement on `anchor_text`.

---

## 2. Leaf drafts audit (`scratchpad/leaves/website-at-source`)

### D2. Unprovable live/paid-run Done-criteria with `grants: []` and N5 denied (2 leaves)
- **Where:**
  - `client-photos/composer-picks-photos/brief.md` DC4: `"A batch composer given a pool writes reviewed image fills with a rationale. Proof: ... The paid recorded run is cut at handoff (N5 denied)."` (`readiness.yaml`: `grants: []`).
  - `h1-variety/h1-family-rule/brief.md` DC3: `"A planner run on the Buffalo inputs writes family H1s that follow the rule. Proof: ... the paid re-record of ia-spine/seo-planning/buffalo is cut at handoff (N5 denied)."` (`readiness.yaml`: `grants: []`).
- **Evidence:** `shapes.md` § Preflight and validation ("each criterion can be fulfilled within ownership and dependencies") and `standing-design.md` ("a choice never buys a paid call by itself, and the leaf states what stays unproven"). Neither leaf has a recording produced under the new prompt (`ia-spine/seo-planning/buffalo/output/meta-mapping.md` carries pre-fix cloned H1s; `image-slot-assignment` recordings carry no batch-composer photo-map fills), and N5 denies paid launches.
- **Consequence:** Implementer/checker cannot satisfy DC4 or DC3 and must fail both leaves.
- **Fix:** Delete DC4 (`composer-picks-photos`) and DC3 (`h1-family-rule`) from `brief.md`; record in each `design.md` what stays unproven until a paid re-record runs after N5 lifts.

### D3. `Open for the plan` hedges inside Done-criteria, nonexistent script, and private client-repo fixtures (4 leaves)
- **Where:**
  - `client-photos/gallery-any-trade/brief.md` DC2: `"Proof: own test over Step 2.6c's script, or Open for the plan if the step is prose only."`
  - `client-photos/composer-picks-photos/brief.md` DC2: `"over a copy of Buffalo's verified compositions ... gives 283 reviewed slots ... Proof: own test, or Open for the plan if the copy cannot be committed."`
  - `writer-shapes/shape-membership/brief.md` DC2: `"Buffalo's verified compositions and component map ... Proof: own test over a copy of those files, or Open for the plan if they cannot be committed as a fixture."`
  - `mobile-drawer/one-mobile-nav/brief.md` DC1: `"Proof: own browser test ... through the existing test browser helper, or Open for the plan if none exists."`
- **Evidence:** `shapes.md` § Leaf files confines `Open for the plan:` to `design.md` `## Leaf architecture`. On HEAD: (1) `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` § Step 2.6c is **prose only** (no script exists); (2) Buffalo Exterminators is a private client repo outside `framework` and `283` is a client count; (3) Playwright is already installed on `main` (`package.json` `test:e2e:emdash-kit`, `.claude/skills/dev-build-astro/test/emdash-kit/playwright.config.ts`).
- **Consequence:** Unbounded criteria; `gallery-any-trade` asks to test a nonexistent script; client-copy criteria block on repo privacy.
- **Fix:** Rewrite `gallery-any-trade` DC2 to reviewing-seat reading of Step 2.6c prose; replace private Buffalo copies and `283` in `composer-picks-photos` DC2 and `shape-membership` DC2 with synthetic framework fixtures matching the verified shapes; rewrite `one-mobile-nav` DC1 to a Playwright headless Chromium test with trace on (`standing-design.md`) against a built fixture page.

### D4. Repo-wide `bun run framework:verify:cheap` in Done-criteria without naming a cross-repo property (3 leaves)
- **Where:** `chrome-and-band/site-chrome-once/brief.md` DC3; `mobile-drawer/one-mobile-nav/brief.md` DC2; `client-photos/gallery-any-trade/brief.md` DC3.
- **Evidence:** `issues/config.yaml` maps `checks.cheap` to `bun run framework:verify:cheap`, which runs ~25 unrelated suites (`package.json`: backlinks, satellites, formspark, secret-env). `shapes.md` § Preflight and validation allows a repo-wide `checks` command `"only when the chart names the property no smaller test proves"` and forbids `"repo-health claim outside leaf ownership"`.
- **Consequence:** Preflight audit refusal.
- **Fix:** Replace with owning commands (`hooks:typecheck` + `skills:typecheck` in `one-mobile-nav`; `contracts:verify` + coherence verifier in `gallery-any-trade`; reviewing-seat reading + `contracts:verify` in `site-chrome-once`), or name the exact cross-repo property no smaller check proves.

### D5. Done-criteria name test files, test case patterns, or fixture names (5 leaves)
- **Where:** `family-image/family-image-prose/brief.md` DC2 (`image-slot-assignment.test.ts by_page and C3 cases`); `chrome-and-band/site-chrome-once/brief.md` DC2 (`template-anchor-* cases`); `client-photos/composer-picks-photos/brief.md` DC3 (`planner and batch-size-fit tests`); `client-photos/gallery-any-trade/brief.md` DC1 & DC3 (`plb-cleaning-negative-industry`, `canonical-section-coherence fixtures`); `footer-offices/offices-from-records/brief.md` DC4 (`emdash build-seed.ts and adapters.ts existing tests`).
- **Evidence:** `shapes.md` § Leaf files & § Preflight and validation: `"the audit refuses a criterion naming a test file, assertion or test count"`.
- **Consequence:** Direct audit refusal.
- **Fix:** State observable outcomes and generic proof form (`own test`, `existing slot-assignment checks`) in `brief.md`; move filenames and fixture names into `design.md` `## Leaf architecture`.

### D6. Unverified pre-existing key parts in `site-chrome-once` DC4
- **Where:** `chrome-and-band/site-chrome-once/brief.md` DC4 (`"Proof: own test over the popup pattern and the quote form source"`) and `design.md` (`"the contact popup pattern"`, `"Open for the plan: where the site quote form value is recorded today"`).
- **Evidence:** No contact popup pattern file exists on HEAD under `.claude/skills/{dev-build-astro,design-create-components,design-create-compositions}/`. `shapes.md` § Preflight and validation refuses a criterion whose pre-existing key part rests on no charting observation.
- **Consequence:** Implementer cannot test a nonexistent popup pattern or unnamed quote-form source.
- **Fix:** Name the verified HEAD files (or state in `What` that the leaf creates a canonical popup pattern and binds it to the quote form key defined in `dev-build-astro/scripts/generate-status-pages.mjs` / `page-assembly.md`), or narrow DC4 to the contract text.

### D7. Epic `sources` partitioning vs. `shapes.md` completion-owner rule (all 10 leaves)
- **Where:** `state.yaml` `sources:` across all 10 leaves.
- **Evidence:** `shapes.md` § Leaf files & § Preflight and validation: `"A GitHub report has exactly one completion owner, an issue or an epic: every leaf beneath that owner carries its exact identity in sources. For an epic owner, that includes leaves of every child issue"` and `"The completion owner is the standalone issue or the epic, not a nested child issue."` Each leaf currently lists only its child issue's seed (`#838`–`#843`, `#845`, `#846`).
- **Consequence:** Preflight refusal or mismatched `epic complete` closing behavior.
- **Fix:** Put all 8 epic report IDs on every leaf under `EPIC.md` (if `website-at-source` is the single completion owner), or promote child issues to standalone issues if per-issue closing is wanted.
