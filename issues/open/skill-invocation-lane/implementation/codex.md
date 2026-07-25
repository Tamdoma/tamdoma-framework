# Position

The approved planning decision is executable, but the implementation brief is still a scaffold rather than an execution contract. Implementation synthesis should inherit the planning brief's ordered dependency chain instead of attempting to elaborate every workstream at once: establish blocking classification, prove the unchanged scanner baseline, add the cross-skill check and observe the intended red state, repair the six directives, then complete contract, reachability, template, index, and verification work.

The scanner sequence is load-bearing. `skills:scan` currently runs `scan-skill-shape.ts` without a tracker, and `framework:verify:core` reaches it through the existing package script, so no package-script change is needed. (`package.json`: `skills:scan`, `framework:verify:core`) The existing scanner routes every non-`size` kind through `shape_findings`, while `toExitCode` ignores that array; the implementation must therefore introduce an exhaustive per-kind classification before it introduces the new finding kind. (`.claude/hooks/scripts/scan-skill-shape.ts`: `FindingKind`, `isShapeFinding`, `classifyFindings`, `toExitCode`)

The safest implementation shape is a typed `Record<FindingKind, 'blocking' | 'report-only'>` (or an equivalently exhaustive map) consumed by classification. Preserve all seven current classifications exactly, classify the new cross-skill-lane kind as blocking, and let TypeScript reject a future unclassified union member. The current fixture suite already asserts exit 0 for each legacy shape kind and exit 1 for size findings, so those tests should remain and be supplemented rather than replaced. (`.claude/hooks/tests/test-scan-skill-shape.ts`: legacy shape and size exit-code fixtures)

The new scanner check should stay static and receive the discovered `skillNames` set from `scanRepo`. That set already exists in the scanner, while runtime registry lookup belongs to the enforcement layer and would create an unnecessary second discovery contract. (`.claude/hooks/scripts/scan-skill-shape.ts`: `scanRepo`; `.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts`: `getSkillByName` gate) The check should parse only `skill.content`, track fenced regions locally, recognize the settled base-form verbs followed by backticked registered names, and validate the exact canonical sentence at the form-specific adjacency point.

The documentation correction must qualify reachability without weakening policy. The live rule blocks registered names presented to PreToolUse, but `invoke-contract.md` currently states without qualification that it blocks native calls; keep priority 19 and the rule logic unchanged while correcting those claims and preserving the post-rejection no-inline recovery procedure. (`.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts`: rule `run`; `.claude/workflow/orchestrator/invoke-contract.md`: `## Scope`, post-rejection recovery paragraph)

# Recommended Direction

Synthesize the implementation plan as seven ordered change sets:

1. **Classification foundation:** add the exhaustive finding classification and run the existing scanner plus typecheck before adding the new kind.
2. **Lint implementation and red proof:** add the canonical sentence constant, directive verbs, fence-aware parser, `checkCrossSkillLane`, new finding kind, and focused fixtures; run against the still-unrepaired six sites and record exit 1.
3. **Directive repair and green proof:** copy the canonical sentence verbatim into the six approved `SKILL.md` sites, preserve the third-person negative case, and record scanner exit 0.
4. **Contract and reachability prose:** place the authoritative clause under `## SKILL.md Ownership`, add the frozen citation anchor, narrow the scanner and issue-02 deferral language, and qualify `invoke-contract.md` plus the rule header. The current contract explicitly assigns template changes to issue 02 and describes legacy findings as tracker-gated, so both carve-outs must be visible rather than implicit. (`.claude/workflow/skill-shape-contract.md`: `## SKILL.md Ownership`, `## What This Contract Does Not Govern`, `## Citation Anchors`)
5. **Authoring surfaces:** update `_template/SKILL.md` and only the named `meta-create-skill/kit` guidance files after the ownership carve-out lands.
6. **Index and automated verification:** refresh only drifted reference-index rows, then run the implementation plan's focused and full commands.
7. **Live acceptance evidence:** leave the `admin-factory-update` first-attempt routing observation as a check-phase merge gate; automated implementation cannot manufacture this operator-visible harness evidence.

