# Named-checks notes, slot B

2026-12-04. The fork file has three questions. I answer those three. Two reach the operator: the design audit verdict (O-J) and fuzzy similarity (question 3).

## Evidence source for gate outcomes

- F1 · Gate outcomes are recorded. Each workspace's `.spec/**/orchestrator/.hook-state.json` holds `gate_runs`, one entry per run with `skill`, `gateId`, `outcome.kind` (`passed` or `failed`) and the failing output (`infrastructure/hook-state-core.ts` `gate_runs`). Map E6 called per-gate pain unmeasured. This is the measure, and the census does not read it.
- F2 · Local counts (`jq '.gate_runs'` over every hook-state file in framework, two client repos, website, Stopsol). Non-build gates: 2 runs, 0 failed (`arch-create-wireframe` `prep-evidence` and `section-traceability`, one client repo). Build gates, for scale only: 342 runs in one client repo, 5 failed (`architecture-compliance` 2, `first-paint` 2, `composition-coverage` 1).
- F3 · So no gate in question 1 has a recorded stop on this machine, right or wrong. Fleet numbers need the same read on other consumers' state files.

## 1. The 14 gate entries outside the two build skills

`jq` over `.claude/skills/*/verification-gates.json`: 15 blocking entries, 14 after `photos-placed-this-visit`. Twelve ids, because `token-contrast` is entered for three routes.

| Skill | Gate (script) | What it stops | Class | Recorded stops | If cut, what catches | Rec. |
|---|---|---|---|---|---|---|
| arch-create-analytics-config | `analytics-apply-output` (`verify-analytics-apply.js`) | An apply run with no output record, no published version, or a readback that differs from the import | objective fact on a public effect | 0 (F2) | nothing before the site ships | keep |
| arch-create-wireframe | `prep-evidence` (`check-prep.ts`, 23 lines) | A page that needs a disclosure and has no disclosure text. An override naming no section | objective fact | 0 of 1 run | review of the built page | keep |
| arch-create-wireframe | `section-traceability` (`verify-section-traceability.ts`) | A section or brief that no record backs. Ten codes | objective fact | 0 of 1 run | none | keep |
| design-create-design-system | `satellite-tokens-schema` | Tokens read from a non-canonical file or failing the schema | objective fact | 0 | image bootstrap fails later | keep |
| design-create-design-system | `token-contrast` ×3 routes | A palette edited after its contrast stamp. A background with an incomplete text-colour set | objective fact | 0 | `check-rendered-contrast` on satellites, none on websites | keep |
| design-satellite-homepage | `homepage-directions-valid` | The client, brand or domain named in a directions file. A repeated direction. A site missing or listed twice | protection (leak) plus objective fact | 0 | none | keep, N3 row |
| dev-create-pitch | `markdown-leak-dist-pitch` | Raw markdown, comment markers or authoring words in the rendered pitch | protection (public page) with one wording branch | 0 | none | keep, see R1 |
| dev-create-pitch | `pitch-motion-mount` | A pitch whose reveal sections never appear. Motion that ignores reduced-motion | objective fact | 0 | visual review | keep |
| dev-create-pitch | `pitch-motion-coverage` | A hidden reveal element with no driver | objective fact, shared body | 0 | visual review | keep, owner lean-astro-lane |
| write-satellite-content | `chrome-copy-complete` | A site's `chrome.json` missing or unparseable | objective fact | 0 | the renderer fails | keep |
| write-satellite-content | `editorial-direction-complete` | A page kind with no direction. Two sites with the same intent sequence | objective fact plus exact repeat | 0 | none for the repeat | keep |
| write-satellite-content | `home-display-complete` | A display field with a proper noun off the allowlist or a claim bound to no dossier entry | objective fact | 0 | copy review | keep |

**What they protect.** Each stops on a fact a script can check: a file exists, a hash matches, a set is complete, a name appears. None stops on a score. Recorded right stops: none found (F2, F3). Protection rows for N3: the client-name branch of `homepage-directions-valid` and the leak branch of `markdown-leak-dist-pitch`. Both are already in the N3 proposal (map After rebuttals).

**Options.** O1 keep all 14 and list them to the operator, not ask. O2 ask the operator each by name. O3 cut the ones with no recorded stop.

**Recommendation: O1.** The 4a rule keeps deterministic code that decides a checkable fact, and all 14 do. O3 fails 3a: for five of them nothing else catches the failure.

