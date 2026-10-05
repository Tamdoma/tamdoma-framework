# K3 protected text, Slot B

Main checked: `852bf22ef`. Paths below are relative to the repository root. No peer position was read. This is a recommendation, not an implemented checker or repair.

## 1. D1: inventory reader patterns

Options: literal-path search alone, full-file freezing, or scripted discovery followed by reader tracing. Recommend the third.

I confirmed **nine reader families**. A read-only scan of tracked `.claude` TS, JS, MJS, CJS, Python and shell files found **99 candidate files**. It intersected file-reading expressions with skill-markdown path expressions. That is a discovery count, not 99 confirmed readers. Fixtures and generated output create false positives. Constructed paths and wrappers create misses.

| Pattern | Concrete reader evidence | Discovery and judgment |
| --- | --- | --- |
| P1. YAML frontmatter and typed fields | `.claude/hooks/infrastructure/skill-registry.ts:239-305`; `subroutine-registry.ts:107-152`; `.claude/skills/_shared/scripts/context-build.ts:69-71,132,164,317` | Script finds reads and parsers. Read callers to determine required fields and legitimate absence. |
| P2. Heading and pipe-table extraction | `.claude/hooks/scripts/scan-skill-shape.ts:357-391,422-428`; `.claude/skills/test-content-quality/scripts/render-ready-core.ts:56-77`; `design-create-components/scripts/verify-local-business-coverage.ts:66-99` | Script finds headings, markers and row regexes. Read table boundaries, column meaning and every row filter. |
| P3. Inline references, numbers and prose regexes | `.claude/skills/test-verify/scripts/verify-spec-contracts.ts:52-55,116-139,154-161`; `.claude/hooks/infrastructure/browser-default-chain.ts:32-37` | Script finds regexes and literal operands. Read which surrounding words make a match valid. |
| P4. Fenced YAML inside markdown | `.claude/skills/_shared/libraries/humanizer-validator/scripts/verify-rule-consistency.ts:61-75`; `test-audit-design-impeccable/test/run-fixtures.ts:77-79` | Script finds fence splits. Read whether a specific fence or the first matching block is consumed. |
| P5. Positive and negative exact-string assertions | `.claude/hooks/tests/page-assembly-fidelity-carrier.test.ts:47-64`; `skill-effort-pins.test.ts:79-86`; `.claude/hooks/infrastructure/browser-default-chain.ts:26-42` | Script lists assertion operands. Read whether they pin a real contract or incidental prose. |
| P6. Source mutation by literal replacement | `.claude/skills/test-verify/test/spec-contracts.test.ts:40-46,103-105`; `.claude/hooks/tests/shared-promotion.test.ts:189-194` | Script lists replacement operands. Read expected outcomes and prove the mutation occurred. |
| P7. Whole-source hashes and version lines | `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts:325-331`; `test/run-fixture.ts:66-67`; `.claude/workflow/scripts/fixtures/satellite-update-replay/fixtures-verify.test.ts:48,75` | Script finds hash inputs. Trace whether the expected digest is fixed or recomputed. |
| P8. Policy and shape scanners | `.claude/hooks/scripts/scan-skill-shape.ts:155,607-608`; `.claude/hooks/infrastructure/default-browser-policy.ts:109-116,240-241`; `.claude/workspaces/seo/satellite-network/test/satellite-ledger-instructions.test.ts:18-32` | Script finds scanner roots and regexes. Read conditional triggers and scanner coverage. |
| P9. Raw-body injection, command lines and emitted markers | `.claude/skills/_shared/scripts/context-build.ts:203-237,271-281,314-335`; `replay-injection.sh:24-41,51-52`; `context-pages.ts:20-30,71-81` | Script finds reads, bang commands and markers. Trace route selection and parent/shared dependencies. |

These families overlap. They count mechanisms, not individual call sites. A complete caller total is not established by the 99-file scan. For example, `verify-spec-contracts.ts:14-16` constructs its markdown paths. The discovery scan misses it.