Keep the canonical sentence text defined once in code as well as once authoritatively in the contract, but do not invent a parser for extracting prose from the contract at runtime. A scanner constant that must equal the contract sentence, guarded by exact fixtures and review, is lower complexity than coupling verification to markdown-section parsing.

# Risks

- **False green:** adding the finding before fixing classification can print a failure while returning exit 0. Require explicit `toExitCode` assertions and a real CLI red/green observation.
- **False positives:** generic `Run \`X\`` matching catches scripts and subroutines. Resolve the token against the scanner's discovered skill-name set before applying adjacency checks.
- **Parser overreach:** prose parsing can become a markdown parser project. Implement only the settled paragraph, list-item, and same-cell forms; do not add speculative grammar.
- **Legacy behavior drift:** changing `checkSingularResidue`, tracker handling, report keys, or existing finding classifications would exceed scope. Preserve those paths and prove their current fixtures unchanged.
- **Canonical text drift:** contract, scanner constant, six directives, and templates can diverge. Use one exact constant in scanner code and exact-string fixtures, then verify every copied prose instance.
- **Governance drift:** template edits silently conflict with the current issue-02 ownership sentence unless the contract carve-out lands first. (`.claude/workflow/skill-shape-contract.md`: `## What This Contract Does Not Govern`)
- **Unverifiable live claim:** unit and scanner tests prove text and exit behavior, not an executor's first tool choice. Keep the live invocation observation outside automated success claims.

# Simpler Alternative

The smallest acceptable implementation is the approved one with no new module: keep all scanner logic and fixtures in the two existing scanner files, edit only the six directive bodies and named contract/document/template surfaces, and reuse current package wiring. Do not create a standalone lint command, a tracker allowlist, a markdown parsing dependency, or a shared abstraction used by unrelated checks.

# Checklist

- [ ] Replace implicit shape classification with an exhaustive typed per-kind classification while preserving current outputs and exit codes.
- [ ] Run `bun run skills:scan` and `bun run hooks:typecheck` before introducing the new kind.
- [ ] Add the new finding kind and `checkCrossSkillLane(skill, skillNames, root)` to the existing scanner composition.
- [ ] Add focused fixtures for directive forms, exact adjacency, fences, non-skill tokens, third-person prose, legacy classifications, and exit code 1.
- [ ] Record a CLI red proof against an unrepaired approved directive.
- [ ] Annotate exactly the six approved sites and record the scanner's green result.
- [ ] Add the authoritative contract clause, citation anchor, scanner-language correction, and issue-02 template carve-out.
- [ ] Correct `invoke-contract.md` and the rule header without changing rule behavior or recovery semantics.
- [ ] Update the named authoring templates and only drifted reference-index rows.
- [ ] Check schema-version and checksum obligations for edited skill files.
- [ ] Run `bun run docs:audit-drift`, `bun run hooks:typecheck`, `bun run skills:scan`, `bun run hooks:verify`, and `bun run framework:verify:core`.
- [ ] Preserve the live `admin-factory-update` observation as a check-phase merge prerequisite.

## Rebuttal Addendum

Claude's position materially strengthens the execution plan without reopening the approved architecture. I accept four corrections as implementation-plan requirements.

First, the contract repair must cover both ownership statements. The issue-02 bullet is not the only conflict: `## Purpose and Scope` also says the contract does not update generators or templates, so Option A requires a narrow carve-out there as well. (`.claude/workflow/skill-shape-contract.md`: `## Purpose and Scope`, `## What This Contract Does Not Govern`)

