# Fork notes A: named-removals

Slot A, 2026-11-11. Written before reading slots/named-removals-B.md. "A" marks lines A read or ran. "agent" marks a fact agent's return whose cited lines A did not reopen. Tier for all evidence: better-than-training (code and records in this repo, read 2026-11-11).

## Q1 humanizer validator

Pick: 1a. All nine rules stop refusing the changelog draft.
- Reason: the matcher is wrong both ways (humanizer-occurrence-count rule-fate Findings: one dash in 21 words refused, three in 200 pass, `enhanced` trips `enhance`, "where is a" trips "here is a"). No block of a real changelog is on record. The refused writer gets no message to repair from.
- Cost: no script stops an assistant phrase ("As an AI...") in a client changelog. The skill names no review step (A: `cast-draft-changelog/SKILL.md`, `subroutines/validation/post-render.md` steps 4 and 5). What still catches it: the operator reading the draft before it goes to a client. Nothing automatic.
- Rejected 1b: keeps the runner, wrapper, fixtures and two verifiers alive for two phrase lists. 1c: 35 saved files newly fail on valid bold labels (rule-fate Findings). 1d: the same files change twice.
- Duty sites (agent): `cast-draft-changelog/scripts/humanizer-wrapper.ts:28-35` (`HUMANIZER_BLOCKED`, `HUMANIZER_CONFIG_HALT`), `scripts/run-dry-run.ts:7,17`, `SKILL.md:4,50,101,117`, `subroutines/validation/post-render.md:4,8,11`, `test/run-fixtures.ts:10,108-114,279-281`, `hooks/tests/scratch-writer-isolation.test.ts:106-119`, `package.json:143,170` (`verify-validator-fixtures.ts`, `verify-rule-consistency.ts`, neither in `framework:verify:cheap`), validator `scripts/collect-all.test.ts`, `kit/fixtures/` (30 folders).
- After 1a the script has no run-time caller. The backlink audit reads rule text only (`test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md:7-9,49`) and never runs the script (agent).
- Model-facing: the changelog skill's instruction text loses two steps. The backlink audit's text does not change under 1a, so its seven saved sessions stay valid and no paid capture is needed. The paid capture in the parked chart (its question 3) arises only when the dash rule text itself is deleted.
- Pitfalls: asking twice. Removed by one sentence in the round: a reply to question 1 here also settles the parked chart's questions 1 and 2, and its questions 3 and 4 matter only if the operator also wants the dash advice text deleted. A style-repair instruction returning: the leaf deletes steps 4 and 5 and adds none.
- Question the fork does not ask: whether the unused script, its fixtures and verifiers are deleted or left. A: deleted with the last caller (signposts: a guard goes with the part it guarded).

## Q2 Phase Contracts tables

Pick: 2a.
- Facts: 23 kinds in `hooks/infrastructure/phase-contracts-coverage.ts:50-136`. Kinds 1 to 20 read the tables. Kinds 21 to 23 come from `checkPhaseRoutes` (`contracts-verify.ts:913`) and `checkMockupPublicationRoute` (`:929`), which read phase routes and skill frontmatter, not the tables (agent). The parser's only non-test importer is `contracts-verify.ts:20-21` (agent). 13 files carry the section, 20 to 92 lines each (agent, table in the follow-up return).
- `validateBlueprintRows` (`scan-section-shape-alignment.ts:339-351`) requires three literal strings in five blueprints. Today those strings sit inside the Phase Contracts section (`_template.md:195,199`) (agent). It must go with the tables or the tables cannot be deleted.
- Record: the ledger holds 10 real `contracts-verify` rows. One is a table kind (`unclassified-phase`, landing blueprint). The other nine are `log-facts-contract-stale`, `skill-dependencies-stale` and `skill-frontmatter`, which this question does not touch (A, ledger).
- Reason: the tables are a second description of what gates already do. No run-time reader. They cost authors a duty in three skills and the merge a refusal on wording.
- Cost: nothing checks that each promise in a blueprint names a gate that exists. A promise without a gate becomes a design-review finding, not a merge red.
- Rejected 2b: an unchecked table drifts and then misleads its reader. The signposts say a rule that does not earn its place goes with its instruction text. 2c: no defect caught is on record.
- Duty sites (agent): `meta-create-blueprint/SKILL.md:311,313,332,429-430,474,481`, `libraries/blueprint-quickref.md:29,97,99,133`, `meta-create-extension/SKILL.md:117`, `subroutines/finalize/write-definition.md:51,80`, `meta-update-skill-subroutines/SKILL.md:259,261,271,391-392,456-457`, docs `concepts.md:12,20`, `extensions.md:13,79`, `llm-context.md:164`, `framework-overview.md:538`. Tests: about 28 table cases in `hooks/tests/contracts-verify.test.ts:237-439`, one in `extension-verify-gates.test.ts:425`, a fixture string in `scan-section-shape-alignment.test.ts:59`.
- Survivors: kinds 21 to 23 and their about 17 tests, the rest of `contracts-verify` (dependencies, log facts, frontmatter), the section-shape scan's fixture and component checks, every phase gate.
- Model-facing: blueprints are read by the running session, so 13 blueprints lose 20 to 92 lines each. A's reading: a saved recording does not go stale from that, because no recorded writer prompt embeds the table. Not verified by A. The leaf checks it before deleting.
- Pitfalls: deleting the route checks with the tables. Removed by a done-criterion: the three route kinds keep their tests green. An extension proof that depends on the table (`fixture-extension-proof.md`, `extension-verify-gates.test.ts:425`): the leaf names what that case proved and what proves it afterwards.