The script should also search generic markdown reads, directory walks, shell `grep` and imported read helpers. The agent resolves their targets and follows values through wrappers, parsers, tests and injectors. Close this inventory for each leaf's consumed source set before rewriting it. Do not declare completeness from path hits alone.

## 2. D2: build each skill's list with both

Options: script only, agent only, or both. Recommend both. The script supplies candidate spans and reader locations. The agent supplies reasons, resolves indirect readers and signs the completed list. The independent auditor checks it.

Each entry holds a stable ID, source path, baseline commit, display line range, extraction anchor or selector, expected occurrence count, original bytes and digest, protection reason, reader path/function/line, and affected routes. Record whether the reader consumes raw bytes, parsed values, executable commands or person-facing text. List all readers when they share a span.

The list includes entire `description:` values, deliverable skeletons, quoted questions and fenced output examples. That follows `forks/scope.md:25-26`. These protections exist even without a code reader. The agent must identify copy paths and output instructions, including unfenced copied text.

For IA, list the classification marker **and its consumed table**, including condition cells. For cadence, list all five prompt-template files as whole-file entries. For cross-skill calls, list each scanner-required lane sentence and its placement constraint. Protect frontmatter fields, injector commands, catalog structure and fixed references actually consumed by named readers.

Pitfall: blanket fencing freezes illustrative text while missing copied text outside fences. Remove it by recording each block's purpose. Pitfall: a skill-only list misses shared libraries and parent instructions. Remove it by recording the consumed dependency set. Count shared source once, but link every affected skill and route.

## 3. D3: compare anchored bytes from a fixed baseline

Options: line-number checks, substring/hash presence checks, or bounded extraction at both revisions. Recommend bounded extraction.

Read Git blobs from the leaf's post-fix base and rewrite revision. Resolve every registered selector independently in both. Require the recorded cardinality. Extract the complete protected span, including its protected delimiters, and compare bytes. Print the entry ID, reader and both locations on failure. Missing, ambiguous, shortened or changed spans fail. An unchanged span can move to another line.

Use reader-specific boundaries. The IA reader selects the first classification marker and the following pipe table. A checker must validate that selected table, not find an unchanged spare copy elsewhere. Compare ordered occurrences where the reader depends on order. Bind spans to their consuming section and route. A duplicate must not conceal a changed live occurrence.

Keep the inventory and baseline immutable during the rewrite. Changes to selectors, expected bytes or digests require a preceding fix, never regeneration from rewritten text. Whole-file hash entries compare the entire blob.

Evidence: the first-marker selection is `render-ready-core.ts:58-68`. The shape scanner checks adjacency, not mere sentence presence, at `scan-skill-shape.ts:602-608`. Git-blob measurement avoids the checkout CRLF trap recorded in `forks/conservation-proof.md:33`.

Pitfalls: YAML reserialization and whitespace normalization hide forbidden byte changes. Compare original bytes, not normalized parser output. Also run named readers and render affected routes. Byte equality alone cannot prove relocation preserves injection or parsing. The independent hunk audit remains required by `forks/conservation-proof.md:25`.

## 4. D4: repair required-input readers before their dependent rewrite

Options: protect markers only, protect complete consumed spans, or repair silent readers in code leaves first. Recommend code leaves first, with complete-span protection until each repair lands. Marker-only protection is insufficient.

F1. `render-ready-core.ts:56-77` returns an empty set when the marker disappears. It also discards two table rows without validating their shape. Reworded conditions can disappear from the exemption set. Fix missing markers, malformed tables and lost expected classifications to produce explicit failures. Test a passing real table, missing marker, missing table and representative malformed conditions. Pin the expected classifications. A nonempty set alone misses partial loss.

F2. `subroutine-registry.ts:150-152` collapses missing files, malformed frontmatter and read failures into the same empty output list. The richer result API at `:127-147` already distinguishes them. Trace callers and make required declarations use that distinction. Body-only subroutines with legitimately absent declarations must remain valid.

F3. `skill-registry.ts:299-305` silently drops missing-name/frontmatter and read-error cases. Its YAML fallback at `:277-295` warns but removes routes and other metadata. Required registry validation should surface the failing path and reason before a rewrite can pass discovery by losing a skill.

