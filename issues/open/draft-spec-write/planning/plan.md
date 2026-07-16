# Planning Brief

Issue: `issues/open/draft-spec-write/`
Seed: `issues/open/draft-spec-write.md`

## User Intent Snapshot

- **Requested change**: Give every legitimate resident of `.spec/` — framework-required runtime artifacts and consumer-owned documents alike — a reachable, sanctioned write lane through the validated Write/Edit path, and make the `.spec/` BLOCK diagnostic steer blocked agents toward sanctioned destinations instead of toward shell bypasses.
- **Outcome sought**: No file under `.spec/` transitions from "writable via workaround" to "writable via nothing" as the Bash mutation classifier's coverage seams close; blocked agents see every accepted lane (including the freeform `user/` lane) and know what a legitimate-but-unrecognized file's sanctioned options are.
- **Why this matters now**: A real consumer edit to a pre-convention document at `.spec/<category>/<project>/<doc>.md` was hard-blocked and completed via a Bash stdin-script interpreter seam — the exact lane the framework is documented to close. The system currently survives on accidents: bypasses and classifier seams.
- **Constraints and exclusions**: Do not weaken protection against genuinely wrong paths (typos, wrong workspace, traversal). Consumer-repo cleanup of legacy documents is out of scope. The adjacent placeholder-scan friction is a separate validator concern, excluded.
- **Decision trigger**: Planning must settle the consumer write-lane mechanism (recognized lane, migration/adoption contract, or advisory tier), the diagnostic's enumeration shape, and the sequencing contract between lane coverage and classifier closure.

## Scope

- The `.spec/` path allowlist decision function (`decideSpecPath` in `.claude/hooks/validation/validate-spec-path.ts`): unmatched → hard block, and its BLOCK diagnostic message.
- The Bash `.spec/` mutation classifier (`.claude/hooks/validation/classify-spec-bash-mutation.ts`) and its documented closure of redirection/heredoc/`tee`/`cp`/`mv`/nested-interpreter lanes.
- The validation documentation (`.claude/docs/validation.md`, Write-Lane Enforcement section) describing both, plus adoption/migration guidance for consumer files predating current conventions.
- The write-lane reachability gap-class check (`.claude/hooks/validation/validate-write-lane-reachability.ts` and `.claude/hooks/tests/test-write-lane-reachability.ts`) as the extension point for a consumer-side mirror guarantee.

## Non-Goals

- No weakening of the allowlist's core protection against wrong paths, wrong workspaces, or traversal.
- No consumer-repo migration of this project's legacy documents into recognized locations (app-local cleanup stays with the consumer).
- No changes to the placeholder/content validators; the placeholder-scan friction is excluded evidence only.
- No commitment inherited from the seed to a specific lane mechanism; the seed lists direction options for planning to weigh.

## Deliverables

- A settled consumer write-lane decision (mechanism chosen in planning) with its validator changes.
- An updated BLOCK diagnostic that enumerates accepted lanes honestly, including the freeform `user/` lane, and states the sanctioned options for a legitimate-but-unrecognized file.
- Updated validation docs stating the consumer-state write-lane contract explicitly (what is guaranteed writable, what is blocked, what migrates).
- A sequencing contract ensuring classifier closure never precedes write-lane coverage for legitimate consumer state.
- A regression check covering the gap class (lane classes without allowlist coverage fail verification), not just named paths.

## Inputs Reviewed

- Seed report: `issues/open/draft-spec-write.md` (imported; recorded as `seed_path` in `state.yaml`).
- `.claude/docs/reference-index.md` — Hooks section rows for the three validator surfaces (partial read of the index; Skills section and unrelated rows skipped).
- `.claude/hooks/validation/validate-spec-path.ts` — full read.
- `.claude/hooks/validation/classify-spec-bash-mutation.ts` — full read.
- `.claude/hooks/validation/validate-write-lane-reachability.ts` — contract surface (types, violation codes, materialization).
- `.claude/docs/validation.md` — Write-Lane Enforcement section.

## Findings

