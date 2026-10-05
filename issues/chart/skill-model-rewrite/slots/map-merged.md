# Merged territory map: skill-model-rewrite

Sources: map-A.md, map-B.md, map-C.md, ledger-audit-B.md. 2026-10-05. Live HEAD is `debdc6494` (B,C), not the `89714d0ae` named in the request. Tags show which slots support each line. A slot not tagged did not raise the point, unless "split" says otherwise.

## 1. Facts the forks rest on

- E1 (A,B,C) Size. 92 skills plus `_shared`, `_principles`, `_template`. 5.3 MB of markdown in 1,517 files, 5.0 MB without fixtures. `_shared` 1.02 MB. Top ten skills hold 68% (C). Biggest: dev-build-astro 642K, test-audit-backlink-portfolio 427K, write-content 416K.
- E2 (A,B,C) Pins already name the new models. 78-79 Opus 5.5 and 14 Sonnet 5.5 SKILL.md, all with `effort:`. Pins are tested by exact count. "Modernise" is a prose change only. Effort and model changes are out of scope.
- E3 (C, A verified R3 partially) Anthropic's 5.5 pages say existing Opus 5 and Sonnet 5 prompts "should perform well without changes". They do not ask for shorter prompts. The size cut comes from the skills best-practices page ("Concise is key"). The 5.5 pages are about effort, early stops, scope creep, skipped checks and refusals.
- E4 (A,B,C) No test in `framework:verify` runs a model. Tests pin frontmatter, structure and about 300-350 literal strings (C). 55 of 92 skills have no test folder (C). Only manual live runners exist (run-satellite-live-replay, run-effort-guard-live, run-slot-scratch).
- E5 (B, from ledger-audit-B) The prototype's 22.2% saving is reproducible, but it lost information. 30 confirmed losses or meaning changes (F1-F24, F35-F40), 14 subroutine validation checklists deleted, 5 new interpretations. Examples:
  - F1 optional account pages became non-optional.
  - F21 "if 4+ features, create sub-pages" became "only when 4+".
  - F22 nested URL examples became root URLs.
  - F24 the site-tree algorithm lost `p !== hub`, so a hub can list itself as its own child.
  - F3-F11, F35, F36, F39 dropped reasons ("why it works") the prototype called "general knowledge". F37 narrowed a canonical-tag rule from all variant URLs to parameter URLs only.
  The prototype ledger also called reworded text "verbatim" and "same logic". A self-written ledger is not proof.
- E6 (A,B,C) Body text that code parses. A missing or reworded marker can fail silently. `render-ready-core.ts:56-77` returns an empty slug set if `**Classification rules:**` is missing, and the content-quality gate then checks the wrong taxonomy with no error. Other consumers fail loudly:
  - scan-skill-shape: 500-line cap, the exact cross-skill lane sentence.
  - phase-contracts-coverage tables.
  - verify-spec-contracts literals.
  - pack-registry.
  - default-browser-policy, which needs a negation word within one line of `WebFetch`.
  - HALT code literals.
  - backlink python verifiers.
  - the injector `!` line.
  - hash-named canned prompt fixtures, where any byte change renames the fixture (B I7h).
