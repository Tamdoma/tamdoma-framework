# Admission · slot D

## Q1 · Split decisions, not the validator file

**Evidence.** `infrastructure/enforcement/rules/handoff-schema.ts` emits one outer `handoff-schema-invalid` with *all* inner errors. The inner names are not an exhaustive registry of 26. I counted 28 distinct lowercase hyphenated literal prefixes and four uppercase invariant prefixes in `hooks/validation/validate-handoff-schema.ts`; it also emits plain text and forwards imported refusals. Do not lose those when cutting by ID.

Table: **stops / labelled wrong**. I parsed non-test rows from five real checkout ledgers under `~/Work/{infra/tamdoma,personal}` (excluding .temp copies), selected the outer code, matched distinct literal prefixes **once per event**, then joined timestamp to `.claude/scoreboard/mixed-read.md`. These ledgers contain 25 events, of which 23 join the labelled sample. Two Dec 4 events postdate the sample; “?” flags one unjudged event in that row. The separately frozen fleet sample has 29 total, 21 right and 8 wrong. Counts do not sum: multiple reasons can occur in a refusal; six sample events lack a matching ledger row. Zero means no matching inner ID found, **not** no risk. P = protection candidate, O = objective input, W = walk-owned, F = form candidate. A dash means retained or transferred, no replacement needed.

| Inner ID | Class | Stops/wrong | Catcher if cut, or reason to keep/transfer |
|---|---|---:|---|
| handoff-subroutines-removed | F | 3/3 | Selected route supplies actual units. |
| inputs-subroutines-removed | F | 0/0 | Same route resolver, not caller's unit list. |
| handoff-libraries-removed | F | 0/0 | Resolved skill contract supplies libraries. |
| handoff-deliverable-path-removed | F | 0/0 | Current required deliverable_dir and declared output window; old field must not substitute for either. |
| handoff-ownership-removed | F next to P | 2/2 | Route outputs_written determines ownership. Test that a stale value cannot widen the window. Both appearances coincide with subroutines-removed. |
| handoff-invalid (inner) | W | 0/0 | Invalid effective blueprint selection; distinguish outer missing-handoff error of same name. |
| handoff-blueprint-mismatch | W | 0/0 | Active blueprint identity. |
| phase-not-in-blueprint | W | 1/0 | Phase exists in selected blueprint. |
| skill-not-allowed-in-phase | W | 3/0 | Phase authorizes skill. |
| phase-scope-mismatch | W | 2/0 | Effective phase/scope. |
| handoff-route-invalid | O | 0/0 | Explicit route must be a usable key. |
| phase-route-required | W | 0/0 | Route required by phase. |
| direct-route-required | O | 3/0+? | Two confirmed missing routes; third unjudged. |
| phase-route-unknown | O/W | 0/0 | Explicit direct key vs route taken from selected phase. |
| offer-route-required | O | 0/0 | Offer requires reserved output route; build-specific decision, not a bulk form cut. |
| skipped-phases-invalid | W | 0/0 | Meaning of skip record/blueprint mode. |
| skipped-phase-unknown | W | 0/0 | Skip must refer to an actual phase. |
| skipped-phase-not-prior | W | 0/0 | Sequence. |
| subroutine-outputs-written-unparseable | O/P | 0/0 | Cannot derive promised output targets. |
| subroutine-output-invalid | O/P | 0/0 | Missing usable output path. |
| subroutine-output-placeholder-unresolved | O/P | 3/0+? | Two confirmed inputs missing for resolved window; third unjudged. |
| output-parity-mismatch | O/P | 0/0 | Deliverable dir must cover resolved outputs. Context exception reads activeWorkspace; keep existing resolver. |
| handoff-edit-evidence-invalid | P/O | 0/0 | Path confinement and deploy list vs record structure; never drop whole ID as shape. |
| handoff-amend-decision-invalid | P | 0/0 | Business amendment needs recorded words/date; field presence alone doesn't authenticate consent. |
| handoff-business-path-invalid | P | 0/0 | Canonical business file, excludes from-client, roots and symlinks. |
| handoff-business-path-undeclared | P | 0/0 | Skill must declare business output. |
| unknown-batch-worker | O | 0/0 | Worker must resolve in pool. |
| worker-pin-matches-no-group | O | 0/0 | Declared model/effort has an executable group. |
| INV_DECLARATION_OUT_OF_WORKSPACE | P/W | 0/0 | Invariant target and selected workspace. |
| INV_DECLARATION_NOT_FOUND | O/P | 0/0 | Referenced operator declaration exists. |
| INV_INVALID_SUPERSESSION | P/W | 0/0 | Cannot discard an operator invariant without valid supersession. |
| INV_MISSING_ACTIVE_REF | P/W | 0/0 | Effective phase and active operator declarations. |