- **The observed block is structural, not incidental.** Root-scoped patterns in `decideSpecPath` require `deliverables|logs|qa|context` as the bucket segment; `.spec/<category>/<project>/<doc>.md` matches nothing and falls through to the hard BLOCK (`validate-spec-path.ts`, `decideSpecPath` fallthrough).
- **The `user/` lane omission is confirmed.** The decision function accepts `^<prefix>user/.+$` ("user file", `validate-spec-path.ts:242`) for both root and workspace prefixes, but the BLOCK diagnostic's expected-pattern list enumerates only deliverables/logs/qa/context patterns plus orchestrator and learnings lines. The diagnostic also omits other accepted lanes: `config.md`, `schema.md`, `checksums.json`, `orchestrator/resume-state.md`, `orchestrator/.hook-state.json`, `orchestrator/handoffs/*.json`, `orchestrator/git-config.yaml`, `shared/infrastructure/partner.yaml`, gitkeeps, project manifests, and (in workspace mode it partially lists) browser-automation paths.
- **The stdin-script classifier seam is confirmed.** `containsNestedInterpreter` recognizes interpreters only via execution flags (`INTERPRETER_EXECUTION_FLAGS`: `-c`, `-e`, etc.); a script-file or stdin-fed interpreter invocation mentioning `.spec/` is not classified, so the documented closure (`validation.md` Write-Lane Enforcement) is ahead of actual coverage.
- **The gap-class precedent and extension point exist.** `validate-write-lane-reachability.ts` already refuses skill-declared outputs that materialize to non-permitted paths (`DECLARATION_UNMATERIALIZABLE`, `PATH_ALLOWLIST_REJECTED`), with a regression suite at `.claude/hooks/tests/test-write-lane-reachability.ts` covering resume/state allowlisting and Bash mutation parity. The consumer-side mirror check has a natural home here.
- **The historical resume-state instance is fixed one-path-at-a-time.** `orchestrator/resume-state.md` now has a dedicated pattern (`validate-spec-path.ts:222`), confirming the gap class was patched per-instance, not per-class.

## Recommended Direction

Carried from the seed; mechanism choice belongs to this planning phase:

1. Surface the sanctioned freeform lane (`user/`) in the BLOCK diagnostic, with explicit guidance for legitimate-but-unrecognized files.
2. Give consumer-owned state a write-lane story: recognized consumer-document lane, migration/adoption contract, or an advisory-not-blocking tier for files already existing on disk under `.spec/`.
3. Sequence the Bash-lane closure (including interpreter-seam coverage) behind that story.
4. Extend the write-lane reachability idea to the consumer side as a gap-class check.

## Decision Framing

- **Fork 1 — consumer write-lane mechanism**: recognized consumer lane (declarable allowlist or per-category freeform bucket) vs migration/adoption contract into existing lanes (notably `user/`) vs advisory tier for pre-existing files. Consultants weigh all mechanisms on evidence; no operator preference is locked.
- **Fork 2 — guarantee breadth**: does the sanctioned-lane guarantee cover only files already existing on disk under `.spec/` (pre-convention residents) or any unmatched path a consumer wants to create? Operator-locked: the guarantee targets pre-convention residents — files that already exist on disk under `.spec/`. New file creation at arbitrary unmatched paths stays blocked and is steered to recognized lanes or `user/`.
- **Fork 3 — diagnostic shape**: enumerate every accepted lane vs a curated core plus the `user/` lane plus a docs pointer; hardcoded list vs derived from the pattern table (anti-drift). Operator-locked: the diagnostic derives from the pattern definitions so it cannot drift, and shows the relevant lanes for the blocked path's shape plus the `user/` lane, rather than a hardcoded curated list. Planning settles the derivation mechanics (e.g. sourcing from `SpecPatternDef` descriptions/patterns) and the relevance filter.
- **Fork 4 — classifier seam scope**: is closing the stdin-script interpreter seam part of this issue (sequenced last) or a separate issue with this issue only documenting the sequencing contract? Operator-locked: in scope, sequenced last — the seam closes in this issue only after the lane and diagnostic work has landed, honoring the seed's ordering constraint.

## Detailed Checklist

### Workstream A — Diagnostic honesty

- [ ] Enumerate, from `buildValidSpecPatterns`, every lane the decision function accepts in root mode and in workspace mode.
- [ ] Rework the BLOCK diagnostic so its lane list is derived from the pattern definitions (single source of truth) instead of a separately hardcoded list that already drifted; planning settles the derivation and relevance-filter mechanics (Fork 3, operator-locked direction).
- [ ] Include the `user/` freeform lane and explicit guidance for a legitimate-but-unrecognized file (recognized pattern, `user/` lane, or documented migration).
- [ ] Verify the diagnostic renders correctly in both root and workspace modes.

### Workstream B — Consumer write-lane story (mechanism per Fork 1)

- [ ] Settle Fork 1 with both consultants' positions and rebuttals; honor the Fork 2 lock (pre-convention residents only — existing files on disk).
- [ ] Implement the chosen mechanism in `validate-spec-path.ts` (and adapter surfaces if the mechanism needs Bash-side awareness).
- [ ] Preserve all current protections: traversal block, unknown-agent block, typo suggestions.
- [ ] Document the consumer-state write-lane contract in `.claude/docs/validation.md`.

