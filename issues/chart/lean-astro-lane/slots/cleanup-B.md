# Fork notes B: cleanup (lean-astro-lane)

Slot B, 2026-12-05. Blind: no other slot's fork notes read. Read: `forks/cleanup.md`, both INTAKE files, `slots/map-merged.md` with `## After rebuttals`, `CHART.md` `## Destination`, the locks named in the brief, B's own `map-B.md` and `map-rebuttal-B.md`.

Evidence marks. (H): from one Haiku Explore run with `path:line` cites, read 2026-12-05. (B): B opened the line or ran the command itself. Aliases: `AS/` = `.claude/skills/dev-build-astro/`, `EM/` = `.claude/skills/dev-build-emdash/`, `H/` = `.claude/hooks/`.

The Explore run reported that one early grep printed lines from `issues/`, this chart's `slots/` folder included, before it fixed its exclude flags. It said no claim rests on them. B saw none of those lines.

Main point: three statements in the fork do not match the code.

- F1 `AS/state-machine.json` has no reader at all. `validate-state-transition.ts` reads a different file (Q5).
- F2 `version-migration` is not dead. A routed subroutine and an emdash refusal send people to it (Q5).
- F3 The fidelity script does not stop on "every `comp-*` maps to a file" today. That line is a finding with no exit effect (Q2).

## Q1 Offer-lane `check-extracted-entries.js`

**Pick: trim to facts as the fork says, with the line drawn by code.**