Don't cut unnamed checks by omission. In `validateHandoffSchema`, keep envelope parse, invoked skill match, recipient manifest and output confinement; send phase/dispatch-derived checks to walk. “Same type check” still requires a dominating parse at *each* entry. In the 29-case sample, the other five wrong events concerned old verified-input bookkeeping (2), cross-owner-write bookkeeping (1), a contained parent-segment path (1) and phase drift (1). None establishes grounds to remove identity, output path confinement or required elections. Retain the single-workspace reader list for touched files, not a new resolver.

**Decision.** Existing class rule applies where meaning and authority really are unchanged; N3 and any changed outcome are operator decisions. Options: retain all five specific legacy stops; replace them by a blanket unknown-field veto; or **remove just the five legacy vetoes after proving they have no effect** (recommend). Blanket strictness creates refusals for future non-authoritative metadata and extends the scope. Cost of removal: stale keys can look meaningful. Crucially `_shared/scripts/context-build.ts` injects the **raw handoff text**. A field ignored by the parser can still tell the model to use an obsolete route/output. Demonstrate the canonical route, libraries and write window stay authoritative and that contradictory stale directions are not treated as instructions. If contradictory values change the actual task or target, that branch fails classes 2a: leave it for a named decision, not a migration or silent alias.

**Proof:** using the real Skill pretool in a disposable root, compare a valid handoff with and without a formerly rejected redundant key. Same admitted skill, resolved route and window, not merely same exit. The neighboring handoff missing its real required path, or claiming another owner's target, must still be refused before a window opens. Record before/after; a headless hook replay suffices for authorization. Inspect delivered page one for the residual text issue; a pure validator unit can't establish what a writer reads.

## Q2 · Context embed: named choice, not “D says keep”

`enforcement/rules/context-embed.ts` requires unit execution, unit_spec_path, a skill with optional embed_as and, for the missing-value refusal, a supplied handoff value. Unreadable spec can block **before** the supplied-value test. The rule tests non-null presence, not usable voice sources; an empty object passes. Zero events for either inner code in the five ledgers and no labelled right stop. `write-content/SKILL.md` declares brand_voice_path → inputs.voice; confirmed in Flexadur's GitHub copy at bec2280e. Unit subroutines read voice.sources. This is a real data dependency, not an N3 boundary by itself. Blueprint-derived unit selection also calls `resolveHandoffRouteEntries → resolveHandoffPhase`; don't transplant walk resolution here. The rule looks up invocation.skillName, whereas the schema rule resolves the effective target skill; don't assume direct and slot entry are equivalent.

Options: keep this dispatch stop; delete it because history is quiet; or **retire it only if the existing writer/producer catches missing sources before drafting**. Recommend the third. `write-content/subroutines/prep/extract-unit-specs.md` requires sources or neutral-draft approval; unit instructions and init-manifest carry the references. But `_shared/scripts/batch-lane.ts:writerSourcePaths` defaults missing voice to empty sources, so it isn't a deterministic equivalent. Don't add another validator simply to remove this one.