## Q3 selection-writer

Pick: 3a.
- Facts: `pretool-bash-lease.ts:26` refuses when `agentId` is set and the command text matches `/select-mockup\.ts/` (A). Seven real ledger rows, all read-only commands (`grep`, `sed`, `cat`, a `wc` loop). Five on 2026-10-17, two on 2026-11-11 from this session's own fact agent (A, ledger, full command text read). In all seven the path is an argument of a read command, never of `bun` or `node`.
- No second guard exists: `validate-selection-fields.ts:15-16` says Bash writes are outside it, and `select-mockup.ts` has no caller check (agent). So the hook is the protection and stays.
- Real forms (agent): `bun .claude/workflow/scripts/select-mockup.ts select <artifact> --words "..."` and `... import <path> --source-root <dir>` (`local-business-website.md:891,897`).
- Mechanism A proposes: refuse only when the script is what `bun` or `node` runs. No command parser exists in the hooks (agent), and none is needed for that test.
- Leaf must show: the seven recorded commands pass with `agent_id`. The two real forms are refused with `agent_id`, also after `cd x &&`, with an absolute path and with `bun run`. The same forms pass without `agent_id`.
- Cost: a fork that runs the script through `sh -c` text or a copied file is not caught. Today's match catches the first only by accident.
- Rejected 3b: seven false refusals, zero true ones on record.
- Side fix in the same leaf: `hooks/tests/block-ledger.test.ts:146` uses a path where the script does not live (agent).

## Q4 assemble parity test

Pick: 4a.
- Facts: `body-binding.test.ts:348-435` builds a git worktree at `c13538d8c`, runs `assemble-page.ts` in both trees and compares pages byte for byte (agent). It was the proof of one extraction. Any intended change to the assembler's output now turns it red, and it needs an old commit to exist in the clone.
- Kept cases that should catch an assembly defect: `write-satellite-content/test/assemble-page.test.ts` and `body-binding.test.ts:437` (agent, not read in full by A).
- Leaf must show first: a planted defect in the assembler turns a named kept case red. Only then the old-checkout case is deleted. If no kept case goes red, the leaf adds the missing current-behavior case first.
- Rejected 4b: a guaranteed false red at the next intended output change, 13 s per run, one recorded timeout.

## Q5 remote-image recorder

Pick: 5a, as unnamed-verify-reds repairs Taken Q1 already shaped it.
- Facts: `run.js:49-57` logs every request and CONNECT, `:92-96` fails on any entry. The Host header is not read (A). The header comment says zero CONNECT entries is the proof.
- Cost: none on the proof. A download goes through the proxy as a full URL or a CONNECT, and both still fail the test.
- Leaf must show: a path-only request with the recorder's own Host is printed and ignored, and a full-URL request, a CONNECT, another Host and a missing Host each still fail.

## Q6 copied-rule checks

Pick: 6c, keep. Not for the operator.
- Facts: the writer gets the constraint text and the spread rules only from the markdown copies. The code constants are the comparison target, and the spread constants are also the validator's own violation text (`check-homepage-directions.ts:134,139,217,225`) (agent). The photo rule version is checked on every verdict by `verify-rendered-review.ts:525-528` (agent).
- So each check is the agreement test for a kept second copy, the shape the standing design asks for. Without it the instruction and the validator can drift apart, and the writer is then refused for following its instruction.
- 6a makes that drift silent. 6b is the right shape (one definition, sent by the context builder, as `display-design-rule-owner` did for the package rules), but it changes writer context and nothing on record shows these checks refusing valid work. No review trigger of the 2026-10-16 decision applies.
- Record 6b as the shape to use when a chart next touches those rules.

## Q7 skill size rule

Pick: 7b, keep. A's leaning: do not ask, but one fact argues for asking.
- Facts: `scan-skill-shape.ts:431-440`, `HARD_THRESHOLD = 500` (A). No tracker file exists, so the no-growth branch never runs (agent). 95 skills, none above 500, `dev-build-astro` at exactly 500, `meta-create-blueprint` at 494 (agent). No ledger row. One closed record of a forced trim, `write-content` 506 to 496 (agent).
- `skill-shape-contract.md:43` calls the size guideline "a pressure signal ..., not a functional limit" (A). The scanner refuses. Text and check disagree.
- Reason to keep: a `SKILL.md` is loaded on every dispatch of its skill, and nothing else pushes length down.
- Either way the contract line and the scanner must say the same thing. Under 7b the line is corrected in the `skill-deps-remnant` leaf. Under 7a the scanner stops refusing.

## Round shape

- Five questions to the operator: Q1 to Q5. Q6 and Q7 are named in one line as looked at and kept, with the reason.
- Order for the operator: selection-writer first (the only one with recorded false refusals), then humanizer, tables, parity test, recorder.