- E7 (A,C) About 25-30 tests pin whole sentences. Two tests execute bash blocks from skill text. One of those runs outside `framework:verify` (C P19). `test:changed` picks tests by folder and misses cross-folder readers (C P20). Two orphan verifiers have no package script (C P24).
- E8 (A,B,C) Generated files. `meta-batch-slot-1..10/SKILL.md` must equal `make-batch-slots.sh` output byte for byte. Edit the generator, not the files.
- E9 (B,C) The injector does not return SKILL.md body. The host loads it. Batch workers get their own SKILL.md plus the parent's kit, libraries and subroutines (`inject-context.ts:114-121,165-166,248-260`). A pointer from parent kit to "SKILL.md Step 2" points at a file a worker never sees. The prototype's U5 dedupe relied on this.
- E10 (C) Cross-file dedupe is worth about 2% of the surface. Shared boilerplate is already factored out. 73 long lines repeat in 5+ subroutines (about 107K). The 20-30% must come from rewording inside files.
- E11 (A,C) Compaction keeps only the first 5,000 tokens per invoked skill, 25,000 total (code.claude.com/docs/en/skills). The 21 positional and 9 script-lane skills run in the main session, where compaction happens (C Q5).
- E12 (A,B,C) Overlap with #122. paged-injection, component-build-split, route-required, analytics-early-install, extension-routes and substrate-verify-route edit the same files by line range or "without rewording". Worktrees for paged-injection and component-build-split exist, so #122 is in flight. 15 SKILL.md carry the "whole-skill default route" sentence that route-required deletes (C P5). dev-build-astro/SKILL.md is at 500 lines and paged-injection adds nine (C P6).
- E13 (A,C) Consumers update by checkout of a release ref. `admin-factory-update` stops on local edits and needs `--overwrite`. A project mid-blueprint can pick up rewritten skills between phases.
- E14 (B,C) Baseline gap. Full `framework:verify` has not been run at HEAD. `skills:scan` compliant 92/0 and `hooks:verify-libraries` PASS were run by C. A green full baseline is required before the first leaf.
- E15 (A,B,C) Contradictions. arch-create-ia had 8 in 180K. Extrapolated: about 200 (A) to a few hundred (C) across the surface. B corrects the chart's list:
  - C3: live templates use SECONDARY with the 📄 icon, not CUSTOM.
  - C4: TYPE and pageType are different columns.
  - C6: taxonomy depth and URL depth may be two concepts.
  - C7: a standard depth and a maximum depth can both be true.
  - C9: may be intentional aliases. Re-check after #122.
  B adds tensions found in the audit: F14 (product description opening), F23 (overlap rule), F29 (noindex strength), F30 (cadence), and detection order (quickref tests ecommerce first, business-scope tests local first), which may be inspection order only.

## 2. Forks, merged

### K1 Conservation and proof (reshapes the most) (A,B,C)
A called it M1 (behaviour check), B D1 plus D7, C F1 plus F3. All three name it first.
- K1.1 What counts as information?
  - (B) Every proposition is kept: force, condition, scope, units, exceptions, examples and reasons.
  - (C) Keep facts. Explanations may go. Checklists and fenced examples stay as behaviour (C O3b).
  - (prototype) Facts only. Explanations, checklists and examples may go.
  - E5 shows the prototype also lost hard facts, not only explanations.
- K1.2 When no-loss and 20-30% collide, which wins? (A M6, C P12/O9c) No-loss wins and the percentage is reported. B adds that the saving must be re-measured after the repairs. The lock names a number, so the operator must confirm.
- K1.3 How is conservation proven?
  - (A,B,C) The rewriter's own ledger is not enough.
  - (B R1, C P23) Build a fact list from the source before rewriting. Generate the list of removed lines mechanically from the diff. An independent slot checks every changed clause.
  - (C) Cost: a ledger is about 17% of skill size, so about 900K characters for the whole surface.
- K1.4 What behavioural proof sits on top?
  - (A b, C O1d, B D7 O1) Before/after model runs on fixed inputs for every skill on both models.
  - (A c, C O1c, B D7 O2) Runs only for a named high-risk set: the Sonnet writers, dev-build-astro, batch workers and client-facing output. Existing deterministic gates act as judges.
  - (A a, C O1b) No model runs.
  - Split. C recommends O1c. B recommends runs for every skill. A gave no recommendation.
  - Practitioner sources:
    - Anthropic best practices: build evaluations first, at least three, test on each model.
    - Anthropic "Demystifying evals" (B S3).
    - (A, agent-reported) SkillsBench: self-generated skills scored -8.1. obra: no edit without a failing test first.

### K2 Scope (A M7, B D8/D11, C F2)
- In: skills, `_shared`, `_principles` (A,B,C).
- Open: blueprints and `workflow/` docs. They are read by the main session, not injected. They have the heaviest pins, and #122 edits them (A,C).
- Open: the authoring surface (`meta-create-skill`, `meta-update-skill-subroutines`, `_template`, `principles-meta.md`) (A,B,C). This is also K6.
- Out (A,B,C):
  - test fixtures and `_fixtures`
  - generated slot files (change the generator only)
  - unit briefs, handoff values and other runtime data (B D8)
  - third-party docs
- Open (A M7): client-facing text inside templates, such as AskUserQuestion prompts and deliverable templates. Rewording these changes what the client sees.
- Open (B D11): does "modernised" include fixing stale domain facts? Examples: the `rel=next/prev` pagination advice and the duplicate-content-penalty reason. B recommends researching and deciding each one before that skill's rewrite.