**Pitfalls.**

- R1 · `markdown-leak-dist-pitch` refuses plain words. The denylist holds `placeholder`, `lorem`, `draft note`, `TODO` and others, matched in client-visible text (`_shared/constants/authoring-lexeme-denylist.json`, `_shared/libraries/markdown-leak-walker/index.js`). A pitch that uses the word "placeholder" in real copy is refused. The library is shared with the build gate `markdown-leak-dist`. Done-criterion: one owner, lean-astro-lane, decides the word list, and this gate follows.
- R2 · `pitch-motion-mount` has one format branch: "Expected exactly one `@import "./motion.css" layer(components)`" (`verify-pitch-motion-mount.js`), while its gate description says the import is accepted with or without the layer. Done-criterion: the leaf checks the branch against the description and nominates it under classes 2a if they differ.
- R3 · `pitch-motion-coverage` requires `dev-build-astro/scripts/motion-runtime-fixtures`. A change there by lean-astro-lane changes this gate. Done-criterion: lean-astro-lane owns the shared body and lists this gate as a caller.
- R4 · No pain data. Done-criterion: the scoreboard reads `gate_runs` (F1), so the next session sees per-gate failures.

**Proof.** None needed for O1, nothing changes. For R2, a unit run of the script on one fixture with and without the layer.

**Operator choice?** No. Listed under 4a. The operator overrules by name if they wish.

## 2. Quality judges outside the two build skills

| Skill | Script or judge | What it stops | Class | Recorded stops | If cut, what catches | Rec. | Ask? |
|---|---|---|---|---|---|---|---|
| test-verify | `check-writing-pages.ts`: section missing, authoring label leak, proper noun without a source | a page missing a required section or carrying a leaked label | objective fact | not recorded | copy review | keep | no |
| test-verify | same file, `LANDING_MIN_SECTION_CHARS = 40` ("section body is blank") | a section under 40 characters | size cap | not recorded | the same line can test for zero characters | cut the floor, keep blank | no, classes 1a kind, all slots agreed (map X9) |
| test-verify | same file, "section is not after … in census sequence order" | a landing section out of order | form (ordering) | not recorded | the reviewer reads order | nominate under 2a | no |
| test-verify | `find-repeated-passages.ts` | nothing. Header: "a model decides each candidate, so the exit code never reports them" | evidence already | n/a | n/a | keep as is | no |
| write-review-copy | `check-review-edit.ts` | a review edit that changed approved spans, section markers, link targets, table columns | protection (approved text) | not recorded | none | keep, N3 row | no |
| design-create-compositions | `check-candidate-bindings.js` | a composition that binds content, media or props that do not exist | objective fact | not recorded | build gate `composition-coverage` later, at higher cost | keep | no |
| design-create-compositions | `check-section-shape-membership.js` | a section whose component does not declare its shape | objective fact (fixed classification) | not recorded | build | keep | no |
| test-audit-design-impeccable | the skill's verdict: `HALT VALIDATION_FAIL` on any unwaived hard-fail match | a mockup or component library with a listed design tell | quality judgment by a model, stops the walk | not recorded | the operator at mockup selection | see O-J | **yes** |
| test-audit-satellite-network | per-site checks (schema, sitemap, reachability, EXIF, generator metadata, link payload, contrast) | a site that fails a fixed fact | objective fact and protection (leak) | not recorded | none | keep | no |
| test-audit-satellite-network | three pairwise thresholds | question 3 | | | | | question 3 |
| dev scanners | `scan-skill-shape.ts`, `scan-section-shape-alignment.ts`, `contracts-verify.ts` | a merge, not a run | objective structure facts | 28 `contracts-verify` rows in the framework ledger | n/a | keep, repeated-type members shown at the 2a handoff | no |

**Stops on a score (classes 3a, no question):** none found. The only score-like stop is the 40-character floor.

**Owner of shared bodies.** The composition checkers are called from `design-create-compositions` subroutines and from `_shared/libraries/component-loader` (`grep -rln check-candidate-bindings .claude`). No build skill calls them. They stay in this chart. Pitch motion goes to lean-astro-lane (R3).

**The one name decision: `test-audit-design-impeccable` (O-J).**