Proof: same unit with bound source present vs previously supplied source lost between prep and unit; also legitimate neutral-draft approval. Replay prep-to-unit input and inspect actual delivered source paths. Existing context-embed.test.ts only proves the old predicate. If the downstream path cannot distinguish silent loss from authorized neutral writing, keep the named stop pending a decision. No paid run for this investigation.

## Q3 · Undeclared Agent: N3 capability, walk-owned lookup

`pretool/pretool-agent.ts` resolves the calling fork against **running dispatches** before checking the union of tools and allowed-tools in skill-registry.ts. Main session and a caller with no running skill pass; lookup error, ambiguity and an omitted Agent capability are distinct. Eight real undeclared-agent stops, eight labelled right (`mixed-read.md`). Before the check, a reviewer launched 22 agents and left 17 waits (`issues/closed/review-cost-groundwork/undeclared-agent-refusal/brief.md §Why`). The 8 cases include sibling retries, not 8 incidents.

Options: ordinary runtime fact, removable by future named decision; or **operator confirms N3: only the authorized skill may launch another agent**. Recommend N3. Authority and resource use change; no equivalent pre-launch catcher demonstrated. Don't delete/duplicate state lookup here; same caller/payload with changed dispatch record can change the answer. Preserve ambiguity/error refusal without treating a lookup crash as an attempted unauthorized launch. Proof: existing spawned Agent hook in `hooks/tests/pretool-agent.test.ts`: same fork, otherwise equivalent skill declarations with/without Agent; permit/deny respectively; main remains permitted. No full walk.

## Q4 · Three scans: verification ownership, not three runtime stops

`git grep -l <module-stem> -- '.claude/**/*.ts' package.json` finds only the corresponding test importer per module. No attributable user-hook refusals; searched non-test ledgers and census. They do run in verify:

- **S1** validate-handoff-fixtures.test.ts checks canonical valid/invalid **shipped fixtures**. Only Lens/activate-partner findings block; other findings warn (findingSeverity). Preserve negative identity/target coverage until the audit shows an equivalent.
- **S2** producer-consumer-bindings.test.ts exercises live blueprint→recipient bindings, including rebuild's receiving route, plus shape pins. Missing required input at runtime catches at dispatch, **not before shipping**.
- **S3** write-lane-reachability.test.ts exercises proposed writer declarations against actual allow/refuse logic, including from-client and canonical logs. An allowed handoff whose promised output can't be written fails late without this check.

Options: keep each whole module, cut as dead, or **hand case-level decisions to lean-tests, keeping executable scans until that review**. Recommend handoff, not another operator approval of test mechanics. No new N3 runtime rows; S1/S3 exercise protections. Existing ownership: hook-guard-test-audit/design.md explicitly lists S1; assign/confirm S2 and S3 with the audit or walk owner before any deletion. Wrong-stops/classes 4a already coordinates the held audit. For each proposed redundancy plant one invalid fixture, missing producer binding or unreachable declared lane and a valid neighbour in a disposable tree; run the *surviving verify reader*, not just the runtime parser. Existing small scan tests suffice. If no pre-ship catcher, report that cost for a named decision.

**Additional practitioner evidence.** Simon Bauer (SonarSource), [Claude Code #104295](https://github.com/anthropics/claude-code/issues/104295), Oct 22: a fixed Agent input enum rejected a gateway model another execution path already accepted. [MCP server operator wudstrand, #113626](https://github.com/anthropics/claude-code/issues/113626), Dec 2: optional fields omitted by the caller arrived as explicit null after host schema handling, changing PATCH semantics. Firsthand reports, not rates. Both support testing the actual delivered input at both entries, not equating schema similarity with identical function. GitHub searches included `additionalProperties`, `InputValidationError`, `inputSchema validation` in Claude Code and merged Codex PRs on strict tool schema. No stronger measured result specific to removing these legacy keys.
