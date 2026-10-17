# Review B: check-defect-statements

Date: 2026-10-16
Phase: check.review
Base: 4eb9edec683936980a17d0847b046959c891e41b
Reviewed head: d6a0270eeffbc35b2de66cd39d44a5c89fa18715
Verdict: fix

## Fixes

### F1. Include the repository checks inside the two excluded Python verifiers

Criterion 1 is incomplete. Plan D6 and the implementation report exclude all Python fixture verifiers as product behavior tests, but two of those programs also contain checks of the live repository:

- `.claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py`: `assert_required_parity` (160), the doc reads in `assert_cluster_taxonomy_determinism` (670), `assert_endpoint_default_context_docs` (788), `assert_bounded_api_contract_docs` (804), `assert_pull_phase_analysis_handoff_docs` (825), `assert_benchmark_input_contract_docs` (838), and `assert_static_doc_hygiene` (850).
- `.claude/skills/test-audit-backlink-portfolio/scripts/verify-toxicity-and-spam-signals-kits.py`: `assert_root_index` (120), `assert_patent_bindings` (130), `assert_toxicity_rules` (140), `assert_spam_signals` (185), `assert_subroutine_contract` (218), and `assert_skill_registration` (367). Review the remaining mixed cases for the same distinction rather than excluding the whole file.

Actual source: `framework:verify:cheap` in `package.json:169` invokes `test:backlink-canonical-pull-fixture` and `test:backlink-toxicity-spam-kits`, whose scripts directly read committed subroutine docs, SKILL.md and kit indexes. For example, removing a required endpoint token from `ahrefs-backlinks-pull.md` reaches the refusal at canonical verifier line 798. Removing a kit index row reaches toxicity verifier line 127. These are repository properties, regardless of the product cases elsewhere in the same programs.

Consequence today: these blocking checks still give a retirement reviewer no prevented outcome or accepted variation at their location, and they are absent from the report's exception list. This fails the brief's category 5 and criterion 1, independently of whether the checks currently pass.

Repair: add the requested statements for the repository checks only, or list genuinely unnameable checks under criterion 2. Include them in the report. Preserve every assertion and refusal. No test addition or expectation change is requested. Correct D6's inventory through the permitted implementation-note mechanism rather than changing a locked design decision.

### F2. Complete the report's per-check statements

The report's section 3 lists the 37 edited gates by skill and ID, but supplies statements for only two examples. Section 5 similarly lists most collector and script finding names without their prevented outcomes and accepted variations. For example, the `token-contrast` ID at report line 95 has neither statement there, and `schema-producer-gate.ts` at line 144 lists only two error names.

Actual source: the implementation report is the review inventory explicitly required by criterion 1(B). The operator uses it to judge each check. Consequence today: its gate and script lists do not contain the information required to assess those checks without reconstructing the missing inventory from source. This is a missing required deliverable, not a preferred table format.

Repair: include each check's location, concrete prevented outcome and accepted variation in the report. Summaries are sufficient and any readable structure is acceptable. Include F1's checks and retain the explicit criterion 2 exceptions.

## Statement assessment

The delivered statements in the 10 enforcement rules, non-engine refusal sites, 37 edited gate descriptions, 23 finding-kind declarations, contracts-verify collectors, six scripts and listed test cases name specific refused outcomes and permitted cases. I accept those delivered statements. F1 concerns checks omitted from that inventory, and F2 concerns the required report content.

The two `No recorded defect` entries explicitly describe today's behavior: EmDash schema-conformance has no recommendations-path argument, and the lease `unowned` refusal is unreachable through `withLeaseAdmission`. They are visible for operator review as criterion 2 requires. The fail-open Read/Bash input and error paths need no refusal statement. `pending-log-read` is excluded by the design.

