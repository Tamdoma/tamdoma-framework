# Merged: K2 scope and IA checker shape

Sources: `scope-A.md`, `scope-B.md`, `scope-C.md`, `ia-check-B.md`, `ia-check-C.md`. Main is now `852bf22ef`. Tags show which slots hold each point.

## 1. New facts

- N1 Main moved 102 commits since `debdc6494`. 126 skill markdown files changed (paged injection and route work landed). Map sizes, route counts and line references are stale. Re-measure from git blobs at the first leaf (B,C, A verified).
- N2 #122 overlap is nearly gone. Of 11 open branches, only `context-acceptance` (25 files, its markdown is test fixtures only) and `update-replay-u5` (one runbook) differ from main. No open branch touches a skill file today. Refresh the intersection at each leaf handoff (B,C, A verified). This reshapes K9.
- N3 New contradiction for K4: pageType has three forms. `kit/contracts.md:135-137` allows CUSTOM, SECONDARY or the row's TYPE. All five architecture templates use a third form (`location-page`, `service-page`, 31 rows). HOME has pageType CUSTOM (B,C).
- N4 Two authoring skills the map missed: `meta-create-blueprint` (46,842) and `meta-create-extension` (20,333) (C). `meta-create-blueprint/SKILL.md:176` reads the global blueprint template (B).
- N5 Second stale fact: `arch-create-ia/libraries/product-page-guide.md:21` gives a "duplicate content penalty" as a reason. Google's SEO Starter Guide (updated 2025-12-10) separates duplicate URLs from a manual penalty (B,C).
- N6 The stale rel=next/prev rule drives a client audit finding (`ecommerce-seo-validation.md:190`), and also appears in `ecommerce-website.md:691,1033` (A,C).

## 2. Agreed scope

- G1 Skills, `_shared` and `_principles` are rewritten (A,B,C).
- G2 Authoring surface is in: `_template`, meta-create-skill, meta-update-skill-subroutines, meta-create-blueprint, meta-create-extension, principles-meta (A,B,C). `skill-shape-contract.md` changes only together with `scan-skill-shape.ts` (A,B,C).
- G3 Stale facts are never fixed inside a rewrite diff. Each one is recorded with file, line, old claim and a dated outside source, then fixed in its own commit, so the 4a audit can tell an intended change from a loss (A,B,C).
- G4 A model's memory is not a source for calling a fact stale (A,B,C, SkillsBench -8.1 pp).
- G5 Literal commands, enums, placeholders, parsed headings and tables, machine-read markers and hash-pinned prompts are frozen (A,B,C, detail in K3).
- G6 Out: fixtures, generated slot files, runtime data, third-party docs, `docs/` (for people) (A,B,C).

## 3. Disagreements for the operator

### D1 Blueprints and workflow docs (713K)
- (A) Out of this chart. Later chart.
- (B) In. Rewrite the prose, freeze phase tables, parsed headings and checkpoint sets. Count them once as their own units.
- (C) Out for rewording. In as the reference when a skill contradiction is fixed, so the fix does not pick the wrong side. Example: blueprint names `[project]-navigation.md`, kits say `navigation.md`.
- Facts all agree on: read by the main session only, never injected into a fork. No scripted judge. Most test pins (`blueprint-checkpoint-cadence.test.ts:83-110`, `phase-contracts-coverage.ts:166-197`). Main-session docs are compacted to their first 5,000 tokens (map E11), so moving a rule can push it out of view (C).
- A changes position to C. A's reason for "later" was #122 overlap, which N2 removed. C's reference role covers the contradiction need without rewording 713K of unjudged text.

### D2 When authoring skills change the style they prescribe
- (B) Same rewrite, timing per K6.
- (C) Split. Their own instructions get the 1a rewrite. The style they tell a model to write into new skills is a process change, so it gets its own leaf after the pilot is accepted.
- (A) Rewrite first. A changes position to C: the 4a audit would mark every prescribed-style hunk "meaning changed", so it cannot share a diff with a no-loss rewrite.

### D3 Client-facing text
- (A,C) Byte-stable: question wording, deliverable and report templates, output examples. Contradiction fixes go through K4 as their own commits. C's mechanical rule: files with "template" in the name, fenced output blocks and quoted question text are frozen.
- (B) Rewording allowed if every proposition stays. Freeze only literal and parsed parts.
- Strongest point for A,C: the audit checks propositions, not whether a client question reads as well. The prototype left all five IA templates unchanged anyway (C T3).
- Strongest point for B: 43 template files hold 200,927 characters. Freezing them lowers the saving. Under 2a the saving is a report, not a gate.

### D4 Skill `description:` values (25,707 characters)
- (C) Out. They decide which skill gets picked, and no test covers selection.
- (B) In, under the semantic audit, keeping trigger coverage and scope.
- (A) No position. A sides with C: a selection change cannot be seen by any existing test or by 3+3 runs.

### D5 Stale facts: in this chart or a list only
- (A,B,C) agree they are separate commits with a source (G3). Open: does this chart fix them, or only list them for later?
- (B) Fix, with the K4 authority, baseline taken after the correction.
- (C) Fix, with operator approval per fix.
- (A) Fix, before that skill's rewrite.
- No disagreement on the answer. Operator choice needed only on approval: per fix, or one approval for the list.

