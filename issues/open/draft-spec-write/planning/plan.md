# Planning Brief

Issue: `issues/open/draft-spec-write/`
Seed: `issues/open/draft-spec-write.md`

## User Intent Snapshot

- **Requested change**: Give every legitimate resident of `.spec/` — framework-required runtime artifacts and consumer-owned documents alike — a reachable, sanctioned write lane through the validated Write/Edit path, and make the `.spec/` BLOCK diagnostic steer blocked agents toward sanctioned destinations instead of toward shell bypasses.
- **Outcome sought**: No file under `.spec/` transitions from "writable via workaround" to "writable via nothing" as the Bash mutation classifier's coverage seams close; blocked agents see every accepted lane (including the freeform `user/` lane) and know what a legitimate-but-unrecognized file's sanctioned options are.
- **Why this matters now**: A real consumer edit to a pre-convention document at `.spec/<category>/<project>/<doc>.md` was hard-blocked and completed via a Bash stdin-script interpreter seam — the exact lane the framework is documented to close. The system currently survives on accidents: bypasses and classifier seams.
- **Constraints and exclusions**: Do not weaken protection against genuinely wrong paths (typos, wrong workspace, traversal). Consumer-repo cleanup of legacy documents is out of scope. The adjacent placeholder-scan friction is a separate validator concern, excluded.
- **Decision trigger**: Planning settled the consumer write-lane mechanism (Fork 1, resolved by synthesis below), the diagnostic's enumeration shape (Fork 3, operator-locked, mechanics settled), and the sequencing contract between lane coverage and classifier closure (Fork 4, operator-locked, mechanics settled).

## Scope

- The `.spec/` path allowlist decision function (`decideSpecPath` in `.claude/hooks/validation/validate-spec-path.ts`): unmatched → hard block, its pattern table (`SpecPatternDef`, `buildValidSpecPatterns`), and its BLOCK diagnostic message.
- The Bash `.spec/` mutation classifier (`.claude/hooks/validation/classify-spec-bash-mutation.ts`) and its documented closure of redirection/heredoc/`tee`/`cp`/`mv`/nested-interpreter lanes.
- The `.spec/config.md` frontmatter surface as the declaration carrier, with `.claude/schemas/config.schema.yaml` and `.claude/hooks/validation/validate-yaml-frontmatter.ts` as its (optional-hardening) schema machinery and `.claude/hooks/infrastructure/frontmatter-utils.ts` as the typed parse boundary.
- The validation documentation (`.claude/docs/validation.md`, Write-Lane Enforcement section) and the affected Hooks rows in `.claude/docs/reference-index.md`.
- The write-lane reachability gap-class check (`.claude/hooks/validation/validate-write-lane-reachability.ts` and `.claude/hooks/tests/test-write-lane-reachability.ts`) as the extension point for the consumer-side mirror guarantee.

## Non-Goals

- No weakening of the allowlist's core protection against wrong paths, wrong workspaces, or traversal.
- No consumer-repo migration of this project's legacy documents into recognized locations (app-local cleanup stays with the consumer).
- No changes to the placeholder/content validators; the placeholder-scan friction is excluded evidence only.
- No glob or pattern syntax in write-lane declarations — exact file paths only; no new consumer policy language.
- No expansion of the Bash classifier into a general inventory of file-creation commands (`touch`, `New-Item`, `install -D`, …); that is a separate breadth decision and is not smuggled into this issue.
- No advisory warn-and-allow tier: `spec-path` stays a hard-blocking safety validator in every profile.

## Deliverables

- The settled consumer write-lane mechanism: **exact-file declarations plus existing-regular-file residency** (Decision, Fork 1) implemented inside `decideSpecPath`, inheriting Bash parity through the classifier's `decideTarget`.
- A BLOCK diagnostic derived from mandatory metadata on the live pattern definitions (single source of truth; the separately maintained `expectedPatterns` arrays deleted), relevance-filtered by the blocked path's shape, always including the `user/` lane and the three sanctioned options for a legitimate-but-unrecognized file.
- Updated `validation.md` stating the three-tier consumer-state write-lane contract (structured lanes, declared existing residents, `user/`), the classifier's honest coverage boundary, and the threat-model limit of declaration-plus-existence.
- A sequencing contract ensuring classifier closure never precedes write-lane coverage; the stdin/script interpreter seam closed as this issue's final step.
- Gap-class regression in the existing reachability suite: catalog invariants plus declaration-lane probes through injected evaluators.

