# Territory map C: skill-model-rewrite (2026-10-05)

Blind round. Read: CHART.md, INTAKE.md, the four prototype files, questions.md, the live surface. Not read: other `map-*.md`.

Tiers used: `operator`, `practitioner`, `btt` (better-than-training: inspected code, primary docs, measured), `model`. Paths are relative to the framework root. Claims marked `(agent)` come from two read-only search agents I ran. I spot-checked three of them by hand (`render-ready-core.ts:56-77`, `default-browser-policy.ts:30,263`, `verify-spec-contracts.ts:116-120`). The rest are not re-verified line by line.

Note on HEAD: the request names `89714d0ae`. Local HEAD is `debdc6494`. Both are "add issues" commits. `git diff --stat 89714d0ae HEAD -- .claude` shows 159 files changed, so line numbers below are from `debdc6494`.

## 0. Three facts that reshape the chart

- Z1 (btt, measured). The skills are already pinned to the new models. 78 SKILL.md files carry `model: claude-opus-5-5`, 14 carry `model: claude-sonnet-5-5`, and every one has `effort:` (60 medium, 19 high, 4 low). `hooks/tests/skill-effort-pins.test.ts:80-190` pins the exact counts (agent). "Modernise" is therefore a prose change only.
- Z2 (btt, primary docs read 2026-10-05). Anthropic says of both models: "Existing Claude Opus 5 prompts should perform well without changes" (`prompting-claude-opus-5-5`, intro) and the same for Sonnet 5 prompts (`prompting-claude-sonnet-5-5`, intro). Neither page asks for shorter prompts. The size cut comes from the skills best-practices page ("Concise is key"), not from the 5.5 pages. The 5.5 pages are about effort, early stops, scope creep, skipped checks and refusals.
- Z3 (btt, agent). No test in `framework:verify` runs a model. The suite pins frontmatter, structure and about 300-350 literals. 55 of 92 skills have no test folder and no package script, including write-content, arch-create-ia and every batch worker. "Passes all existing tests" proves almost nothing about behaviour for those skills.

Z3 is why F1 below is the fork that reshapes the most others.

## 1. Material forks

### F1. What proves a rewritten skill still behaves the same? (reshapes F2, F3, F5, F6, F8, F9, F10)

Evidence: Z3. The prototype passed every test with 22% of the text removed (`report.md:17-18`), which shows the tests do not react to prose. The only live-model harnesses are manual: `workflow/scripts/run-satellite-live-replay.ts`, `run-effort-guard-live.ts`, `run-slot-scratch.ts`, and they check phases, sizes and pins, not output quality (agent). Skills best-practices says "Create evaluations BEFORE writing extensive documentation" and lists "At least three evaluations created" and "Tested with Haiku, Sonnet, and Opus" (`best-practices.md:746,1166-1167`, btt).

- O1a Tests only. Operator lock as written. Cost: a silent behaviour change in 55 skills cannot be seen.
- O1b Tests plus a fact ledger audited by a second slot per skill (the prototype method). Catches lost facts. Does not catch a model reading the new wording differently.
- O1c O1b plus a before/after live run on fixed inputs for a named set of high-risk skills (the Sonnet writers, dev-build-astro, the batch workers), compared on deterministic gates that already exist (`test:content-quality`, `test-verify` gates, `verify-*` scripts). Uses existing gates as the judge, so no new eval framework. Cost: model spend per skill and a fixture input set per skill family.
- O1d O1c for every skill. Highest proof, highest cost. Many admin and script-lane skills have little prose to misread.

The ledger cost also matters here: the prototype ledger is 29K characters for a 174K skill (`ledger.md`, `tables.md:45`). At that ratio the whole 5.3 MB surface needs about 900K characters of ledger, each audited against a patch. Slot B's audit of the prototype is still owed (`report.md:41`), so the method is unproven even at one skill.

### F2. What is in scope? ("everything that is injected")

Evidence (btt, `inject-context.ts`): the injector prints the handoff, `_principles/principles-<prefix>.md` (:163), kit quickref and contracts (:165-166), route libraries (:168-179), unit briefs (:192-208, runtime data), and route subroutines (:219-222). It does not print SKILL.md (the harness loads that), other kit files such as `kit/process-*.md`, or libraries off the route. Workers read those on demand by path.