### D6 Other model-read text
- (C) Decide each: `agents/` (1,570), `extensions/` (14,411), `CLAUDE.md` (984), strategy reference packs (19 files), `integrations/` (76,125).
- (B) Include only when a named first-party consumer reads or emits it. Inventory, not a sweep.
- (A) Extensions out unless injected.
- Model-facing text inside code (`inject-context.ts` headings, hook messages): (C) out, named gap. (B) owned prose in generators only, executable behaviour and generated output unchanged.

## 4. IA checker final shape (round 2, 1a)

Agreed (B,C), A accepts:
- I1 Bun script in `arch-create-ia/scripts/`, `package.json` entry inside `framework:verify` (C I13).
- I2 Exact rules only: five tree columns and branch characters, one HOME root at `/`, unique URLs, TYPE in the registry for the scope, slug lowercase with hyphens and no underscores, maximum depth per scope with the local SERVICE-LOCATION and SERVICE-AREA-COMBO exception, local no-category-hub rule.
- I3 Dropped as not exact: "no self-child" (unique URLs covers it), parent-prefix ancestry (the skill's own examples break it), spacing and alignment, "no trailing numbers unless meaningful", "no stop words unless necessary".
- I4 Inputs: scope from deliverable frontmatter `business-type:`, `has_ecommerce` and `category_hub_pages` from handoff inputs, navigation file path passed as an argument. Fail if any is missing. Ecommerce addon joins two registries (`SKILL.md:275-277`).
- I5 Navigation check: every navigation URL is in the tree (`kit/process-local.md:138`).
- I6 The judge cannot move: before-runs and after-runs are both judged with the rule tables from the before commit. A table that parses to zero rows fails the checker (`render-ready-core.ts:56-77` is the silent version).
- I7 Test: one passing tree, plus one mutation per rule asserting its finding code and a failing exit. No extra model runs.
- I8 pageType waits for K4 on N3. Until K4 decides, nothing about pageType is scripted.
- I9 Run input: route `default`, one small business with a complete business file so the skill never asks a question in print mode. Leave `business_type` unset so detection runs. B proposed PLB, C proposed SAB. Pick by which case covers more changed hunks in the pilot diff (earlier agreed rule). Name unreached groups as gaps.
- I10 The leaf names its base commit (`probe-repair.patch` still applies cleanly on `852bf22ef`, C I11).

## 5. Rebuttal outcomes (scope-rebuttal-B.md, scope-rebuttal-C.md)

- D1 Consensus: reference only (A,B,C). B changed position. Fix commits (K4, stale facts) may edit a blueprint line (B,C). `workspaces/global/blueprints/_template.md` is authoring surface, read in a fork by `meta-create-blueprint/SKILL.md:176,313` (B,C). Correction: the 5,000-token compaction rule applies to re-attached invoked skills, not manually read workflow docs (B RB1).
- D2 Consensus: separate leaf for changing the prescribed style, after the pilot (A,B,C). It covers every template the meta skills select, not `_template` alone (B,C). Plain rewording of prescribed-style text is still allowed under 1a (B).
- D3 Narrowed. C dropped the file-name rule (the 43 "template" files are picked by name, not reader). Frozen = text copied into an output a person reads, or parsed downstream: deliverable skeletons, quoted question strings, fenced output examples (A,C). The list is made per skill before the rewrite and checked by the auditor (A,C). B still rewords question strings when choices, conditions and force stay, and freezes only designated verbatim copy and interfaces.
- D4 Consensus: descriptions byte-stable in this chart (A,B,C). B changed position. No check exists for selection (`scan-skill-shape.ts:645` checks presence only).
- D5 Fix in this chart, own commit, dated source, before that skill's rewrite (A,B,C). Approval: B one approval per correction covering every occurrence. C one approval per list, per-fix only when a check or client output changes. C now uses A's and B's Google sources (read 2026-10-05).
- D6 Consensus: B's consumer rule. Inventory built in the first leaf. Code-emitted text out, named gap (A,B,C).
- Scanner coupling (G2): run the scanner after any shape-contract edit. Code changes only for an intended interface change (B RB2).
- Attribution fixes: N5 Google source is B's (C Y1). N6 blueprint lines are A's (C Y2).

IA checker additions (agreed, carried to `forks/conservation-proof.md`):
- Optional flags `has_ecommerce` and `category_hub_pages` default to false (`SKILL.md:40-50`). Missing means false, not failure (B RB3).
- The runner passes the fixture's expected `business-type`. The checker fails when the deliverable frontmatter differs. This puts the rewritten detection under the gate (B Q3, C Y5).
- HOME row pageType CUSTOM is the same in all three forms and is scripted now. The rest of pageType waits for K4 (C Y3). C dropped "accept the union".
- Run input: PLB (B, C changed position). `plb-locations.md` changed more in the pilot diff and had loss F41.
- Named limits: a category hub written with TYPE SERVICE cannot be seen in the tree. `max_depth` override (`url-design.md:18`) and national or catalog depth exceptions are not enforced. The fixture sets no override (B Q1, C Y6).

Carried to later forks:
- Pilot order (C Q2, B Q2): fix arch-create-ia contradictions including pageType, commit, then take the base commit and before-runs, then rewrite. K4 and K10.