## Inputs Reviewed

- Seed report: `issues/open/draft-spec-write.md` (imported; recorded as `seed_path` in `state.yaml`).
- `planning/claude.md` — independent position, rebuttal round 1, rebuttal round 2.
- `planning/codex.md` — independent position, rebuttal round 1, rebuttal round 2.
- `.claude/docs/reference-index.md` — Hooks section rows for the validator surfaces (partial read of the index; Skills section and unrelated rows skipped).
- `.claude/hooks/validation/validate-spec-path.ts` — full read (re-read during synthesis).
- `.claude/hooks/validation/classify-spec-bash-mutation.ts` — full read (key symbols re-confirmed during synthesis).
- `.claude/hooks/validation/validate-write-lane-reachability.ts` — contract surface (types, violation codes, materialization).
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` — `SCHEMA_MAP`, `validateFrontmatter` unknown-key and array handling.
- `.claude/hooks/infrastructure/frontmatter-utils.ts` — shared typed frontmatter parse boundary.
- `.claude/schemas/config.schema.yaml` — current `config.md` field contract (no `spec_write_lanes`).
- `.claude/docs/validation.md` — Write-Lane Enforcement section.

## Findings

- **The observed block is structural, not incidental.** Root-scoped patterns in `decideSpecPath` require `deliverables|logs|qa|context` as the bucket segment; `.spec/<category>/<project>/<doc>.md` matches nothing and falls through to the hard BLOCK (`validate-spec-path.ts`, `decideSpecPath` fallthrough).
- **The `user/` lane omission is confirmed.** The decision function accepts `^<prefix>user/.+$` ("user file") for both root and workspace prefixes, but the BLOCK diagnostic's `expectedPatterns` arrays enumerate only deliverables/logs/qa/context patterns plus orchestrator and learnings lines, omitting `user/`, `config.md`, `schema.md`, `checksums.json`, resume-state, hook-state, handoffs, git-config, partner.yaml, gitkeeps, and manifests (`validate-spec-path.ts`, fallthrough diagnostic).
- **The stdin-script classifier seam is confirmed.** `containsNestedInterpreter` recognizes interpreters only via execution flags (`INTERPRETER_EXECUTION_FLAGS`: `-c`, `-e`, etc.); a script-file or stdin-fed interpreter invocation mentioning `.spec/` is not classified, so the documented closure (`validation.md` Write-Lane Enforcement) is ahead of actual coverage.
- **File creation is unclassified in the Bash gate.** `MUTATION_COMMANDS` is `tee`/`cp`/`mv` and `hasRecognizedMutation` otherwise requires an output-redirection token, so `touch .spec/<category>/<project>/<doc>.md` classifies ALLOW — bare existence on disk is a manufacturable fact, decisive against existence-only authorization (`classify-spec-bash-mutation.ts`).
- **A closed category vocabulary does exist in the validator.** `PREFIX_TO_CATEGORY` maps the nine skill prefixes to category directory names, and `loadKnownAgents` (agent-oriented name notwithstanding) derives and memoizes those category values plus `orchestrator`/`learnings`/`user` from `orchestrator.md` (`validate-spec-path.ts:12`, `loadKnownAgents`). It does not, however, cover pre-convention historical categories, which is exactly the class this issue exists for.
- **The declaration carrier and its parse boundary already exist.** `.spec/config.md` is an accepted lane ("config file" pattern), the schema validator ignores unknown frontmatter keys (it checks `required_fields` and iterates only declared `schema.fields`), and `frontmatter-utils.ts` provides the shared typed `extractFrontmatter`/`parseYamlObject` boundary. `config.schema.yaml` has no `spec_write_lanes` field and the validator's array descent handles only object arrays via `item_fields` — so a schema extension is hardening, not a precondition (`validate-yaml-frontmatter.ts`, `frontmatter-utils.ts`, `config.schema.yaml`).
- **The gap-class precedent and extension point exist.** `validate-write-lane-reachability.ts` already refuses skill-declared outputs that materialize to non-permitted paths (`DECLARATION_UNMATERIALIZABLE`, `PATH_ALLOWLIST_REJECTED`), uses typed `WriteLaneEvaluator` injection for determinism, and its suite at `.claude/hooks/tests/test-write-lane-reachability.ts` runs under `hooks:selftest`/`hooks:verify`/`framework:verify`.
- **The historical resume-state instance was fixed one-path-at-a-time.** `orchestrator/resume-state.md` now has a dedicated pattern (`validate-spec-path.ts`), confirming the gap class was patched per-instance, not per-class.

## Judge Synthesis

Both consultants agreed from their independent positions on the structural skeleton: `decideSpecPath` is the single Write/Edit-and-Bash parity chokepoint and the mechanism must live inside it; the BLOCK diagnostic must derive from the live pattern definitions with the separately maintained arrays deleted; the advisory tier is rejected (it contradicts the `spec-path` safety classification present in every profile and the hard gate that bypasses `shouldBlock` entirely); migration-into-`user/` is fallback guidance, not the mechanism; the interpreter seam closes last; and the regression lives in the existing reachability suite.

The real fork was Fork 1's authorization source. Claude proposed a consumer-declarable allowlist in `.spec/config.md` frontmatter; Codex proposed a bounded existing-resident compatibility predicate (existence + legacy category/project shape + known category + active workspace). The rebuttal rounds resolved it on evidence:

- **Claude's decisive challenge held**: existence is manufacturable. The classifier does not classify creation commands, so `touch` produces the residency predicate's authorization fact silently, with no audit artifact. Codex verified the probe and conceded the point.
- **Codex's decisive challenges held**: a social-only declaration lock lets a declared-but-missing path become a creation lane, so authorization must also require an existing regular file; glob declarations are an unneeded policy language and are withdrawn entirely; and the loader must parse through one typed boundary (`frontmatter-utils.ts`), not another regex scan.
- **One Claude claim was corrected**: the category vocabulary does exist (`PREFIX_TO_CATEGORY`); the surviving narrower objection is that pre-convention categories can fall outside it, making exclusion-by-vocabulary miss the motivating file class — Codex accepts exclusion as the safe default there, which is precisely why declarations that name files directly fit this issue better.
- **One Codex claim was corrected and folded in**: `decideSpecPath` is already filesystem-backed via `getKnownAgents`'s lazy `orchestrator.md` read, so residency is not the first disk dependency; the synthesized mechanism still confines its filesystem check to declared paths only, the operationally narrower shape.
- **Both round-2 positions converged on the identical mechanism**: exact declaration plus existing-regular-file residency. Codex explicitly promoted it over its own residency predicate; Claude had reached the same shape as its round-1 hybrid.

The synthesis adopts that convergent mechanism. Judged across the lenses: it preserves every current protection (traversal, unknown-agent, typo suggestions, workspace ownership) untouched (QA/Systems); it produces a durable, reviewable authorization artifact where the residency predicate authorizes on a silently manufacturable fact (Security — with the honest limit that both facts remain agent-reachable; this is steering with an audit trail, not containment); it composes four existing primitives — the config lane, the shared frontmatter parser, the memoized-loader pattern, the reachability evaluator injection — and invents no new artifact, parser, or vocabulary (DRY/host-codebase fit); it needs no category list and therefore cannot mis-scope the pre-convention files the issue exists for (Intent); and its cost over the residency predicate is a one-time, one-file declaration edit per legacy document (Scale — acceptable for the bounded existing-residents guarantee the operator locked).

Codex's bounded residency predicate is recorded as the runner-up: coherent and lower-friction, but it authorizes on a spoofable fact, needs a category boundary that mis-fits pre-convention files, and both consultants ultimately ranked it second.

## Decision

- **Fork 1 — consumer write-lane mechanism (resolved: exact declaration plus existence).**
  - New frontmatter key `spec_write_lanes` in `.spec/config.md`: a list of exact, repo-relative, `.spec/`-prefixed file paths. No globs, no directories.
  - Loader in `validate-spec-path.ts`: lazy, memoized, with a `reload` affordance mirroring `getKnownAgents`/`reloadKnownAgents`; parses via `extractFrontmatter`/`parseYamlObject` from `frontmatter-utils.ts`; validates each element at the boundary (string, normalized, `.spec/`-prefixed, no traversal segment, no glob token, repository containment). A malformed or out-of-bounds declaration is a reported load error surfaced in the BLOCK message — never silently honored, never silently dropped.
  - Evaluation inside `decideSpecPath`, after the pattern loop and before the fallthrough BLOCK: authorize only when the normalized path exactly equals a declaration **and** the target is an existing regular file under the repository `.spec/` root **and** workspace ownership holds (a declared path under a non-active workspace stays blocked). Return a distinct allowed reason (e.g. `Valid declared consumer document path (update-only)`) so tests and diagnostics can distinguish it from structured lanes.
  - Missing declared targets, directory targets, traversal, other-workspace paths, and all undeclared unmatched paths remain on the hard-block fallthrough. The filesystem check runs only for declared paths, never as a general per-target stat.
  - Bash parity is inherited: the classifier's `decideTarget` already delegates to `decideSpecPath`; verify with fixtures, change no classifier authorization logic for this lane.
  - Hardening (same issue, not a precondition): add `spec_write_lanes` to `config.schema.yaml` with scalar string-array validation support in `validate-yaml-frontmatter.ts`.
  - Docs state the threat-model limit plainly: both the declaration and the file are agent-reachable facts; this lane is a steering contract with a durable, reviewable audit trail (a config diff), not adversarial containment.
- **Fork 2 — guarantee breadth (operator-locked, honored mechanically)**: existing residents only. The existence requirement enforces the lock in code; declarations alone create nothing, and creation at unmatched paths stays blocked and steered to structured lanes or `user/`.
- **Fork 3 — diagnostic shape (operator-locked; mechanics settled)**: extend `SpecPatternDef` with mandatory metadata — `displayPattern` (operator-readable template), `scope` (root/workspace/both), `family` (structured deliverable, log, QA, context, runtime, browser automation, freeform user), and an `alwaysSuggest` marker reserved for the `user/` lane. Render the BLOCK lane list from the same `buildValidSpecPatterns` result used for enforcement; delete the hardcoded `expectedPatterns` arrays. Relevance filter uses normalized path shape (never regex-string introspection): prefer same-scope lanes, prefer same-family lanes when the first meaningful segment identifies one, stay additive, always include the applicable `user/` lane, and append the guidance sentence: an existing declared legacy document may be updated in place; a new unmatched path must use a structured lane or `user/`. Preserve the existing typo, agent, workspace-prefix, and workspace-layout suggestions.
- **Fork 4 — classifier seam scope (operator-locked; mechanics settled)**: in scope, sequenced last. Close the executable stdin/script interpreter forms in `classify-spec-bash-mutation.ts`: a known interpreter invoked with a `-` operand, no script operand while fed by heredoc or pipe, or a script-file operand, in a segment mentioning `.spec/`, blocks as `spec-bash-write-unresolved`. Fixtures split heredoc cases between payload-reconstruction (already covered — `heredocContent` feeds an already-recognized redirection/`tee` target) and stdin-execution (the seam), and preserve the deliberately allowed quoted/non-executed interpreter mentions with explicit negative fixtures. Payload content the command text never reveals is out of reach by design; `validation.md` states that boundary honestly.
- **Ordering (hard dependency, not a suggestion)**: Workstream A (catalog metadata + derived diagnostic) → Workstream B (declaration lane) → docs contract → Workstream D (regression) → Workstream C (seam closure) → full verification.

## Detailed Checklist

### Workstream A — Lane catalog and derived diagnostic

- [ ] Extend `SpecPatternDef` in `validate-spec-path.ts` with mandatory `displayPattern`, `scope`, and `family` metadata plus the `alwaysSuggest` marker; add metadata to every existing root, workspace, runtime, browser-automation, and `user/` definition.
- [ ] Render the BLOCK diagnostic from the `buildValidSpecPatterns` result; delete the hardcoded `expectedPatterns` arrays.
- [ ] Implement the additive relevance filter on normalized path shape (scope match, family match, fixed corrective destinations, always `user/`).
- [ ] Include the legitimate-but-unrecognized guidance sentence (recognized pattern, declared lane, `user/`).
- [ ] Preserve typo/agent/workspace-prefix/workspace-layout suggestions unchanged.
- [ ] Verify diagnostic output for root legacy, active-workspace legacy, wrong-workspace, structured-typo, and arbitrary-new-path cases in both root and workspace modes.

### Workstream B — Declared consumer write lane (Fork 1 decision)

- [ ] Add the `spec_write_lanes` loader: lazy, memoized, reloadable; parse via `extractFrontmatter`/`parseYamlObject` (`frontmatter-utils.ts`); boundary-validate every element (string, normalized, `.spec/`-prefixed, no traversal, no glob token, exact file path).
- [ ] Report malformed/out-of-bounds declarations as load errors surfaced in the BLOCK message; never honor or silently drop them.
- [ ] Evaluate declared lanes inside `decideSpecPath` after the pattern loop: exact declaration match AND existing regular file under the repository `.spec/` root AND active-workspace ownership; distinct allowed reason for the lane.
- [ ] Keep missing targets, directories, traversal, other-workspace paths, and undeclared paths on the hard-block fallthrough; confine the filesystem check to declared paths.
- [ ] Verify Bash parity with fixtures: a declared existing file accepted via Write/Edit gets the same answer through `classifySpecBashMutation`'s literal-destination path with zero classifier changes.
- [ ] Preserve all current protections: traversal block, unknown-agent block, typo suggestions, workspace ownership.
- [ ] Hardening: add `spec_write_lanes` to `config.schema.yaml`; extend `validate-yaml-frontmatter.ts` array handling to validate scalar string lists.

### Workstream C — Docs contract and sequencing

- [ ] Rewrite `validation.md` Write-Lane Enforcement around the three tiers: structured lanes (create + update), declared existing residents (update-only), `user/` (freeform creation/migration).
- [ ] State the declaration lifecycle (how a consumer declares, what malformed declarations do) and the threat-model limit (steering with audit trail, not containment).
- [ ] Record the sequencing contract: classifier coverage growth must not precede consumer write-lane coverage.
- [ ] Reconcile the nested-interpreter overclaim: final state has code and prose aligned; if they cannot land atomically, the doc states actual coverage until the code catches up.
- [ ] Update the affected Hooks rows in `reference-index.md` (validator no longer purely lexical; classifier covers executable interpreter forms; reachability owns catalog invariants) and fix the stale "Pure" descriptor; spot-check rows against final live symbols.

### Workstream D — Gap-class regression

- [ ] Extend `validate-write-lane-reachability.ts` with lane-catalog invariants: every lane definition carries display/scope/family metadata and at least one materializable allow probe accepted by its owning matcher; every documented consumer lane is present in the catalog; `user/` appears in generated root and workspace diagnostics.
- [ ] Add declaration-lane probes through injected evaluators (`WriteLaneEvaluator` pattern) with deterministic fixtures: declared+existing (allow), declared+missing (block), undeclared+existing (block), declared under other workspace (block), declared directory (block), malformed declaration (reported error).
- [ ] Assert derivation completeness: every entry `buildValidSpecPatterns` returns renders into the BLOCK diagnostic (the `user/` omission class can never recur).
- [ ] Keep the existing live registry scan for declared skill outputs and direct logs green; add all fixtures to `test-write-lane-reachability.ts`, no parallel suite.

### Workstream E — Interpreter seam closure (last)

- [ ] Add stdin-fed, heredoc-fed, piped, and script-file interpreter mutation fixtures that currently expose the seam (expected: today ALLOW).
- [ ] Extend `containsNestedInterpreter` to the executable forms; blocked segments mentioning `.spec/` return `spec-bash-write-unresolved` with a message steering to Write/Edit.
- [ ] Preserve quoted/non-executed interpreter mentions and payload-reconstruction heredocs with explicit negative fixtures; preserve schema-bound copy/move and unresolved-destination blocks.
- [ ] Land only after Workstreams A, B, and D are green.

### Verification

- [ ] `bun .claude/hooks/tests/test-write-lane-reachability.ts` green.
- [ ] `bun run hooks:verify` green.
- [ ] `bun run framework:verify` green.
- [ ] Confirm the original incident path (`.spec/<category>/<project>/<doc>.md`, declared, existing) round-trips through Edit.
- [ ] Confirm no new arbitrary unmatched path, wrong-workspace path, traversal path, unknown category, missing declared target, or directory target becomes writable.
- [ ] Confirm no legitimate existing `.spec/` resident class loses its last write path when the interpreter seam closes.

## Acceptance Criteria

- [ ] A consumer-owned document under `.spec/` that matches no structured pattern has a documented, sanctioned, validator-accepted update path: an exact `spec_write_lanes` declaration plus the file existing on disk; the incident path class round-trips through Write/Edit.
- [ ] Declarations alone create nothing; existence alone authorizes nothing. Missing declared targets, directories, glob syntax, traversal, other-workspace paths, and malformed declarations all block, with malformed declarations reported.
- [ ] The `.spec/` BLOCK diagnostic's lane list is derived from the pattern definitions the decision function actually uses (no separately maintained hardcoded list), always includes the freeform `user/` lane, and shows the lanes relevant to the blocked path's shape plus the sanctioned options for a legitimate-but-unrecognized file.
- [ ] The Bash mutation classifier's closure is sequenced so that no legitimate `.spec/` resident class loses its last working write path before a sanctioned path exists; the stdin/script interpreter seam is closed in this issue as its final step, with positive and negative fixtures.
- [ ] Validation docs state the three-tier consumer-state write-lane contract, the declaration lifecycle, the classifier's honest coverage boundary, and the threat-model limit.
- [ ] A regression check covers the gap class, not just named paths — a lane definition without diagnostic representation, a documented lane without an accepted probe, or a declaration behavior change fails verification.

## Done Means

Every legitimate `.spec/` resident class has a sanctioned Write/Edit lane — structured, declared-and-existing, or `user/` — the BLOCK diagnostic tells the truth about all of them from a single source of definitions, the classifier's closure cannot outrun lane coverage, and a gap-class regression check keeps all of it that way.

## Grounding Anchors

- `.claude/docs/reference-index.md` — lookup map; Hooks rows for the validator surfaces (partial read: Skills and unrelated sections skipped).
- `.claude/hooks/validation/validate-spec-path.ts` — live allowlist decision function, `PREFIX_TO_CATEGORY`, pattern table, memoized agent loader, and BLOCK diagnostic; behavior truth for the Findings and the Fork 1/3 decisions.
- `.claude/hooks/validation/classify-spec-bash-mutation.ts` — live Bash mutation classifier; behavior truth for the seam, the `touch` hole, and parity via `decideTarget`.
- `.claude/hooks/validation/validate-write-lane-reachability.ts` — existing gap-class reachability check and `WriteLaneEvaluator` injection; extension point for Workstream D.
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` — schema validator's unknown-key tolerance and `item_fields`-only array descent; grounds the schema-as-hardening call.
- `.claude/hooks/infrastructure/frontmatter-utils.ts` — shared typed frontmatter parse boundary for the declaration loader.
- `.claude/schemas/config.schema.yaml` — current `config.md` contract; grounded absence of `spec_write_lanes`.
- `.claude/docs/validation.md` — Write-Lane Enforcement section; vocabulary and documented-contract truth.
- `issues/.scripts/lifecycle.ts` — lifecycle phase derivation and transitions.

