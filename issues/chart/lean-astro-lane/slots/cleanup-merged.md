# Cleanup fork, merged (A, B, C, D), 2026-12-06

Sources: slots/cleanup-A.md, cleanup-B.md, cleanup-C.md, cleanup-D.md. Tags name the slots. Slot cites are `file:line` in slots/. A is the door's own note, not a decision. Repo cites were opened by the merger.

## Q1 Offer-lane `check-extracted-entries.js`

- Agreed: trim to facts, delete heuristic matchers, website derivation stays, any model trial is later and measured (A,B,C,D).
- Differ the cut line: by finding code, with stay and go lists (B cleanup-B.md:19-25). By function, delete `synthesize`, `auditCoverage` and the two-pass loop (C cleanup-C.md:16). By schema and field role (D cleanup-D.md:82).
- Differ `unbound-unit` evidence and `EVIDENCE-CHOICE`: keep, with a plain containment test, since it never stops alone (B cleanup-B.md:26). Delete with `auditCoverage` (C cleanup-C.md:16, :41). D keeps model choices in the existing coverage flow (cleanup-D.md:79). A silent.
- Differ fixtures: delete cases of cut codes, keep fact cases (B cleanup-B.md:30, D cleanup-D.md:82). Delete all 775 files and write one compact test (C cleanup-C.md:43). Delete heuristic fixtures (A).
- F1 `blankShownCovered`. B: crediting that suppresses `blank-shown`, it goes (cleanup-B.md:23). C: a surviving "required fields non-blank" fact (cleanup-C.md:20, :34). Repo: `check-extracted-entries.js:1203-1210` skips a `blank-shown` finding when it returns true, and `_shared/libraries/binding-resolution/index.js:164-166` says true drops the finding. B is right. `section-contract.js:391` also calls it, so the cut removes the call, not the library function.
- F2 what emits `unbound-unit`. C: once `auditCoverage` goes, nothing emits it (cleanup-C.md:41). Repo: `check-extracted-entries.js:872` in `checkSecondaryUnit` also reports `unbound-unit`. C's claim holds only if that branch is cut too.
- F3 fix count. 31 (A, B by `git log`, cleanup-B.md:27). 31-41 (C cleanup-C.md:19). 33-41 (D from the map, cleanup-D.md:81). Repo: `git log --since=2026-10-03` with `fix` subjects gives 31 on the script, and 31 with the test folder added. B's count reproduces.

## Q2 `verify-mockup-fidelity.js` survivors

- Agreed: keep component-map schema and status checks. Tag, id and class comparisons go. The likeness choice is recorded in `fidelity_report` before layouts (A,B,C,D).
- Agreed fact: "every `comp-*` maps to a file" is not a stop today (B cleanup-B.md:75, C cleanup-C.md:66, D cleanup-D.md:87). Repo: `verify-mockup-fidelity.js:314-319` pushes an unmatched library `comp-*` to `findings` only, and `:437-439` checks only for a non-empty `astroComponent`. A's "survivors as listed" (cleanup-A.md:4) assumes a check that does not exist.
- Differ file-exists check: add it now (C cleanup-C.md:59, D cleanup-D.md:87). Plant a map entry naming a missing file first, add the check only if nothing else fails (B cleanup-B.md:76).
- Differ other survivors: keep duplicate keys and "mockup `data-section` with no component" (B cleanup-B.md:72-73). Delete duplicate and dynamic `data-section` checks (C cleanup-C.md:60). B M2: that exists fact repeats `parity` four phases later (cleanup-B.md:108).
- Differ direct builds: `fidelity_report` in the log is enough, the caller reads its return (B cleanup-B.md:82, A). Record in `build_report` under a likeness section (C cleanup-C.md:63, D cleanup-D.md:87).
- C only: blueprints pass `component_library_path` as a directory while the script expects a file, an EISDIR risk once registered (cleanup-C.md:94). Offer builds need `--offer-slug` (cleanup-C.md:89).
- B only: `fidelity-gate.md:60-63` makes prose stops on checks the script never runs. `COMPONENT-CHOICE` at `component-build.md:166` is a second record with no reader (cleanup-B.md:100-101).
- Contradictions between slots: none.

## Q3 `default` route