No documented behavior changed. I opened `docs/reference-index.md`, the hooks/skills/workflow AREA entry points, and `.claude/hooks/README.md`. No AREA.md file is changed or deleted, so the changed-AREA path-listing requirement does not apply. No lesson line is removed. No operator action or reusable Nit is held.

## Test-Change trailers

Commit 26184ca0c87a6cc66e410bf6c7413d081197dfb5 carries these trailers in base..HEAD:

1. `.claude/hooks/tests/backlink-audit-spine.test.ts`: comment-only statements above 16 recording/doc invariant cases, citing brief criterion 1 category 5.
2. `.claude/skills/test-audit-backlink-portfolio/test/promotion-map.test.ts`: comment-only statements above two live-tree cases, citing brief criterion 1.
3. `.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts`: comment-only adoption statement, citing brief criterion 1.
4. `.claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts`: comment-only DOC_CONTRACTS statement, citing brief criterion 1.

All four paths match `src/test-files.ts` in akrogon. Each trailer is justified by the cited outcome. No existing assertion, fixture, output or test name changes. There are no other changed test paths or Test-Change trailers. The design deliberately requests no new tests or mechanical statement-presence checks, so no red proof is due for these prose edits.

## Verification evidence

The planned proofs were run on the latest reviewed head, after all test/helper edits. I read their kept logs with `akrogon log` and reused the evidence because the head is unchanged. The diff changes comments and gate descriptions only. No planned test or runner was skipped, filtered or disabled. Criterion 3 passes. Criteria 1 and 2 were judged by review, as planned, with F1 and F2 blocking criterion 1.

- `check c3-comment-only: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/check-defect-statements/implementation/check-c3-comment-only-1792159955219-2074436.log`
- `check c3-gates-shape: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/check-defect-statements/implementation/check-c3-gates-shape-1792159955381-2074786.log` (five files compared).
- `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/check-defect-statements/implementation/check-cheap-1792159988080-2080294.log` from `akrogon verify` at d6a0270ee; contracts loads successfully, and the changed test lanes pass. Existing lint warnings do not fail this command.
- `check b-final-traces: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/check-defect-statements/implementation/check-b-final-traces-1792160149404-2226541.log` records the live source/read/refusal chain and report gaps for F1/F2. Read back with `akrogon log`. Excerpt: `if required not in text: fail(f"endpoint default-context contract missing {required} in {filename}")`.

No code changed or commit was made during review. Initial review was blind.

## check.repair 2026-10-16

Prior reviewed head: d6a0270eeffbc35b2de66cd39d44a5c89fa18715.
Repaired head: 58e84cfea1fe18cef770a4da7d8bdcbbf3cc390c.
Base unchanged: 4eb9edec683936980a17d0847b046959c891e41b.
Disposition: ready for merge.

B F1 repaired in commit `58e84cfea1fe18cef770a4da7d8bdcbbf3cc390c`: 17 comments describe the repository checks in the two mixed Python verifiers. Before, for example, `assert_endpoint_default_context_docs` went directly from a blank line to its definition. After, its comment states that missing endpoint defaults/bindings can pull the wrong site or overwrite target CSVs, and accepts other wording around those bindings. The source audit also covered fixture index counts, reserved fixture domains, fixture integrity and citation coverage. Their product behavior cases and all executable code remain unchanged. The dated implementation note supplies the step required by brief category 5 and criterion 1 that D6 omitted.

A F1 and B F2 repaired in the authoritative `implementation/report.md` artifact: the 38 gate entries now each carry the statement or the criterion 2 exception, and all previously grouped collectors and script families have individual statement rows. The 17 Python checks are included too. Before, `schema-producer-gate.ts: SchemaVersionBumpRequired, SchemaVersionError` gave only names. After, the two rows each include their prevented outcome and accepted variation. The artifact update is outside the worktree code commit, following the authoritative leaf location. It introduces no repository documentation file or behavior change.