### K3 Protected text (A M10, B D2, C F4)
- (A,B,C) Build one register before any rewrite. Each row: file, pattern, consumer, failure mode. Each leaf carries its own rows.
- (C O4c) First fix the silent consumer (`render-ready-core.ts`) so it fails loudly. After that, a failing test guards every protected text.
- (C O4d, B D2 O2) Move parsed data into structured files. This removes the problem for good, but it is code work and should be charted separately.
- Collision (A P16, B D2, C P18): a test pins a wrong sentence, and the contradiction fix must change it. The lock says "passes all existing tests". Options:
  - Change the test in the same leaf, with operator approval per case.
  - Escalate each case as its own question.
- Other text the rule set must exempt or keep fixed:
  - (C P9) the browser-policy negation word.
  - (C P8) the lane sentence.
  - (C P17) 38 anchors and the injector headings.
  - (B I7h) hash-named fixture prompts.

### K4 Contradiction authority (A M2, B D3, C F8)
- (A a, C O8b) Evidence rule. The side that code, tests, a downstream consumer or a real deliverable enforces wins. The door or the implementer proposes a side with evidence. The operator confirms in batches per skill.
- (A b, C O8a) The operator rules on every contradiction.
- (B) Rule each one separately, using downstream consequences. Reject "contracts always wins" and majority vote. First check whether the two sides are really different scopes (TYPE vs pageType, taxonomy vs URL depth).
- (C O8c) Commit contradiction fixes before the rewrite of the same skill, so the rewrite stays "no behaviour change" and can be reverted alone. A and B are compatible with this.
- Open (C): contradictions between two skills (IA says X, write-content says Y). The lock only says "inside a skill".
- The operator's prototype brief said "without actually changing the skill process". A contradiction fix is the only allowed process change (A,B,C).

### K5 Model style and rule set (A M5/M8, B D6, C F7)
- (B,C; A accepts) One body for both models. Slots 1-5 run Opus and 6-10 run Sonnet on the same worker text (C).
- Keep for both models (A R3, B S6, C):
  - scope limits
  - explicit verification steps
  - completion and `DONE` contracts
  - no "write out your reasoning" lines (refusal category `reasoning_extraction`).
- Fixes to the prototype rules G1-G10:
  - (C) G5 "dial back emphasis" comes from text about Opus 4.5 and 4.6 tool over-triggering. BLOCKING is a framework term, not emphasis.
  - (A R2) best practices still suggests "MUST" when a rule is missed.
  - (C, A R2) G8 "general over prescriptive" conflicts with the low-freedom guidance for fragile steps. E5 F24 shows the cost of turning pseudo-code into prose.
  - (C) G7 "say what to do" breaks the browser-policy negation.
  - (A,C) Add a rule: the most important instructions go in the first 5,000 tokens (E11).
- Where the rules live and whether they are checked (A M5, C O7c): a scanner may check size and duplicates, never wording.

### K6 Authoring path (A M9, B D9, C O7b)
- (A,C) Update `_template`, meta-create-skill, meta-update-skill-subroutines and principles-meta first. `_template/SKILL.md:221,238,240,306,383` still prescribes the old style (C).
- (B) Update them only after a corrected pilot skill passes acceptance, so the template copies a proven pattern.
- Split on timing. All three agree it must happen before the bulk rollout.

### K7 Shared text and dedupe (A M3/P3/P12, B D4/D10, C F6/P2)
- (A,B,C) Dedupe only into a file that every route and batch reading the pointing file actually receives. Check this by running the injector per route.
- (A O-first, C O6c) Shared files first, with headings and anchors frozen. (C O6b) Shared files last.
- (B) Each shared file gets an owner and a list of consuming skills. A skill waits only for the shared rule it uses.
- (C, E10) Dedupe is worth about 2%. Shared-first buys little saving and carries the biggest blast radius: `common-boilerplate.md` is referenced by 34 files.

### K8 Size measure (A M6, B D5, C F9)
- Per skill (all owned markdown, shared counted once in its own unit), per route as injected, or corpus total plus per-skill report.
- (B) Use one unit: JavaScript string length, which matches #122's page limit. Record git blobs.
- (C) Per route matches what the model reads.
- (A,B,C) Do not count moved text as a saving. Re-measure after the repairs.

### K9 Sequencing with #122 (A M4, B boundary, C P4/P5/I4)
- (C) Start after #122 merges. Skills touched by #122 go last.
- (A b, B) Only skills that consume a changing #122 file wait. Others start on a stable baseline.
- (A,B,C) Never rewrite text #122 is about to move.
- (C) C9 and the "whole-skill default" sentence are re-checked after route-required merges.