- Agreed: if kept, `default` becomes an ordered list and `whole-skill-default.md` goes only after mapping and a packet-size measure (A,B,C,D). Middleware, SEO, Optimize, Testing and Document have no phased file (B cleanup-B.md:119, C cleanup-C.md:133).
- Differ should `default` exist: A decides first, and if a GitHub search finds no caller, remove the route and file with one message (B cleanup-B.md:112, :124). Keep it callable (A, C, D cleanup-D.md:96). C asks whether direct builds should call the phased routes in sequence instead (cleanup-C.md:145).
- Differ fit: C measured `default` at 232,915 chars (9 of 10 pages) and estimates a naive list near 415,000, so deletion waits for lean-skill-text (cleanup-C.md:107-109). The 415,000 is a byte sum, not a run. B: about four times the text (cleanup-B.md:125). D: measure default plus one common and one rare route (cleanup-D.md:98).
- B only, low confidence: the parallel-execution hook refuses a dispatch naming `phases/whole-skill-default` without an override (`validate-parallel-execution.ts:477-494`). A list loses that refusal (cleanup-B.md:116, :142).
- F4 callers of `default`. B: nothing dispatches it, tests only (cleanup-B.md:115, :135). D: deleting it breaks consumers (cleanup-D.md:96). C: no blueprint invokes it (cleanup-C.md:145). In-repo facts agree. The dispute is external consumers, and neither B's nor D's GitHub search finished (cleanup-B.md:122, cleanup-D.md:114). Not resolved.

## Q4 Shadow thresholds

- Agreed: delete each with its owning change, never in a later sweep (A,B,C,D).
- Differ template timing: delete the two PASS/FAIL templates first, in the first gate-membership leaf (B cleanup-B.md:155, :159). Each row in the same leaf as the gate it shadows (A, C, D).
- Differ scope: B adds the 90% writer warning (`whole-skill-default.md:602-606`) and the font spot-check (cleanup-B.md:161-162). C adds recovery rows of cut gates, the dead Check 12 `proseClasses` bullet and the `performance-checklist.md` Lighthouse text (cleanup-C.md:158-160). Repo: `post-build-gate.md:175` and `:245` still name `proseClasses`.
- F5 where the 0.8 row lives. C: in `pre-page-gate.md` and in `whole-skill-default.md` `### CHECKPOINT GATE` (cleanup-C.md:156). B: the monolith copy already reads "(no floor)" (cleanup-B.md:157). Repo: `pre-page-gate.md:65` has `>= mockup sections * 0.8`, and `whole-skill-default.md:848` reads "printed (no floor)". B is right. Only `pre-page-gate.md` holds the 0.8 stop.

## Q5 Dead parts

- Agreed: keep `version-migration`, reached from `environment-check.md`, `convert-fit.ts:1001` and `migrate-to-baseline.js` (A,B,C,D). Delete `verify-nonindexable-archetypes.js` and its fixture, keep `kit/nonindexable-archetypes.json` (A,B,C,D). No slot established consumer absence on GitHub (B cleanup-B.md:217, D cleanup-D.md:114).
- Differ `build-mockup` and `mockup-analysis`: decide after Q3, both go if `default` goes (B cleanup-B.md:201). Delete if a GitHub search finds no consumer (C cleanup-C.md:204). Keep `mockup-analysis` while default or local planning uses it, keep `build-mockup` until reachability is proven (D cleanup-D.md:111). Search before any cut (A).
- Differ `prune-sitemap-noindex.js`, not in the fork: delete, self-test only (B cleanup-B.md:195). Probe callers first (C cleanup-C.md:239). Repo: outside its own file only `package.json:87` (`--self-test`) names it, as B says.
- F6 which `state-machine.json`. B and C: the skill's `dev-build-astro/state-machine.json` has no reader, and the validator reads `.claude/workflow/state-machine.json` (cleanup-B.md:193, :212, cleanup-C.md:197). D: `loadStateMachine` is the reader, so retire the file with the validator under lean-walk-control per retire Taken 2 (cleanup-D.md:111, :113). A: delete it "with the troubleshooting doc line" (cleanup-A.md:7). Repo: `validate-state-transition.ts:31` resolves `workflow/state-machine.json`. `docs/troubleshooting.md:168` names the workflow file. `lean-walk-control/forks/retire.md:22` (Taken 2) names the validator, the workflow file and its three texts. Nothing in `.claude` references the skill's copy. B and C are right. A and D mix the two files, and the fork question repeats the mix.

## For rebuttal

- B: (1) Q1, keep `unbound-unit` evidence when C deletes it and classes 3a drops output no review reads. (2) Q2, a planted probe before the file-exists check, when C and D add it now. (3) Q3, removing `default` on a search that cannot prove absence (D).
- C: (1) Q1, `blankShownCovered` is a credit, not a non-blank fact. (2) Q1, `checkSecondaryUnit` still emits `unbound-unit`. (3) Q1, delete all 775 fixtures against keeping fact cases (B, D). (4) Q4, the 0.8 row in `whole-skill-default.md`.
- D: (1) Q5, the skill's `state-machine.json` has no reader and is not in retire Taken 2, so which leaf deletes it? (2) Q2, `build_report` against `fidelity_report` for direct builds. (3) Q3, which consumer calls `default`, given B's tests-only finding.