I judged the completed report rows against the source statements, including the newly documented Python checks. Each names a concrete outcome and an accepted case. The original two no-recorded-defect entries remain explicit for the operator. Criteria 1 and 2 are satisfied. No registry, statement-presence check, category marker or test was added.

The plan's existing proof `akrogon verify`, which B did not author, passed on the final committed head. No planned test or runner changed or was disabled. TS and gate inputs have not changed since their original green shape proofs, so those logs remain applicable. The Python AST comparison additionally proves that the new comments changed no assertions or decisions. No red test is required for statement-only edits under plan D8. No merge_checks command ran.

- `check repair-python-final-ast: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/check-defect-statements/implementation/check-repair-python-final-ast-1792160436258-2357498.log`: AST equality against d6a0270ee for both changed Python files. Read back with `akrogon log`.
- `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/check-defect-statements/implementation/check-cheap-1792160462248-2357206.log`: `akrogon verify` on committed head 58e84cfea, green. Read back with `akrogon log`. Includes the two Python verifiers, gate loading through contracts-verify, and all planned cheap lanes.

No new Test-Change trailer is due: both changed Python scripts live under `scripts/`, and their basenames and path segments do not match akrogon's `src/test-files.ts`. No expectation changed. The worktree is clean. No temporary helper file was created.

No Handed to A item or operator action remains. I hold no reusable Nit. A N1 remains within the agreed aggregate write-validator scope, and A N2 has no demonstrated reader error, so neither calls for a repair.

## merge 2026-10-16 — attempt 9132643a-8d27-4f39-bb7f-45eee7569380

Solo rebase target: origin/main at 866a435b4b99e8a2b037782dfb30bb3021aa2461.
Prior reviewed/repaired head: 58e84cfea1fe18cef770a4da7d8bdcbbf3cc390c.
Old base: 4eb9edec683936980a17d0847b046959c891e41b.
Resolved rebase head: 79f727b6e9ea79b962a1a1d07a885f26004a658c.
Final head for checks: 4e003b6752707a5c39257df6d6382316bf2a2e5e.

Conflicts in index.ts, pretool-bash-lease.ts, pretool-skill.ts and contracts-verify.ts retained main's ledger metadata, admission/output-directory ordering and detailed contracts report, plus this leaf's comments. The skill-dependencies statement now sits on verifyContractsDetailed, where that check moved. No test expectation or executable statement was changed by conflict resolution. Commit 4e003b675 corrects the output-directory acceptance statement for main's fail-closed mkdir behavior: an outside-repo directory is skipped with a warning, while an uncreatable in-repo directory now blocks. The report row was updated too.

Computed `git range-diff 4eb9edec683936980a17d0847b046959c891e41b..58e84cfea1fe18cef770a4da7d8bdcbbf3cc390c 866a435b4b99e8a2b037782dfb30bb3021aa2461..HEAD` before checks. Replayed commits change only in their integration context and the comment location, with one added comment reconciliation commit. Re-removal helper returned `none`, so no lesson commit is due. No operator action, grant or live fixture is involved.

Merge verification passed on 4e003b6752707a5c39257df6d6382316bf2a2e5e:
- `check merge-final-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/check-defect-statements/implementation/check-merge-final-range-1792160591098-2453764.log` (read back with akrogon log).
- `check merge-retired-lessons: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/check-defect-statements/implementation/check-merge-retired-lessons-1792160559355-2440685.log` (read back: none).
- `check merge-statements-only: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/check-defect-statements/implementation/check-merge-statements-only-1792160615445-2460914.log`: 488 TS diff lines, no non-comment edits against the fetched main.
- `verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/check-defect-statements/implementation/check-verify-1792160892086-2453834.log`, from `akrogon verify --attempt 9132643a-8d27-4f39-bb7f-45eee7569380`; read back with akrogon log. Full merge suite green; no advisory commands configured. No retry needed.

Completion-owner context gathered: agent-latitude/ISSUE.md and all six leaf briefs. No other leaf is stacked in this attempt.