## Doc/Code Tensions

1. **Confirmed**: `validation.md` (Write-Lane Enforcement) states nested interpreters that mention `.spec/` block as `spec-bash-write-unresolved`; live `containsNestedInterpreter` recognizes only execution-flag shapes (`-c`/`-e` style), so stdin-script/script-file interpreter invocations pass — the documented closure is ahead of actual coverage.
2. **Confirmed**: `decideSpecPath` accepts the `user/.+` lane, but the BLOCK diagnostic's expected-pattern list omits it (and several other accepted lanes: config, schema, checksums, resume-state, hook-state, handoffs, git-config, partner.yaml, gitkeeps, manifests).
3. **Confirmed historical**: `orchestrator/resume-state.md` now has a dedicated pattern (`validate-spec-path.ts`) — the seed's claim that the park-workflow gap was fixed upstream one-path-at-a-time holds.
4. **Observed during Claude's planning pass**: `validation-profile.ts` declares a `spec-path` severity in all three profiles (implying profile-tunable), but `index.ts:80` hard-gates `validateSpecPath` without consulting `shouldBlock('spec-path')` — behavior coincides today (all profiles say BLOCK), yet the wiring means the profile declaration for this validator is dead configuration. Grounds the advisory-tier rejection.
5. **Observed during Codex's planning rebuttal round 2, re-confirmed during synthesis**: the reference index describes `validate-spec-path.ts` as a pure allowlist, but live `decideSpecPath` calls `getKnownAgents`, whose lazy loader reads and memoizes `orchestrator.md`; the path decision is filesystem-backed on structured category matches. The declaration lane adds a second bounded read; Workstream C updates the index row.

## Addendum Log

- 2026-07-16: Imported from portable seed `issues/open/draft-spec-write.md`; all three seed-asserted doc/code tensions re-confirmed against live validator sources.
- 2026-07-16: Planning grill round 1 — operator locked Fork 2 (existing-residents-only guarantee), Fork 3 (derived, relevance-filtered diagnostic), Fork 4 (seam closure in scope, sequenced last); Fork 1 left to consultant weighing.
- 2026-07-16: Planning synthesis — both consultants' round-2 rebuttals converged on exact declaration plus existing-regular-file residency; Fork 1 resolved to that mechanism, Fork 3/4 mechanics settled from the merged positions, Codex's bounded residency predicate recorded as runner-up; brief rewritten as the decision contract.