### Workstream C — Sequencing and classifier

- [ ] Record the sequencing contract: classifier coverage growth (interpreter seams included) must not precede consumer write-lane coverage.
- [ ] Close the stdin-script interpreter seam in `classify-spec-bash-mutation.ts` as the final step of this issue, after Workstreams A and B have landed (Fork 4, operator-locked direction); reconcile `validation.md`'s overclaim either by the code catching up or the doc stating actual coverage until it does.

### Workstream D — Gap-class regression

- [ ] Extend the write-lane reachability check (or its test suite) with the consumer-side mirror: every protected-and-preserved `.spec/` resident class has a reachable sanctioned lane.
- [ ] Add regression coverage such that introducing a framework-required runtime artifact or documented consumer lane without allowlist coverage fails verification.
- [ ] Run `bun run hooks:verify` and the write-lane reachability suite green.

## Acceptance Criteria

- [ ] A consumer-owned document under `.spec/` that matches no structured pattern has at least one documented, sanctioned, validator-accepted update path (lane, migration, or advisory tier).
- [ ] The `.spec/` BLOCK diagnostic's lane list is derived from the pattern definitions the decision function actually uses (no separately maintained hardcoded list), always includes the freeform `user/` lane, and shows the lanes relevant to the blocked path's shape.
- [ ] The Bash mutation classifier's closure is sequenced so that no legitimate `.spec/` resident class loses its last working write path before a sanctioned path exists; the stdin-script interpreter seam is closed in this issue as its final step.
- [ ] Validation docs state the consumer-state write-lane contract explicitly (what is guaranteed writable, what is blocked, what migrates), scoped to pre-convention residents per Fork 2.
- [ ] A regression check covers the gap class, not just named paths — adding a framework-required runtime artifact or documented consumer lane without allowlist coverage fails verification.

## Done Means

Every legitimate `.spec/` resident class has a sanctioned Write/Edit lane, the BLOCK diagnostic tells the truth about all of them, the classifier's closure cannot outrun lane coverage, and a gap-class regression check keeps it that way.

## Grounding Anchors

- `.claude/docs/reference-index.md` — lookup map; Hooks rows for the three validator surfaces (partial read: Skills and unrelated sections skipped).
- `.claude/hooks/validation/validate-spec-path.ts` — live allowlist decision function, pattern table, and BLOCK diagnostic; behavior truth for Findings 1, 2, 5.
- `.claude/hooks/validation/classify-spec-bash-mutation.ts` — live Bash mutation classifier; behavior truth for Finding 3.
- `.claude/hooks/validation/validate-write-lane-reachability.ts` — existing gap-class reachability check; extension point for Workstream D.
- `.claude/docs/validation.md` — Write-Lane Enforcement section; vocabulary and documented-contract truth.
- `issues/.scripts/lifecycle.ts` — `createIssueState` used for issue-state creation.

## Doc/Code Tensions

1. **Confirmed**: `validation.md` (Write-Lane Enforcement) states nested interpreters that mention `.spec/` block as `spec-bash-write-unresolved`; live `containsNestedInterpreter` recognizes only execution-flag shapes (`-c`/`-e` style), so stdin-script/script-file interpreter invocations pass — the documented closure is ahead of actual coverage.
2. **Confirmed**: `decideSpecPath` accepts the `user/.+` lane, but the BLOCK diagnostic's expected-pattern list omits it (and several other accepted lanes: config, schema, checksums, resume-state, hook-state, handoffs, git-config, partner.yaml, gitkeeps, manifests).
3. **Confirmed historical**: `orchestrator/resume-state.md` now has a dedicated pattern (`validate-spec-path.ts:222`) — the seed's claim that the park-workflow gap was fixed upstream one-path-at-a-time holds.
4. **Observed during Claude's planning pass**: `validation-profile.ts` declares a `spec-path` severity in all three profiles (implying profile-tunable), but `index.ts:80` hard-gates `validateSpecPath` without consulting `shouldBlock('spec-path')` — behavior coincides today (all profiles say BLOCK), yet the wiring means the profile declaration for this validator is dead configuration. Relevant to any advisory-tier proposal.

## Addendum Log

- 2026-07-16: Imported from portable seed `issues/open/draft-spec-write.md`; all three seed-asserted doc/code tensions re-confirmed against live validator sources.
- 2026-07-16: Planning grill round 1 — operator locked Fork 2 (existing-residents-only guarantee), Fork 3 (derived, relevance-filtered diagnostic), Fork 4 (seam closure in scope, sequenced last); Fork 1 left to consultant weighing.