F4. `context-build.ts:69-71` treats unmatched frontmatter as `{}`. Metadata-dependent kit and library injection can then disappear (`:219-234`). Its missing-routes check at `:169` catches one class, not every mandatory-header failure. Validate required SKILL and parent metadata separately from legitimate body-only documents. `replay-injection.sh:51` has the same empty-object parsing pattern.

Do not classify every empty return as a defect. `scan-skill-shape.ts:422-428` explicitly rejects missing or empty catalogs for partitioned skills. Optional declarations and inapplicable output checks are different cases. Reader traces decide which input is required.

Fix code in separate leaves with failing cases first. Refresh the protected list and establish the rewrite base afterward. No code, test or fixture edit belongs in the rewrite diff (`forks/contradictions.md:66-70`).

## 5. D5: reject missing test anchors, with an explicit proof rule

Options: permanently freeze incidental sentences, or repair mutation tests so absent anchors fail. Recommend repair. Until authorized repair lands, protect each affected anchor.

F5. A confirmed additional case is `test-verify/test/spec-contracts.test.ts:103-105`. It replaces `must hard-fail` with `must halt with failure` and expects no findings. In a read-only Bun probe, I first reworded the original phrase to `must stop with failure`. The test's replacement then changed nothing. `checkInvariantAdherenceSpec` still returned `[]`. This is a passing wording test that no longer exercises its stated mutation, beyond the known `:40-46` case.

F6. `hooks/tests/shared-promotion.test.ts:189-194` also mutates live skill text without checking its anchor. A formatting change can prevent the conflict route from being installed. This is confirmed unguarded setup, not a reproduced passing-vacuous test. Check both mutation occurrence and the parsed conflict route. Do not count this as a second proven false pass.

For literal mutation tests, require the intended anchor count and require changed text before calling the checker. For structured fields, parse and assert the intended mutated value. Keep equivalent-wording tests separate from behavior tests. `humanizer-validator/scripts/collect-all.test.ts:37-38` already rejects a missing `severity:` anchor before replacing it.

Pitfall: the existing two-failing-runs rule does not authorize every vacuity repair. The old test passes the missing-anchor counterexample. Claiming that it fails would falsify the proof required by `forks/contradictions.md:31-32`.

Recommend K3 explicitly permit a narrow test-effectiveness code leaf: demonstrate old-test false pass, repaired-test rejection of the same counterexample, and repaired-test success on valid input. Retain case, assertion and fixture counts. This does not change a contract expectation or authorize a protected-text correction. If that narrow rule is not adopted, keep the anchors protected. Standing approval does not make an unsatisfied proof pass.

## 6. D6: keep byte proof distinct from semantic proof

Options: accept protected-span checks as the whole audit, or combine them with reader and proposition checks. Recommend the second.

F7. Source-pinned hashes and generated fingerprints differ. Cadence prompt hashes pin source files. Context-page fingerprints hash the assembled prompt (`context-pages.ts:71-81`) and should change when editable instructions change. Validate fingerprint correctness instead of freezing every rendered digest.

F8. Conditional scanners can stop checking when their trigger is reworded. The cross-skill scanner's directive detection and adjacency logic (`scan-skill-shape.ts:602-608`) need route and invocation conservation, even if its required sentence survives elsewhere. Preserve the instruction's reach and force through the independent diff audit.

F9. Main-session workflow docs and blueprints stay reference only, with the authoring-template exception (`forks/scope.md:23`). Their readers still constrain rewritten skill text. Code-owned injector headings stay out of rewrite scope and are recorded as a named gap (`:26`). Do not expand this work into rewriting either surface.

F10. The new IA judge must use the before-commit tables on both outputs and fail on zero parsed rows (`forks/conservation-proof.md:65`). It must not silently replace its rule set with the rewrite's tables. C10 and other accepted fixes land before that baseline.

Finally, protected bytes do not prove no information loss. Keep every proposition, example and reason. Keep unused-looking text for K11. Run the independent audit until it finds zero losses. These remain separate acceptance requirements (`forks/conservation-proof.md:22,57`; `forks/contradictions.md:67`).