- F4 · A model reads the design against a rule library and the skill halts on any unwaived hard-fail match (`test-audit-design-impeccable/SKILL.md`, severity table and step 9). Waivers come from an operator file. Density rules already only report.
- F5 · This is a model judging style, which the 4a rule allows. The question is whether its verdict stops the walk.
- O-J1 · Keep the stop. A design with a listed tell cannot advance until fixed or waived.
- O-J2 · The audit runs and writes its report. The verdict goes to the operator at the mockup selection checkpoint as evidence. No halt.
- O-J3 · Delete the audit.
- **Recommendation: O-J2.** The operator picks the mockup right after, so a human reads the result anyway. A style halt before that adds repair rounds, and the baseline is 1.53 rounds per leaf (`issues/chart/lean-scoreboard/baseline/fix-loop.md`). Cost: a mockup with a flagged tell reaches the operator. What still catches it: the operator, with the report in hand.
- R5 · The halt is carried by walk control (phase advance on `VALIDATION_FAIL`). Done-criterion: the skill text's halt line and the blueprint's handling change together, and lean-walk-control is told the phase no longer blocks.
- Proof for O-J2: one headless run of the audit on a fixture mockup with one hard-fail tell. Before: `VALIDATION_FAIL`. After: `VALIDATION_OK` with the finding in `impeccable-audit.json`. A headless run is needed, because a model writes the verdict.

**Other pitfalls.** R7 · `write-review-copy/SKILL.md` says "fix your own edit and rerun. If it still fails, stop with HALT". That line stays, because the check is protection.

**Proof for the floor.** Unit run of `check-writing-pages.ts` on a fixture handoff: a landing section with 20 real characters fails before and passes after. An empty section fails before and after.

## 3. Satellite thresholds

**Facts.**

- F6 · Three pairwise metrics fail a network when `value > threshold`: content overlap, URL slug Jaccard, DOM structural similarity (`test-audit-satellite-network/scripts/audit-core.ts` `pair`). Thresholds come from the network's config. A missing one halts with `THRESHOLDS_NOT_CALIBRATED`.
- F7 · A fourth metric, near-similarity, is already advisory: "they never change pass or fail" (`network-near-similarity.ts` header). `calibrate-similarity.ts` says "No decision threshold is set anywhere" for its own cut.
- F8 · Exact checks: a chrome label or a four-word string repeated across two sites (`chrome-repeat.ts`), the client name in directions, the same intent sequence on two sites, generator metadata, EXIF, where the client may be named by site type (`audit-rules.ts`).
- F9 · The network passes an operator gate before deploy (`admin-satellite-approve`, `network-human-gate`).
- F10 · Recorded stops: none on this machine. No satellite run exists in the local state files.

**What it protects.** Sites of one network must not be recognisable as one network once public. That is a public effect, so the exact checks are protection.

**Options.**

- O1 · Exact leaks and repeats are protection and stay as stops. The three fuzzy thresholds stop nothing. Their numbers go on the report the operator reads at the network gate.
- O2 · Keep all as stops.
- O3 · The operator decides each of the three by name.

**Recommendation: O1,** asked as one question, because whether "too similar" is protection is the operator's call (N3). Reason: an exact repeat is a yes or no fact. A similarity number against a tuned cut is a judgment about how alike is too alike, and the framework already treats one such metric as advisory (F7). The operator gate is the catcher (F9). Cost: a network over a threshold reaches the operator, not a halt. If the operator calls similarity protection, O2 holds and the three rows join N3.

**Pitfalls.** R9 · `THRESHOLDS_NOT_CALIBRATED` would halt a network for a number nobody stops on. Done-criterion: under O1 the calibration halt goes with the stop. R10 · The report must show the three numbers with their thresholds, or the evidence is lost. Done-criterion: the gate's summary names each pair over its cut. R11 · Exact checks must not move. Done-criterion: `chrome-repeat.ts` and the client-name checks are in the N3 list before this leaf starts.

**Proof.** Unit run of `run-network-comparison.ts` on the fixture network with one pair over the DOM threshold: `overall_status` fail before, pass after with the pair listed. One pair with a repeated chrome label: halt before and after.

## Research

Nothing first-hand in the window beyond map-merged. Two web searches, 2026-12-04: "replacing blocking quality gates with LLM judge evidence agent pipeline scripted checks vs LLM-as-judge 2026", "LLM-as-judge design quality copy quality deterministic checks false failures October November 2026". Results were vendor guides (Arize, Statsig, Splunk) and undated posts. They agree that scripts gate structure and policy and a judge handles meaning. None is a dated first-hand case of retiring a gate.