- Stay (exists, valid, not blank, resolves): `HALT: INVALID_INPUT`, `missing-unit`, `props-unavailable`, `binding-missing`, `unresolved-ref`, `placeholder-target`, `props-misfit` (a prop name absent from the component's Props or a type mismatch), `blank-shown` in its plain form, `HALT: INVALID_COVERAGE_CHOICE`.
- Go (matching writer prose against data values to infer relations):
  - `broken-relation`, all four forms.
  - The sibling-claim part of `n1-unresolved`.
  - The crediting that suppresses `blank-shown` (`blankShownCovered`).
  - The joint synthesis matching.
- `binding-invalid` goes to the classes 2a table as a repeated type check. Its authority is built from the same section it is compared with (H, needs judgment).
- `unbound-unit` evidence and the `EVIDENCE-CHOICE` record stay. This is the lock's evidence pattern and it never stops alone. Its producer keeps the simple test only: a writer unit's normalized text is contained in some entry value. A false "unbound" then costs the model one recorded line, not a stop.
- Reason: the fix history. Of 31 fix commits on the script since 2026-10-03, about 20 subjects are matching, relation or crediting fixes and about 9 are fact checks.
- Website derivation stays as is. A model-extraction trial is a later measured question. Agreed.
- Cost: a crossed title and body, or steps out of order, on an offer page is no longer stopped by script. The reader is `finished-site-review` through `render-minimal` on the landing blueprint, for looked-at pages.
- Fixtures: cases for cut codes go, fact cases stay.

**Rejected**

- Delete the checker. Placeholder hosts, dangling references and blank required values in data files are facts, and no later gate reads the data files for them.
- Keep as is. It is the measured hotspot.
- Move the offer lane onto `derive-page-data.ts` now. Derivation landed 2026-11-24/25 and has ten days of history. No data supports a migration yet.

**Evidence**

- E1 repo code (H, full read): the script has no fuzzy score. Text is normalized, then exact equality under 4 characters, else substring containment. `AS/scripts/check-extracted-entries.js:240-254`. Exit rule `:1293`. `unbound-unit` prints as evidence and is left out of the exit code, `:1275-1277`, `:1291`.
- E2 repo code (H): code list with lines. `broken-relation` in `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js:719-776` and the script `:625-636`. `blankShownCovered` suppression `:1201-1210`. Coverage audit `:691-716`.
- E3 git (B): `git log --since=2026-10-03` on the script, subjects starting `fix`. 31 commits, the last on 2026-11-25. Sample subjects: "join step title and body in render order", "reject crossed titles and bodies without a claimed step", "credit split list items for shown coverage", "match-all synthesis plus exact cell matching", "marker-insensitive matching, link pairs, joint coverage".
- E4 repo text (H): offer lane only. `AS/subroutines/phases/content-extraction.md:254`. `AS/subroutines/finalize/coverage.md:98,102,112,120`.
- E5 counts (H): script 1,296 lines. `candidate-binding.js` 1,102 lines, shared with design-create-compositions. `AS/test/check-extracted-entries/` 775 files in 52 case directories. Eight hook test files run the script or its corpus.
- E6 blueprint (H): the landing walk ends in `test-verify` route `render-minimal`, which runs `finished-site-review`. `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md:202-212`.

**Pitfalls**

- R1 `candidate-binding.js` is shared. Cutting a code inside the library changes design-create-compositions' stops. Removed by trimming at the call site in the script, which already discards two library results (`:1197`). Done-criterion: design-create-compositions tests unchanged and green.
- R2 The cut line rests on commit subjects, not diffs. Removed by a probe before handoff: tag each of the 31 commits with the code it changed. If a "go" code drew no fixes and a "stay" code drew many, the line moves.
- R3 Dead text beside the script.
  - `coverage.md:50,53` describes `--writer-manifest` and `--secondary` flags the script does not read.
  - The header says "Exits 1 when any finding prints" (`:86`) while `unbound-unit` exits 0.
  - `--coverage-log` is missing from the usage header.
  - Removed in the same leaf.
- R4 `contact-mismatch` exists in the library and cannot fire from this script, which never passes a business contact (`:1183-1191`). Removed by not listing it as a kept protection.
- R5 lean-tests works on the same 775 fixtures and eight hook tests. Removed by order: this leaf deletes cases of cut codes first.

**Missing question**

- M1 After the trim, is this script a registered gate? Today its second run with `--coverage-log` stops work from prose only (runs fork Q3, M1).
- M2 The website lane has its own misfit gate. Do the two lanes now hold two implementations of the same fact checks (placeholder, reference resolves, blank)? The fork fixes "website derivation stays as is", so the question belongs with the later measured one. Signposts 8a applies.

## Q2 `verify-mockup-fidelity.js` survivors

**Pick: the survivors are the map facts and one exists fact. The likeness record is the existing `fidelity_report`. Direct builds need nothing new.**

- Survivors:
  - Component-map parse, `$schema`, status, source and category values.
  - `COMPONENT_SHAPE_UNDECLARED`.
  - Under strict: no `needs-creation` status, and no `matched` entry with an empty `astroComponent`.
  - A mockup `data-section` key with no component.
  - Duplicate keys.
  - Input existence.
- Correction (F3): "every `comp-*` maps to a file" is not a stop today. A library `comp-*` with no matching component is a `[FINDING]` with no exit effect. A comment says strict makes it an error and the code does not. Strict checks that `astroComponent` is a non-empty string, not that the file exists.
- So that survivor needs a decision. B: plant a map entry naming a missing file on the bench fixture. If the build or page-assembly prep fails on it, add nothing. If everything passes, add the file-exists test.
- Go:
  - The tag, id and class comparisons between mockup or library and component source. They judge likeness by source form.
  - The ban on a dynamic `data-section={...}`. It is a source-shape rule for the 2a table. The built attribute is what `parity` and `thin-state` read.
  - Every `[FINDING]` and warning line. They have no exit effect.
- Likeness record: `fidelity_report`, the output key `fidelity-gate.md` already declares and already uses for form differences. It lives in the phase log of the `component-build` route. That route runs before `page-assembly-prep`, where layouts are built, so "before layouts" holds with no new artifact. The model records its choice, reason and the evidence it weighed. No script reads the wording.
- Direct builds (D M2): only the `component-build` and `default` routes run the fidelity gate. The callers with no later finished-site review use `apply-change` or `rebuild`, which never made this judgment. So the one case is a direct `component-build` or `default` dispatch. There the `fidelity_report` in the log is the whole record, and the caller who asked for the build reads its return. No new review step.
- Cost: a component whose root tag or id differs from the mockup is not stopped at `component-build`. `parity` and the review see it at `build-verify` and after.

**Rejected**

- Move the judgment only to the reviewer. The review runs four phases later, after the page fan-out. The builder's own record costs nothing.
- A new fidelity artifact file. It adds a file where an output key exists.
- Keep `--strict` whole. It keeps stops on source form.

**Evidence**

- E1 repo code (H, full read): the script compares `data-section` presence, tag, id and class only, `AS/scripts/verify-mockup-fidelity.js:5`. Errors `:242-253`, `:346-384`, `:392-463`. Findings `:255-273`, `:314-320`. Strict adds two errors, `:432-439`. Comment against code, `:315-319`.
- E2 repo text (H): `fidelity_report` is an `outputs` key of type object, `AS/subroutines/phases/fidelity-gate.md:27-29`. Form differences "are recorded as review findings in `fidelity_report`, not fixed and not halted", `:65`.
- E3 repo code (H): `component-build` route carries `fidelity-gate`, `AS/SKILL.md:276-281`. Layouts are in `page-assembly-prep`, `:289-298`.
- E4 callers (H): `technical-seo-fix` uses `apply-change`, then `remediation` (`.claude/workspaces/website/blueprints/technical-seo-fix.md:21-37`). Redirect rebuild uses `rebuild` (`.claude/extensions/redirect-continuity/extension.yaml:49-66`). Gate repair dispatches `apply-change` (`.claude/skills/_shared/scripts/gate-repairs.ts:59`). The three website blueprints end in `render`, the landing blueprint in `render-minimal`.

**Pitfalls**

- R1 `fidelity-gate.md:60-61` makes "section content is present" and "each interactive element and binding exists" blocking, with "fix the component, or HALT" at `:63`. The script checks neither. That is a prose stop on the model's own judgment. Removed by rewriting those lines in the same leaf as a recorded choice (the shadow-halt pitfall in the merged map).
- R2 A second record of the same judgment exists: `COMPONENT-CHOICE` in `AS/subroutines/phases/component-build.md:166`. A repo grep finds no reader. Removed by one home: fold it into `fidelity_report` or delete it.
- R3 The `default` route copies the call (`whole-skill-default.md:801`). Removed by the Q3 leaf.
- R4 The script is skipped with no `mockup_path` (`fidelity-gate.md:98`). Removed by a truthful no-subject exit when it becomes a registered entry (runs fork Q3).

**Missing question**

- M1 Does anything notice a missing `fidelity_report`? If no schema requires the key, the record can be absent with no signal.
- M2 "Mockup section has a component" at `component-build` and "variant section name exists in dist" in `parity` are the same exists fact about the same names, four phases apart. Keep the early one only if it saves the fan-out.

## Q3 `default` route

**Pick: under the lock, `default` becomes an ordered list of the phased subroutines and `whole-skill-default.md` is deleted, after two probes. B recommends that A first decide whether the route should exist.**

- Facts.
  - Nothing dispatches `default`: no blueprint, no extension, no skill text. Only tests.
  - The parallel-execution hook refuses a dispatch whose entries include `phases/whole-skill-default` for this skill unless a parallel override is present. Today the route runs only with an override.
  - The file is 1,302 lines and restates four gate subroutines with drift.
- The mapping is not one to one.
  - The monolith has phases with no phased subroutine in any route: Mockup Analysis, Middleware, SEO, Optimize, Testing, Document.
  - It inlines extraction and page assembly, which the phased walk gives to two batch skills. A list for one worker must include `phases/content-extraction` and `phases/page-assembly`.
  - The phased subroutines total about 5,800 lines against 1,302 (B's rebuttal count).
- Probe 1: a GitHub search of consumer repositories for a dispatch of this skill with route `default`. B's own search hit the code-search rate limit and is not done.
- Probe 2: packet size of the list against the monolith, the proof the 3a lock already requires.
- Decision rule for A: if probe 1 finds no caller, the stated reason for the Q2 lock ("avoids breaking consumers A cannot see") is answered for this route. The smallest change is then to remove the route and the file with one clear message naming the phased routes (7a). Q2 is A's pick under delegation, not operator words, so A can make that exception. If probe 1 finds a caller, or A keeps Q2 unchanged, the list.
- Cost of the list: a direct run loads about four times the text, and the hook's block stops firing (R1).

**Rejected**

- Keep the file and slim it. Two texts for one job stay, and so does the drift.
- Cut only its duplicate vetoes. Same.

**Evidence**

- E1 repo code (B): `validateInternalParallelSkill` allows when the entries lack `phases/whole-skill-default`, allows with a notice when an override is present, else returns a violation. `H/validation/validate-parallel-execution.ts:477-494`. The skill is `parallel_mode: internal`, `AS/SKILL.md:245` (H). Whether a real direct dispatch reaches this path was not run (H, low confidence).
- E2 repo code (H): `default:` lists `phases/whole-skill-default`, `AS/SKILL.md:264-265`. Callers with route `default` are tests only. `inject-context` refuses a direct handoff with no route (`H/tests/inject-context.test.ts:176-185`).
- E3 repo text (H): headings of the monolith, `AS/subroutines/phases/whole-skill-default.md:112-1275`. Drift: the 0.8 row reads "(no floor)" at `:848`. Its report template lacks six gate lines that `post-build-gate.md:227-236` has. A 90% writer coverage warning at `:602-606` appears nowhere else.
- E4 primary docs, Anthropic skill authoring best practices, undated, from B's map, not re-opened: SKILL.md body under 500 lines, references one level deep.
- E5 other, Itsuki Inoue, Zenn, 2026-08-01, from B's map, not re-opened: "Don't mechanically split a linear procedure just because the line count increased". A reason to measure the list's packet before trusting it.

**Pitfalls**

- R1 The hook's block is keyed on the subroutine name. Replacing that entry with a list lets `default` run with no override: one worker building every page in one context, which the hook exists to refuse. Removed by a part of the option: the leaf agrees with lean-walk-control whether the block moves to the route name or is dropped on purpose. Done-criterion: a `default` dispatch with no override on the fixture gives the same refusal before and after, or the handoff names the change.
- R2 Text and tests name the file: the same input description line in nine subroutines, `AS/SKILL.md:80,224,387,452`, and six test files, among them `H/tests/one-gate-path.test.ts:20,107` and `H/tests/build-routes.test.ts:59`. Removed in the same leaf.
- R3 The 3a library-header migration edits the same files. Removed by order: delete first, migrate fewer entries.
- R4 Twenty gates bind `default` (runs fork Q1). Removed by the binding following whatever this question decides.
- R5 `AS/SKILL.md:406` says the skill plans locally when the route has no entries. `inject-context` refuses that case. Removed by deleting the sentence here or naming it to lean-skill-text.

**Missing question**

- M1 Should the `default` route exist? The fork asks how to rebuild it, not whether.
- M2 "Mapped" has no end state. Each monolith item with no phased home (Middleware, SEO, Optimize, Testing, Document, the 90% warning) needs port or drop. B: drop unless a phased route already does it.

## Q4 Shadow thresholds

**Pick: yes. Each threshold is deleted in the leaf that changes its owner. The two report templates are deleted first.**

- T1 Components >= 0.8 x mockup sections (`pre-page-gate.md:65`): with the pre-page prose call (runs fork Q3). It is a leftover. Its copy already reads "(no floor)", and `component-build.md:166` replaced it with a logged choice.
- T2 Mockup coverage >= 95% (`build-verify.md:223-227`, `:264`, copies at `whole-skill-default.md:1187,1298`): with the `build-verify` binding leaf (runs fork Q1).
- T3 The PASS/FAIL template (`post-build-gate.md:205-263`, with the section-count line `:217` and the font spot-check `:255`) and the second template in `build-verify.md:231-258`: in the first leaf that changes gate membership. The runner's output and `gate_runs` are the record. Deleting the templates first means later gate cuts edit no template rows.
- T4 The second Lighthouse text (`post-build-gate.md:116`, `:228`, `:305-308`): with the Lighthouse leaf (stops fork Q1).
- T5 A 90% average writer coverage warning (`whole-skill-default.md:602-606`, `:1283`): not in the fork. It goes with the file (Q3).
- Font spot-check: delete. Architecture check 21 reads font delivery from dist, and the visual reader is `finished-site-review`.
- Reason: classes 3a removes the stop together with the skill text's fix-rerun line. No script stands behind T1, T2 or T3. The model counts.
- Cost: none in protection. The comparison of built sections with the mockup is the Q2 `fidelity_report` judgment.

**Rejected**

- One sweep leaf for all thresholds, apart from the gate leaves. It leaves a window where a gate is gone and the text still says halt, or the reverse.
- Keep 95% as evidence. A model-counted percentage has no reader.

**Evidence**

- E1 repo text (H): the quoted lines above, each with its path and line. `build-verify.md:225-227`: "If below 95%: Document justified omissions, Or return to earlier phases to add missing sections".
- E2 repo text (H): `post-build-gate.md:54-56` declares `verification_report` (object). `build-verify.md:105-107` and `rebuild.md:14-16` declare `build_report` (string).
- E3 lock: lean-check-classes `forks/classes.md` `## Taken` 3a.

**Pitfalls**

- R1 Deleting a template leaves its output key with no described content. Removed by a probe: grep readers of `verification_report` and `build_report`. If a schema requires the key, it holds the runner's summary line. If nothing reads it, the key goes too.
- R2 The recovery tables in `post-build-gate.md` are how a worker fixes a failing kept gate. Removed by cutting only the rows of cut gates.
- R3 The 3a migration edits the same files. Removed by order, as in Q3.
- R4 A copy survives somewhere. Removed by a done-criterion: a grep of the skill's subroutines for `0.8`, `95%`, `90%` and `PASS/FAIL` returns nothing.

**Missing question**

- M1 T5, the third threshold.
- M2 The fork says "the gate they shadow". T1, T2 and T3 shadow no registered gate. The fork should name each one's owner leaf, as above.

## Q5 Dead parts

**Pick, per part.**

- D1 `AS/state-machine.json`: delete with a restore tag. Correction (F1): it has no reader at all. `validate-state-transition.ts` reads `.claude/workflow/state-machine.json`, a different file. That workflow file and its validator belong to lean-walk-control and are not touched here.
- D2 `verify-nonindexable-archetypes.js`: delete with its fixture, its `package.json` script and its name in the verify lane. It is referenced only by its own self-test. Its exports have no importer. The kit file it reads has other readers and stays.
- D3 `prune-sitemap-noindex.js`: the same status, and not in the fork. Self-test only, 41 fixture files. Delete in the same leaf.
- D4 `version-migration`: keep. Not a candidate (F2). It is reached three ways without a route:
  - `environment-check`, which is in two routes, tells the model to enter it first on existing projects.
  - `convert-fit.ts` sends the operator to it in a refusal that a test asserts.
  - `scripts/migrate-to-baseline.js`.
  - No GitHub search is needed to keep it.
- D5 `build-mockup` (with `transform-mockup-prefix.js`, `verify-mockup-prefix.js`, `test:mockup-prefix`) and D6 `mockup-analysis`: candidates under "code nothing can reach". They are in no route, no batch frontmatter, no blueprint and no extension, and a direct handoff with no route is refused. Decide them after Q3. If `default` becomes a list, the monolith's Mockup Analysis phase maps to `mockup-analysis` and it becomes routed. If `default` is removed, both go with a restore tag.
- GitHub search: required for D5 and D6 only. It must exclude the shipped copy. Every consumer holds the framework's files, so a hit inside a consumer's `.claude/skills/dev-build-astro/` is the copy, not a caller. Search consumer `.spec/`, and consumer-written blueprints, extensions and skills.
- Cost: none in function for D1 to D3.

**Rejected**

- Delete all three subroutines on "in no route". Batch unit subroutines are also in no route, and `version-migration` is reached from prose.
- Keep every file a consumer can see. A file no dispatch can load still costs upkeep: `mockup-analysis` is named in a description line copied into ten subroutines.

**Evidence**

- E1 repo code (H): `H/validation/validate-state-transition.ts:31` reads the workflow file. The other mentions (`.claude/workflow/orchestrator.md:146`, `.claude/workflow/AREA.md:13`, `.claude/docs/troubleshooting.md:168`) name the workflow file too. `AS/state-machine.json` (91 lines) has zero referencing files. One recording names it.
- E2 repo code (H): the validator's call runs only when `previousState` is set, and no call site passes it. `H/index.ts:95-96`, `:258`, `:333-343`.
- E3 repo (H): `package.json:97` and `:201` for D2. `package.json:88` for D3. Fixtures `AS/scripts/fixtures/nonindexable-archetypes/cases.json` and `AS/scripts/fixtures/prune-sitemap-noindex/`.
- E4 repo text and code (H): `AS/subroutines/phases/environment-check.md:69,114`. `EM/scripts/lib/convert-fit.ts:1001`, asserted at `EM/test/convert-fit.test.ts:106`. `AS/scripts/migrate-to-baseline.js:4`. `AS/test/version-migration/` holds 101 files.
- E5 repo (H): `build-mockup` and `mockup-analysis` appear in no `routes:` entry (`AS/SKILL.md:263-321`) and in no batch skill list. The `build-mockup` scripts are named only in `AS/subroutines/phases/build-mockup.md:58,66,74` and `package.json:190`.
- E6 GitHub (B, 2026-12-05): `gh search code` across the organization (69 repositories) for `version-migration` and `build-mockup` returned only framework-repository hits in the first 100 results. The next five names failed on the rate limit. Not conclusive: capped at 100 results, most of them this repository's `issues/` files.

**Pitfalls**

- R1 The open lean-tests leaf `site-build-test-audit` has a verdict section for the `verify-nonindexable-archetypes.js` runner (its `implementation/verdicts/U3.md:267`). Two leaves may delete the same file. Removed by an operator-side step at handoff: A reads that verdict first, and the second leaf skips what the first removed.
- R2 The `package.json` verify lanes are long literal lists (`:198`, `:201`, `:222`, `:238`). Two leaves removing names at once conflict. Removed by one leaf owning each `package.json` edit, in order.
- R3 One recording names `AS/state-machine.json` (`H/tests/fixtures/context-delivery/recordings/new-site/transcript.jsonl`). Removed by a probe that its replay does not open the path.
- R4 The ownership table (`AS/kit/ownership-record.md:12,23,29,30`) tags these parts "default/direct", and the 3a lock deletes that table. Removed by order between the two leaves.
- R5 Deleted shipped files go out on merge, since the release branch publishes on every push to main. Removed by 7a, which answered N5, and by a restore tag recorded at each deletion (Q2 lock).

**Missing question**

- M1 D3, `prune-sitemap-noindex.js`.
- M2 The fork joins the skill's `state-machine.json` with the workflow one. The workflow file and the validator whose call cannot run (E2) should be told to lean-walk-control as a separate item.
- M3 `version-migration` is an unrouted subroutine reached from prose. Does the 3a loader's single existence check see it? For lean-skill-text.
