# Merged notes: named-removals

Merged by A on 2026-11-11 from slots/named-removals-A.md and slots/named-removals-B.md. Tags name the slots that hold a line. A tag cites only what that slot wrote. Evidence tier for code and records: better-than-training, read 2026-11-11.

## Picks

Both slots picked the same option on all seven questions (A,B): 1a, 2a, 3a, 4a, 5a, 6c, 7b. Both say questions 6 and 7 are not put to the operator.

### Q1 humanizer: 1a (A,B)

- Reason: a word or mark count does not show bad writing. The matcher is wrong both ways. No block of a real changelog is on record (A,B).
- Cost: no script stops an assistant phrase or a knowledge-cutoff phrase in a client changelog. The operator reading the unpublished draft is the only place left (A,B). The changelog skill names no review step (A).
- Rejected 1b: keeps the whole machinery for two phrase lists and adds new matching rules without evidence (A,B). 1c: makes seven rules stricter, 35 saved files newly fail on valid bold labels (A,B). 1d: the same files change twice (A,B).
- What still guards the changelog: `run-dry-run.ts` `runDryRun` keeps preflight, proof reconciliation, claim sourcing and link checks, `atomic-write.ts` keeps the write (B).
- Reach, the point A missed (B): the backlink audit applies the same nine rules as a blocking first pass, by an agent reading the rule text, with its own fixture checker `scripts/verify-validation-fixtures.py`. A had written that the audit only reads rule text and so nothing changes there. B is right that this is a second refusal. A accepts. The round must ask the reach by name: changelog only, or both places.
- Paid proof (B; A had it only for the dash text): changing the audit's instructions makes the seven saved sessions stop proving behavior. The one capture is `bun .claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts`, one Sonnet session at medium effort, no price on record, a use of N1 named to the operator. No changelog recording exists that needs renewal (B).
- Holders for the changelog (A,B): `humanizer-wrapper.ts`, `run-dry-run.ts`, `scripts/lib/halt-codes.ts` (B), `SKILL.md`, `subroutines/validation/post-render.md`, `kit/quickref.md` (B), `test/run-fixtures.ts`, the validator's nine `kit/rules/*.yaml`, fixtures, `run-validator.ts`, `collect-all.test.ts`, `verify-validator-fixtures.ts`, `verify-rule-consistency.ts`, `package.json` entries.
- Do not delete the validator folder whole: `test-verify/scripts/proper-noun-core.ts`, `render-ready-core.ts` and `check-writing-pages.ts` import `markdown-body.ts`, `paragraph-splitter.ts` and `types.ts` from it (B). A had said "deleted with the last caller". A accepts B: delete only what the import graph shows unused.
- Holders for the audit, if the reach includes it (B): `humanizer-contract/INDEX.md`, its nine `rules/*.md`, `two-pass-audit.md`, `caveat.md`, `exceptions.md`, the audit's `subroutines/validation/anti-ai-smell.md`, `SKILL.md`, `subroutines/phases/whole-skill-analysis.md`, `kit/INDEX.md`, `verify-validation-fixtures.py` `load_humanizer_rules` and its counters, the anti-ai-smell fail fixtures. Source-citation checks and report completeness stay.
- Proofs before deletion (B): the real dry-run and write paths accept a sourced narrative holding a formerly refused phrase. An unsourced claim and a bad link still fail. No style failure code and no repair instruction remain on the chosen paths. Saved sessions stay labelled as history.
- One answer for two charts (A,B): the reply here also settles the parked humanizer-occurrence-count round. A's wording for the round: any of 1a, 1b, 1c here fixes the dash rule's fate with the other eight, the reach question here replaces that round's question 3, and only that round's question 4 (dash advice in the copied skill file) stays its own.

### Q2 Phase Contracts tables: 2a (A,B)