Sizes (measured, markdown characters): all of `.claude/skills` 5.31 MB in 1,517 files. Subroutines 2.42 MB, libraries 1.28 MB, SKILL.md 0.77 MB, kit 0.63 MB. `_shared` 1.02 MB of which libraries 0.78 MB and `impeccable-design-contract` alone 0.38 MB. Fixture and test markdown 0.26 MB. Outside skills: blueprints 0.46 MB, workflow docs 0.28 MB.

- O2a Skills, `_shared`, `_principles` only (the operator's words: skills, libraries, everything injected).
- O2b O2a plus blueprints and `workflow/` docs. The orchestrator reads these in the main session, not in forks. They carry the heaviest test pins (F4) and #122 edits several of them.
- O2c O2a plus the authoring surface: `meta-create-skill`, `meta-update-skill-subroutines`, `_template`, `principles-meta.md`. Without this, new skills are generated in the old style (see F7).

Each option needs an explicit exclusion list: test fixtures, `_fixtures`, generated files (`meta-batch-slot-1..10`, `context-loading-coverage.md`), unit briefs.

### F3. What counts as "no information loss"?

The prototype made judgement calls that the lock does not settle (`ledger.md`):
- Dropped as "general knowledge": pillar-spoke diagram, "why it works", MECE expansion, breadcrumb purposes, JSON-LD syntax, JS pseudo-code (:272, :285, :315-316, :333, :341, :386).
- Validation checklists removed as "covered by" the steps above them in 12 subroutines (:131, :140, :151, :160, :172, :184, :198, :212, :224, :237, :250, :263, :274, :288).
- Tables merged, examples turned into one-line sentences (:218, :233, :378).

- O3a Fact-level: every number, path, enum, rule, step and example value survives. Explanations and restated checklists may go. This is what the prototype did.
- O3b O3a, but end-of-procedure checklists and worked examples in fenced blocks are kept as behaviour, not as duplicates. Reason: the skills page says checklists "prevent Claude from skipping critical validation" (`best-practices.md:522`), examples are "one of the most reliable ways to steer Claude's output format" (`claude-prompting-best-practices.md:82`), and Sonnet 5.5 at low effort "sometimes reports a change as done without running a check" (`prompting-claude-sonnet-5-5`, Verification). Cost: smaller cut, maybe under 20% on checklist-heavy subroutines.
- O3c Line-level: only exact duplicates and filler removed. Safest, likely 10-15%.

This fork decides whether the 20-30% lock is reachable per skill. The lock and "no loss" can conflict on a skill that is already dense. The chart needs a rule for that case (see P12).

### F4. How are code-read texts protected?

Evidence in section 4 (I1-I3). About 20 runtime consumers parse body text and about 300-350 test literals pin it. Two consumers fail silently.

- O4a Prose rule: "do not touch parsed text", per-skill judgement. This is what the prototype did (`report.md` U3) and it relied on the author knowing the parser.
- O4b A written protected-text register built once before any rewrite: file, pattern, consumer, failure mode. Each leaf carries its rows.
- O4c O4b plus fixing the two silent consumers first so they fail closed (`render-ready-core.ts:59` returns an empty set when the marker is missing). After that every protected text is guarded by a failing test, and the register becomes a convenience instead of the only defence.
- O4d Move parsed data out of prose into structured files (for example the Classification rules table into JSON read by both the skill and `render-ready-core.ts`). Removes the class. Larger change, touches code, and changes "the skill process" surface.

### F5. Unit of work and leaf shape

- O5a One leaf per skill (operator: "skill by skill"). 92 leaves, of which 10 are generated slots and about 20 are short admin skills.
- O5b One leaf per skill family: parent plus its batch workers plus the libraries only it uses. 12 batch workers inject the parent's kit, libraries and subroutines (`inject-context.ts:116-121`, `batch.parent` in 12 SKILL.md files). A parent and its worker cannot be rewritten apart.
- O5c O5b with size tiers: big seven first as single leaves (dev-build-astro 642K, test-audit-backlink-portfolio 427K, write-content 416K, test-audit-technical-seo 251K, arch-create-analytics-config 202K, arch-create-ia 180K, design-create-components 165K), small skills grouped.

Shared files need their own leaves in any option (F6).

### F6. Shared text: when and who

Evidence (measured): `_shared/common-boilerplate.md` is referenced from 34 files, `business-data-discovery.md` from 16, `_shared/subroutines/` from 56. Each `_principles` file is injected into every skill of its prefix. Anchors: 139 `.md#anchor` references to 38 distinct anchors, and 176 "Step N" or "§" cross-references in prose.

- O6a Shared first. Per-skill rewrites can then dedupe against the final shared text. Risk: one bad shared edit hits 34 skills at once with no per-skill proof.
- O6b Shared last. Each skill is proven on stable shared text. Risk: skills keep duplicates that the shared rewrite would have removed, so a second pass is needed.
- O6c Shared first, anchors and headings frozen, content change limited to F3 level a. Then skills. Then one final cross-skill dedupe leaf.

### F7. The rule set, and who owns it afterwards

The prototype rules G1-G10 (`report.md:20-31`) are candidates. Gaps I found against the primary docs:
- G5 (dial back emphasis) is sourced from text about Opus 4.5/4.6 tool over-triggering (`claude-prompting-best-practices.md:490`). Measured use in live skills is modest: CRITICAL 25, MUST 159, NEVER 45, Do NOT 147, BLOCKING 145 across 5.3 MB. BLOCKING is a framework term (`principles-meta.md` "Input Validation (BLOCKING)"), not emphasis.
- G8 (general over prescriptive) conflicts with the "low freedom" guidance for fragile sequences (`best-practices.md:111,131`) and with the skill-shape contract's exact ordered execution (`skill-shape-contract.md:90`).
- Missing rules from the 5.5 pages: keep scope limits for Sonnet ("Don't add features, tests, files, docs"), keep explicit verification steps, no instruction to write out reasoning (refusal category `reasoning_extraction`), no "hold all findings" wording, no "minimise tool calls" wording. A grep of live skills for reasoning-extraction and tool-discouraging phrases found none.
- Missing rule: one text must work on both models. Slots 1-5 run Opus, 6-10 run Sonnet (`meta-batch-slot-*/SKILL.md`), and both render the same worker and parent text.

- O7a Rules live in the chart only.
- O7b Rules become the authoring standard: `_template/SKILL.md`, `meta-create-skill/kit/*-template.md`, `principles-meta.md`. `_template/SKILL.md:221,238,240,306,383` still prescribes "**CRITICAL: Return ONLY this format:**" and BLOCKING headings. Without O7b the next generated skill undoes the work.
- O7c O7b plus a scanner rule for the mechanical parts (for example a size budget per route). Conflicts with the operator's "function over form" rule if it checks wording.

### F8. Contradictions (operator lock: fix all)

C1-C9 are known. The prototype found 8 in one skill of 180K. At that rate the full surface holds a few hundred (model-tier estimate, one sample).

- O8a Each contradiction goes to the operator, batched per skill, before that skill's rewrite.
- O8b The door proposes the correct side with evidence (downstream consumer, script behaviour, sibling skill) and the operator confirms per batch.
- O8c Contradiction fixes land as their own commit before the rewrite commit of the same skill. The rewrite then stays "no behaviour change" and can be reverted alone.

O8c combines with O8a or O8b. Open sub-question: contradictions between skills (IA says X, write-content says Y) are outside the lock's wording ("inside a skill").

### F9. Budget shape: per file, per skill, or per route

Evidence: the prototype cut 22% of the skill but libraries drove it (39-44%) while SKILL.md gave 7.8% (`tables.md:10,22-23`). #122 measures per route: 212 routes, 87 over 30KB (`INTAKE.md:25`).

- O9a 20-30% per skill, measured on all markdown.
- O9b 20-30% per route as injected, measured with the real injector. Matches what the model actually reads and gives #122 page headroom.
- O9c No per-skill floor. Report the number, accept less where F3 blocks more.

### F10. Rollout and rollback

Consumers update through `admin-factory-update`. A stopped run lists local edits and needs `--overwrite` (`admin-factory-update/SKILL.md:26-31`). A rewrite touches nearly every skill file, so every consumer with a local skill edit stops.

- O10a Ship each skill as it lands.
- O10b Ship per family with a release note.
- O10c One release at the end.

Also: whether running client projects mid-blueprint may pick up a rewritten skill between phases.

## 2. Practitioner questions

Sources read 2026-10-05 (raw markdown over plain HTTP with an honest client id):
- S1 `platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5` (btt, primary)
- S2 `.../prompting-claude-sonnet-5-5` (btt, primary)
- S3 `.../claude-prompting-best-practices` (btt, primary)
- S4 `platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices` (btt, primary)
- S5 `code.claude.com/docs/en/skills` and `/tools-reference` (btt, primary)

No named practitioner case study of a large skill-library rewrite for 5.5 was searched for in this pass. That search is owed before the operator round. Everything below is btt or model tier.

- Q1 What did you observe going wrong on 5.5 with the current text? S1 and S2 both say start from observed behaviour ("Start with the section that matches what you observe"). The intake names no observed failure, only relevance. Without one, the rewrite is a density project.
- Q2 Where is the eval set? S4:746. What three runs per skill family would you accept as the baseline?
- Q3 Which skills run on Sonnet, and at what effort? 14 Sonnet skills, all the writers plus slots 6-10 and test-meta-tag-batch. S2: at low and medium effort Sonnet stops to check in, at any effort it adds unrequested files. Do the writers' scope limits and the `DONE` return contract survive the cut?
- Q4 Does any text serve both models? Yes (F7). S4:140-144: what works for Opus "might need more detail" for a smaller model. Which model sets the floor for detail?
- Q5 What survives compaction? S5: after compaction only "the first 5,000 tokens" of each skill are re-attached, shared budget 25,000 tokens, "put the most important instructions near the top". Forked workers are short-lived, but the 21 positional and 9 script-lane skills run in the main session. Is the top of each SKILL.md the right content?
- Q6 Are you changing wording and structure in the same pass? Merging tables, reordering sections and rewording at once makes a regression impossible to attribute.
- Q7 Which text is prompt and which is output format? Templates and site-tree examples were kept byte-identical in the prototype (U3, U4). Who lists them for the other 91 skills?
- Q8 Which text does a script, hook or another skill read? Section 4.
- Q9 How do you stop drift back? F7.
- Q10 What is the rollback unit? One commit per skill, contradictions separate (O8c).
- Q11 Does shorter text move the effort setting? S1: Opus 5.5 at medium matches Opus 5 at high. Pins are tested by exact count (Z1), so effort changes are a separate decision and should stay out of this chart.
- Q12 Do references stay one level deep (S4:378) once duplicates become pointers? The prototype added pointers from kit files to SKILL.md Step 2 and 3.5 (`ledger.md:35,51`).
- Q13 Any reference file over 100 lines without a table of contents (S4:406)? Workers read non-injected kit files with partial reads.

## 3. Pitfalls over the work's lifetime

Each line: the trap, then what removes it.

- P1 Silent parser break. `render-ready-core.ts:59` returns an empty slug set when `**Classification rules:**` is missing, and the content-quality gate then checks a different taxonomy with no error. Removed by O4c (fail closed first) or O4d.
- P2 Dedupe to a pointer whose target is not in context. Prototype U5: kit tables removed because "SKILL.md is always injected". Batch workers load their own SKILL.md and the parent's kit (`inject-context.ts:114-121,165-166`), so a parent kit pointer to "SKILL.md Step 2" points at a file the worker never received. Removed by a rule: a pointer may target only a file the injector prints for every route and batch that prints the pointing file, checked by running the injector per route.
- P3 Tests pass, behaviour changed. Z3. Removed by F1 option c or d.
- P4 #122 collision. `component-build-split` moves text "without rewording" by line range (`whole-skill-default.md` 9a ranges, `:763-764`, `common-boilerplate.md:87`, `SKILL.md:490-492`, `font-setup.md:61,63`). `paged-injection` replaces the single `!` line in every handoff SKILL.md with ten page lines and rewrites `skill-shape-contract.md:79`. `route-required` removes the `default` fallback and edits `skill-shape-contract.md:88,100`, `handoff-schema.md:162`. Any rewrite of those files before the leaves merge breaks their line references. Removed by ordering: this chart's leaves start after #122 merges, and dev-build-astro, arch-create-analytics-config, test-verify, test-audit-technical-seo, dev-build-redirects go last among skills.
- P5 "Whole-skill default" wording goes stale. 15 SKILL.md files carry the sentence "Use the whole-skill default route when the objective asks for the full skill outcome". `route-required` removes that fallback. A no-loss rewrite would faithfully preserve a rule that #122 just deleted. Removed by P4's ordering plus a contradiction pass against the merged #122 contract.
- P6 500-line cap. `scan-skill-shape.ts:130`. dev-build-astro/SKILL.md is exactly 500 lines today, and paged-injection adds nine lines to it. Shrinking is safe, but pulling a deduped rule up into SKILL.md is not. Removed by measuring line count in each leaf's done-criteria.
- P7 Long lines. `paged-injection` criterion 7 fails any injected source line longer than a page payload (about 28,000 characters). Folding lists into one table cell or one paragraph moves toward that limit. Low risk, removed by the #122 static check once it exists.
- P8 Cross-skill lane sentence. Any reworded line that gains `Run|Invoke|Delegate|Dispatch|Spawn` plus a backticked skill name must carry the exact sentence (`scan-skill-shape.ts:154-155,589-608`). G7 ("say what to do") pushes toward exactly these verbs. Fails closed, so it costs a retry, not a defect.
- P9 Browser policy negation. `default-browser-policy.ts:30,263`: `WebFetch` is allowed only within one line of a negation word such as "do not" or "never". G7 would rewrite "Do not use WebFetch" into a positive sentence and fail `hooks:selftest`. Fails closed. The rule set needs an exception.
- P10 Mojibake scan. `hooks/tests/scan-mojibake.ts` fails on â, Ã, Â (agent). Tree-drawing characters and emoji in rewritten tables must be written as real UTF-8.
- P11 Generated files. `meta-batch-slot-1..10/SKILL.md` must equal `make-batch-slots.sh` output byte for byte (`skill-effort-pins.test.ts:202-235`, agent). Removed by excluding them from scope (F2) or editing the generator only.
- P12 Target pressure causes loss. A fixed 20-30% floor on a dense skill forces the author to delete facts to hit the number. Removed by O9c, or by a rule that "no loss" wins over the percentage.
- P13 Checklists and examples removed as duplicates. F3. Removed by O3b.
- P14 One text, two models. F7. Removed by testing shared worker text on a Sonnet slot when O1c is chosen.
- P15 Template drift. F7. Removed by O7b.
- P16 Consumer updates stop. F10. Removed by a release note and by sending no partial skill.
- P17 Heading and anchor renames. 38 distinct anchors are link targets, three are quoted in hook messages (`write-content/kit/contracts.md#audience-language-contract`, `parallel.md#adding-batch-support-to-an-existing-skill`, `invoke-contract.md#parallelizable-skills-required-infrastructure`). The injector's own headings (`## Principles`, `## Quick reference`, `## Contracts`, `## Library:`, `## Subroutine:`) are asserted by `inject-context.test.ts` (agent). Removed by a "headings and anchors frozen" rule plus a link check in each leaf.
- P18 Sentence pins. About 30 whole sentences are pinned by tests in admin-select-*, compact-boundary-resume.md, dev-build-astro prep, test-audit-backlink-portfolio and rendered-satellite-review.md (agent). Fail closed. Each needs a decision: keep the sentence, or change the test in the same leaf. The lock says "passes all existing tests", so editing a test needs the operator's word.
- P19 Executable prose. `context7.md` must hold exactly one bash block and no "HALT" (`context7-connector.test.ts`), and dev-build-emdash `convert.md`/`import.md` bash blocks are executed by a test that is outside `framework:verify` (agent). Removed by naming the full test command per skill, not `framework:verify` alone.
- P20 `test:changed` under-selects. It picks tests by skill folder ownership (`run-test-changed.ts:78`). A rewrite of arch-create-ia/SKILL.md is read by test-content-quality's script, which lives in another folder. Removed by requiring the full `framework:verify` per leaf.
- P21 Contradiction fix that looks like a wording change. Fixing C1-C9 changes output. Removed by O8c.
- P22 Downstream formats. Text in one skill defines output that another skill's verifier reads (site tree columns, `Route:` and `Coverage:` log lines enforced by `validate-log-route.ts`). Rewording the instruction can change the output shape. Removed by treating output templates and log-line specs as protected text in the F4 register.
- P23 Ledger does not scale and is self-graded. F1. Removed by an independent slot audit per skill and by generating the removed-line list mechanically from the diff so the ledger cannot omit a deletion.
- P24 Orphan verifiers. `write-satellite-publish-cadence/scripts/verify-shape.ts` and `verify-prompts.ts` pin seven phrases and a `# version:` first line but no package script runs them (agent). A rewrite can break them unseen. Removed by running them in that skill's leaf.

## 4. Inventory facts

### I1. Body text parsed by runtime code (agent, three rows spot-checked)

| Consumer | Text it needs | If reworded |
|---|---|---|
| `hooks/scripts/scan-skill-shape.ts:130,359,393,155,585-614` | 500-line cap, `## Subroutines` heading and `id` column, id shape, exact lane sentence | exit 1 (catalog findings report-only) |
| `skills/test-content-quality/scripts/render-ready-core.ts:56-77` | `**Classification rules:**` marker and table in `arch-create-ia/SKILL.md:293` | silent empty set |
| `hooks/infrastructure/phase-contracts-coverage.ts:164` via `contracts-verify.ts` | `## Phase Contracts` and three sub-tables with exact headers in every blueprint | exit 1 |
| `hooks/scripts/scan-section-shape-alignment.ts:90-96,320-332` | three literals in five blueprints | exit 1 |
| `_shared/libraries/humanizer-validator/scripts/verify-rule-consistency.ts:61-76` | first yaml block of `humanizer-contract/INDEX.md`, `split('---')[1]` of each rule file | throws |
| `skills/test-verify/scripts/verify-spec-contracts.ts:27-30,116-165` | codes, `gate:` line, `60 characters`, `160 characters` in three subroutines | exit 1 |
| `hooks/infrastructure/pack-registry.ts:311-410`, `browser-default-chain.ts:33-66` | `## Canonical Operations` table, `**Entrypoint (both runtimes):**` line | test fails |
| `hooks/infrastructure/default-browser-policy.ts:30,263` | negation word within one line of `WebFetch` | test fails |
| `workflow/scripts/test-satellite-network-blueprint.ts:285-339,457` | `## Workflow` text block, no body line starting `model:` or `effort:` | exit 1 |
| `skills/dev-lens-connector/scripts/verify-connector-fixtures.ts:960` | every HALT code literal in SKILL.md | exit 1 |
| three backlink python verifiers | table rows, `## Required CSV Columns` bullets, about 20 sentences | exit 1 (internals not verified) |
| `inject-context.ts:251-259` | exactly one `!` inject line per batch worker | exit 1 |
| `hooks/infrastructure/ensure-spec-exists.ts:231-240` | `workflow/templates/workspace-state-template.md` copied into new state files | silent content change |

Frontmatter-only consumers (safe for prose): skill-registry, subroutine-registry, validate-log-route, handoff-route, phase-actor, check-batch-reads, batch-lane, validate-parallel-execution, scan-context-loading (agent). `inject-context.ts:64-67` parses frontmatter with `/^---\n([\s\S]*?)\n---/` (verified).

Not found: any consumer of `<!-- BEGIN INJECTED LIBRARIES -->`, any checksum over skill markdown (agent).

### I2. What the tests prove

- Proven: frontmatter and pins, subroutine catalogs match disk, injected section set and order for four skills (`inject-context.test.ts`), generated slots, about 300-350 literals, the scanners in I1 (agent).
- Heaviest pins: test-audit-backlink-portfolio about 60, arch-create-analytics-config plus the landing blueprint about 60, dev-build-astro about 45, workflow docs about 20 (agent).
- Not proven: any model behaviour, any injected size, any body text for 55 skills (agent).
- Baseline run by me 2026-10-05 at `debdc6494`: `bun run skills:scan` compliant=92 failures=0. `bun run hooks:verify-libraries` PASS, 96 skills classified. Full `framework:verify` not run in this pass. A green full baseline is a required probe before the first leaf.
- The prototype's six-test command needs a `./` prefix under bun 1.4.2 (`report.md:18`). Local bun is 1.4.2.

### I3. Sizes (measured)

Top skills by markdown characters: `_shared` 1,024,307. dev-build-astro 641,520. test-audit-backlink-portfolio 427,413 (286 files). write-content 416,460. test-audit-technical-seo 251,168. arch-create-analytics-config 202,477. arch-create-ia 180,438. design-create-components 165,093. design-create-mockup 161,882. write-satellite-content 142,225. The top ten hold 3.61 MB of 5.31 MB (68%).

Duplication: only 2 long lines repeat across 20 or more SKILL.md files (about 5K removable), so the shared boilerplate is already factored out. Across subroutines, 73 long lines repeat in 5 or more files, about 107K removable. The largest is one write-content rule repeated 44 times ("Render-ready interpolation rule"). Cross-file dedupe is therefore worth about 2% of the surface. The 20-30% has to come from rewording inside files.

SKILL.md over 450 lines: dev-build-astro 500, meta-create-blueprint 485, write-content 483, meta-update-skill-subroutines 467, arch-design-landing-wireframe 458, test-audit-deliverable 457, write-draft-landing-copy 452. `_shared/libraries/humanizer-contract/SKILL.md` is 568 lines (a library file, not a registered skill).

### I4. Overlap with fork-context-size (#122)

Leaf states today: 5 in plan.synthesis, 3 in implement, 1 in check.review, 1 in merge. None of the ten is complete.

| #122 leaf | Files it changes that this chart also rewrites |
|---|---|
| paged-injection | every handoff SKILL.md inject line, `skill-shape-contract.md`, `inject-context.ts` |
| component-build-split | dev-build-astro `whole-skill-default.md`, new subroutines, `verification-gates`, `common-boilerplate.md:87`, four blueprints, `_template.md` |
| route-required | all blueprints, extensions, `skill-shape-contract.md:88,100`, `handoff-schema.md:162`, SKILL.md local-planning text |
| analytics-early-install | arch-create-analytics-config apply and execute subroutines, dev-build-astro page-assembly-prep, `local-business-website.md:1445` |
| extension-routes | dev-build-astro, test-audit-technical-seo, dev-build-redirects routes, `extension-composition.md`, meta-create-extension |
| substrate-verify-route | test-verify routes and a new subroutine, `journey-strategy-audit.md:188,378`, `test-audit-journey-strategy/SKILL.md:262` |
| batch-size-fit | batch prep subroutines that write assignment files |

What #122 gives this chart: a real pager and a static check that sizes every route, which is the measuring tool O9b needs. What this chart gives #122: headroom under the ten-page limit. Neither blocks the other on correctness, but file-level edits collide (P4).

C9 (analytics `default` and `plan` routes identical) sits in files that analytics-early-install and route-required both edit. It should be re-checked after they merge before it is counted as open.

## 5. Proposed order of forks

1. F1 proof of behaviour. It sets the cost of everything else and decides whether F3 option a is safe.
2. F2 scope, with the exclusion list.
3. F3 definition of loss, together with F9 budget shape, because they trade against each other.
4. F4 protected text. Its register and the fail-closed fixes are the first leaves.
5. F7 rule set and its permanent home.
6. F8 contradiction process.
7. F6 shared text timing.
8. F5 leaf shape and skill order.
9. F10 rollout.

Proposed work order once forks are taken: #122 merges. Full green baseline. Protected-text register and fail-closed fixes. Rule set into `_template` and meta skills. Shared text with frozen anchors. Skill families from least pinned and smallest to most pinned and largest, with the #122-touched skills last. Final cross-skill dedupe. Contradiction commits precede each skill's rewrite commit.

## Open items I could not close in this pass

- Practitioner-tier search (named teams who rewrote large prompt libraries for a new model) not run.
- Full `framework:verify` baseline not run.
- Agent rows in I1 and I2 beyond the three spot-checks are not re-verified. The agent itself listed unopened files: dev-build-astro `verify-metadata-boundary.js`, `verify-sitemap.js`, `css-checks.js`, `validate-wireframe-contract.ts`, `review-variants.mjs`, `extension-registry.ts`, the backlink python internals.
- Contradiction count beyond C1-C9 is a one-sample estimate.