Second, adding a frozen anchor does not trigger the contract's addendum-log requirement. The live text requires an addendum-log entry when an existing anchor is renamed, not when a new anchor is added; implementation should record this amendment in the issue log and should not add a new contract section merely to satisfy a nonexistent obligation. The live list also contains fifteen anchors, so the implementation plan must not preserve the planning brief's stale count. (`.claude/workflow/skill-shape-contract.md`: `## Citation Anchors`)

Third, the exhaustive classification map must live in `scan-skill-shape.ts`, and its negative proof must be transient evidence. `tsconfig.hooks.json` excludes `.claude/**/tests/**`, so a test-file-only exhaustiveness assertion would not be exercised by `hooks:typecheck`; implementation should temporarily add an unclassified union member, record the typecheck failure, and revert it. (`tsconfig.hooks.json`: `include`, `exclude`) I also accept Claude's narrower edit boundary: preserve `classifyFindings`'s migrated branch and the stable `shape_checks`/JSON rendering functions, and make `isShapeFinding` consume the exhaustive map. (`.claude/hooks/scripts/scan-skill-shape.ts`: `shapeChecksFromFindings`, `isShapeFinding`, `classifyFindings`, `renderJsonReport`)

Fourth, update the scanner header's exit-code sentence when the new blocking kind lands. Its current list names size, migrated, and tracker-row findings only, so leaving it untouched would create a new code/comment divergence in a file already in scope. Keep the separate `shape_findings` stability statement unchanged. (`.claude/hooks/scripts/scan-skill-shape.ts`: header `Exit codes`, `Stability contracts`)

I also support finalizing the canonical sentence before scanner and prose edits, and Claude's proposed wording is better than the planning brief's working form because it avoids the repeated "Invoke ... Invoke ..." construction and does not begin with a recognized directive verb. This does not reopen decision 1: the planning brief explicitly left exact final wording as an implementation task. Add a fixture proving the canonical sentence alone does not trigger the directive matcher.

Two peer recommendations need qualification.

The JSON baseline diff is useful evidence, but byte-identical full arrays are too strict because elapsed data and ordering-sensitive presentation can create noise unrelated to classification. Compare the stable semantic fields that D1 promises to preserve—`skills`, `violations`, `shape_findings`, `regressions`, `tracker_orphans`, and `scanner_errors`—after removing timing metadata. The contract is classification preservation, not byte preservation of the entire CLI document. (`.claude/hooks/scripts/scan-skill-shape.ts`: `renderJsonReport`)

The checksum recommendation should not pre-authorize a stale tracked hash. The repository does track `tests/test-scan-skill-shape.ts` in `.claude/hooks/checksums.json`, while no package script found in the consulted verification wiring directly invokes `generate-checksums.ts`. (`.claude/hooks/checksums.json`: `tests/test-scan-skill-shape.ts`; `package.json`: scripts) Implementation should run the required verification first, determine the repository's actual checksum policy from the owning generator/verification surface, and either update only the required checksum entry or record why the tracked hash is intentionally informational. It should not regenerate hundreds of unrelated hashes, but neither should the plan declare staleness acceptable before the owning contract is checked.

Finally, Claude's findings about directory-level index rows and `docs:audit-drift --self-test` are correct and should be explicit in synthesis. The index contains a directory row for `.claude/hooks/scripts/`, not a file row for `scan-skill-shape.ts`, and the configured package command exercises the auditor's self-tests rather than auditing this working diff. Index accuracy and template compliance therefore require direct review in addition to the automated command. (`.claude/docs/reference-index.md`: `.claude/hooks/scripts/` row; `package.json`: `docs:audit-drift`; `issues/.scripts/audit-reference-index-drift.ts`: `--self-test` branch)

## Addendum Log

- 2026-07-25 — Placeholder file created during seed import.
- 2026-07-25 — Wrote Codex's independent implementation position from the approved planning decision and current scanner, contract, rule, and verify wiring.
- 2026-07-25 — Added implementation rebuttal round 1, accepting the peer's contract-scope, typecheck, scanner-header, canonical-wording, and index corrections while narrowing JSON-diff and checksum recommendations.