### K10 Leaf shape, pilot and order (A M3/M12/M13, B A5-A7, C F5)
- (C O5b) One leaf per family: a parent plus its batch workers plus the libraries only it uses. 12 workers inject the parent's text, so a parent and its workers cannot be rewritten apart. (A) gave per-skill, per-family and by-size as options.
- (A,B,C) Pilot first: arch-create-ia. Redo it under the final rules, or repair it per E5. (B) The prototype patch is not an accepted baseline.
- (C) Order: least pinned and smallest first, most pinned and largest last. (A,B) Order follows real dependencies.
- (A M13) Cost and pace: about 29 prototype-sized units plus audits and model runs. Leaves can run in parallel when they share no file.

### K11 Rollout (A M11, C F10)
- Ship each skill as it lands, per family, or one release at the end.
- (A) Deliverable formats, step names and log fields stay fixed unless a contradiction fix changes them, so an in-flight resume keeps working.
- (C) Consumers with local edits stop on update. A release note is needed.

## 3. Agreed exclusions (no round needed)
- (A,B,C) Model pins and effort settings stay unchanged.
- (A,B,C) Route fixes, paging and analytics install belong to #122.
- (A,B,C) No rewording of frontmatter keys, route names, enums, paths or array order (B I6).

## 4. Proposed fork order
1. K1, conservation and proof (A,B,C first).
2. K2 scope with K8 size measure, because scope sets the denominator.
3. K3 protected text.
4. K4 contradiction authority.
5. K5 model style and rule set, with K6 authoring path.
6. K7 shared text.
7. K9 sequencing with #122.
8. K10 leaf shape, pilot and order.
9. K11 rollout.

## 5. Open probes before handoff (not forks)
- Full `framework:verify` green baseline at the HEAD used (B,C).
- Exact test command per skill, including suites outside `framework:verify` and orphan verifiers (B,C).
- Re-check agent-reported rows (C I1, A R5-R10) when a leaf depends on them.

## 6. After rebuttals (2026-10-05)
Sources: map-rebuttal-B.md, map-rebuttal-C.md.
- E2 corrected (C): 78 skills pin Opus 5.5. The 79th match is `_template/SKILL.md`.
- E3 corrected (B): the 20-30% number comes from the operator, not from Anthropic. The best-practices page supports concision only.
- E9 reworded (B): parent SKILL.md body is not automatically included for workers. For IA (no batch) U5 is a portability risk, not a seen failure. An explicit, verified read also counts as reachable.
- E10 limited (B): the 2% is a floor from two exact-line scans, not an upper bound on semantic dedupe.
- E12 corrected (C): four #122 worktrees exist (paged-injection, component-build-split, extension-routes, host-version-floor).
- E13 corrected (C): the release checkout fact is A's (`run-factory-update.ts:852`, per-path `git checkout --no-overlay`).
- E15 moved: the 200 to a few hundred estimate is model tier from one sample (B, C).
- K1.1 now (A,B,C): every proposition kept. C adds: a reason may shrink to one clause, never vanish. Force words ("Avoid" vs "Never") count.
- K1.2 (A,C): no-loss wins, % reported. (B): no-loss wins, and any shortfall goes back to the operator before the % is accepted.
- K1.3 split. (C) the git diff is the list. An independent slot gives a verdict per removed, changed or added hunk, plus a before/after render of each route. (B) a source-first fact list plus an independent audit of changed, deleted and added clauses, plus loading evidence.
- K1.4 split. (C) a named set on the pinned model only, 3 runs before and 3 after, judged by existing gates: arch-create-ia, the 14 Sonnet skills, dev-build-astro, and one Opus batch parent with its Sonnet worker. (B) every skill, both models, at least 3 cases x 2 trials, at least 24 runs per skill, IA 40.
- K8 joins K1 (C X5).
- K3 option restored (B): keep current parsed interfaces and rewrite around them. Code changes only per escalated collision.
- K10 (B): a parent and its workers share a leaf only when an interface change breaks them apart.
- K9 (C): changes position to "only skills touching a #122-changed file wait". The list comes from `git diff main...<branch> --name-only` per worktree.
- New (C Y6): no observed 5.5 failure is named. K5 opens with "which observed behaviours does modernise fix?".
- Probe (C X14): repair the prototype to K1.1 and re-measure before the % question is final.
- Order now: K1+K8, K2, K3, K4, K9, K10 with K6, K5, K7, K11 (B D3, C Y7).