- Reason: the tables are a second description of what gates do. No run-time reader. Unchecked copies under 2b drift and get treated as authority (A,B).
- Cost: nothing checks that each promise has a row, a unique label or an evidence pointer. Accepted on purpose (A,B).
- Facts: 23 kinds, 20 table kinds, 3 route kinds from `checkPhaseRoutes` and `checkMockupPublicationRoute`, which read routes and not tables (A,B). 13 blueprints carry the section (A,B). `validateBlueprintRows` requires literal strings that sit inside that section (A,B). The ledger holds one table-kind row out of 10 `contracts-verify` rows (A).
- Extensions, the point A named only as a pitfall (B): `hooks/tests/extension-verify-gates.test.ts` `phaseContractFindings` runs the same table checks over extensions as a blocking scan. Five extension definitions carry Coverage tables (`emdash-add-offer`, `emdash-cms`, `journey-strategy-buildout`, `redirect-continuity`, `fixture-extension-proof`). `meta-create-extension` requires them. B: include them by name, or the shared parser cannot go. A accepts. The option says "blueprints and extensions".
- Holders (A,B): the table branch of `runBlueprintCoverageChecks` and its five row checks (B), the table parsers in `phase-contracts-coverage.ts`, `validateBlueprintRows` with `BLUEPRINT_ROW_MISSING`, the table cases in `contracts-verify.test.ts` and `scan-section-shape-alignment.test.ts`, the 13 sections found by discovery, `meta-create-blueprint` (`SKILL.md`, `libraries/blueprint-quickref.md`), `meta-update-skill-subroutines/SKILL.md`, `meta-create-extension` (`SKILL.md`, `subroutines/finalize/write-definition.md`), `.claude/extensions/README.md` (B), docs `concepts.md`, `extensions.md`, `llm-context.md`, `framework-overview.md`. `orchestrator/compact-boundary-resume.md` "Phase Contracts Annotation" (B; A's fact agent read that heading as unrelated to the tables, so the leaf checks it before touching it).
- Survivors (B): the three route kinds for blueprints and extensions, `validate-handoff-schema.ts`, the `phase-sequence` rule, `advance-phase.ts` `decide`, `skill-completion.ts`, `deliverable-verification.ts`, the section scan's role checks. The rest of `contracts-verify` (dependencies, log facts, frontmatter) (A).
- Proofs (B): a blueprint and the template without the section pass the kept checks. An extension without Coverage passes. A missing or unknown route still refuses for both. A Lens review route without `connectors/publish` still refuses. A real section mismatch still refuses. No instruction to write or repair the tables remains.
- Model-facing (A,B): authoring instructions and blueprint text change. No recording of those authoring procedures was found, so no paid re-record is established. The leaf proves what any reused recording consumed.

### Q3 selection-writer: 3a (A,B)

- Reason: every recorded refusal is false. Five on 2026-10-17 (A,B) and two on 2026-11-11 from this session's own fact agent (A). No second guard exists, so the hook stays (A,B).
- B's condition: 3a must be a bounded repair with named forms, the mechanism settled before the work order, no general shell parser, and no new permission for forms that cannot be classified.
- Mechanism, A's proposal after B's matrix, probed free on 2026-11-11 (temp folder outside the repo, deleted): refuse when the command text holds the word `bun` or `node` and, later in the same command segment (no `;`, `&`, `|` or line break between), the script name. Pattern probed: `/\b(bun|node)\b[^;&|\n]*select-mockup\.ts/`.
- Probe result (A): the 7 recorded commands and 8 further read forms pass. 16 launch forms stay refused: plain, absolute path, quoted path, `bun run`, after `cd &&`, after `;`, env-prefixed, `env`, `sh -c`, `bash -c`, `eval`, command substitution, process substitution, `bun -e` import, `node`.
- Where the proposal departs from B's matrix: a command that only prints the launch text (`echo "bun ...select-mockup.ts select"`, a `grep` for that string) stays refused. B listed it under pass. Telling it from `sh -c "..."` needs a shell parser, which both slots reject. Cost stated in the option.
- New loss (A): a fork that copies the script and runs the copy is not caught. The old rule caught the copy step by accident. A name built from a variable is caught by neither rule.
- Rejected 3b (A,B).
- Side fix (A): `hooks/tests/block-ledger.test.ts:146` names a path where the script does not live.

### Q4 assemble parity: 4a (A,B)

- Reason: the test proved one extraction. It needs an old commit and a temporary worktree, and any intended output change turns it red (A,B).
- Cost: the old program stops being a broad output check for the two fixture inputs (B).
- Survivors (B): in `assemble-page.test.ts`, "exits 0, prints ASSEMBLY_OK, and writes page plus evidence", "body-position client link replaces the sentinel and stays judged", "a clean swap repair writes the retargeted body verbatim". In `body-binding.test.ts`, the real-assemble acceptance and the binding cases.
- Proofs before deletion (B; A had one unnamed plant): three planted defects each turn a named survivor red, then green after restore: wrong written body or body hash, wrong swap bytes or the old URL back, wrong client link placement or target. `expectedFinalBody` calls the production link injector, so where a plant moves the expectation with it, the leaf first gives that case an independently written expected output. Both the sentinel and the swap branch are covered.
- Rejected 4b. Raising the timeout is not the repair (A,B).

### Q5 remote-image recorder: 5a (A,B)

- Scope exactly as unnamed-verify-reds repairs Taken Q1: a path-only request whose Host is `127.0.0.1:<port>` or `localhost:<port>` with the recorder's own port is printed and not counted (A,B).
- Cost (B): a build that sends a path-only request to the recorder's own address is no longer counted. A had said "none". A accepts B.
- Proofs (B): both Host forms pass and are printed with method, URL, Host, User-Agent and remote port. Another host or another port, a missing Host, a full URL and CONNECT still fail. The planted build fetch in `proxy-control.js` still fails. The test observes the verdict and the printed line.
- The fork's wording gains "another port" (B).

### Q6 copied-rule checks: 6c, off route (A,B)

- Each check is the agreement test for a kept second copy, the shape the standing design asks for. No refusal of valid work, no replaced boundary and no quarterly listing is on record (A,B).
- 6a removes more than copied sentences: `checkSubroutines` also checks the vendored-skill reference and forbidden fields (B).
- 6b is the preferred shape if a later chart touches these rules: one definition delivered by the context builder, then the copies and their checks go (A,B). `context-build.ts` already does this for `SITE_PACKAGE_RULES` only (B).
- B withdraws its map proposal P4.

### Q7 skill size: 7b, off route (A,B)

- No confirmed refusal of valid work and no trigger (A,B). Nothing else is proved to protect against an oversized `SKILL.md` (B withdraws its map claim that context-delivery checks do).
- A's added fact: `workflow/skill-shape-contract.md:43` calls the size guideline "a pressure signal ..., not a functional limit", while `scan-skill-shape.ts` `checkSize` refuses above 500. `dev-build-astro/SKILL.md` is at exactly 500 lines, `meta-create-blueprint` at 494. One closed record shows a forced trim, `write-content` 506 to 496. No tracker file exists, so the no-growth branch never runs.
- A's handling: keep the refusal, name the mismatch to the operator in one line of the round, and correct the contract line in the `skill-deps-remnant` leaf unless the operator says the scanner should change.

## Pitfalls, with what removes each

- A removed refusal returns as an instruction: each leaf deletes the duty text with the check, at every holder listed above (A,B).
- A project stopped on an old stored finding stays stopped (B, A3): A's reading is that none of Q1 to Q5 stores a finding in project state. The changelog refusal is synchronous, `contracts-verify` and the two tests run at merge. Each leaf states that, or proves continuation where it finds stored state.
- Deleting route checks with the tables: the leaf separates them first, proved by the route cases staying green (A,B).
- A green replay taken as fresh proof: saved sessions stay history, and the one paid capture is named to the operator (B).
- No new census, registry, comment grammar or cleanup leaf comes out of these picks (B).

## Round shape

- Five questions to the operator, each independent, no single yes for all (A,B).
- Q1 carries a reach question and the paid capture (B). Q2 names extensions (B). Q3 states its bounded forms and its two costs (A,B). Q4 names both branches (B). Q5 names ports (B).
- Q6 and Q7 are named in one line as looked at and kept (A). B: do not present them as forced choices.

## Points where slots differ

1. Q3 print-only forms: B lists a command that prints the launch text under pass. A's mechanism keeps it refused and states that as a cost.
2. Q1 reach recommendation: B prefers the whole family in both places with the paid capture approved by name. A agrees and recommends that option, with changelog-only as the free alternative.
3. Q7: A names the contract-text mismatch to the operator in one line. B says do not ask Q7. A does not ask it as a question.
