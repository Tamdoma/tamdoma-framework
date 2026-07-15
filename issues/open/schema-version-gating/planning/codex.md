# Position

The issue should proceed as one bounded change with two enforcement points backed by one deterministic analysis core:

1. the consumer-side `admin-schema-sync` path analyzes the exact pre/post merge trees and converts any modified schema whose content changed while its declared version stayed equal into the already-settled minor show-diff-and-confirm gate; and
2. the producer-side `framework:verify` path runs the same analysis against the framework change set and fails before an unbumped schema edit can ship.

This is the smallest shape that repairs the mechanism instead of merely reminding authors to bump versions. `admin-schema-sync` currently defines patch/minor/major operator behavior entirely in prose and has no executable evidence source, while `admin-factory-update` already captures `pre_merge_sha` and `post_merge_sha` and invokes schema sync only after its deterministic scan reports `schema_changed` (`.claude/skills/admin-schema-sync/SKILL.md#Version Logic`; `.claude/skills/admin-factory-update/SKILL.md#1. Capture the pre-merge ref (BLOCKING)`; `.claude/skills/admin-factory-update/SKILL.md#5. Conditional schema sync`; `.claude/skills/admin-factory-update/scripts/run-delta-scan.ts#classifyDelta`).

The planning brief is directionally complete, but implementation must make two contracts explicit:

- **Merge-range handoff:** `admin-schema-sync` cannot verify old versus new content unless the factory-update owner supplies the exact two refs it already owns. Update the composed-flow prose and the independently invocable schema-sync usage so the two refs are required inputs, not ambient context or a guessed `HEAD~N` range. The commands documentation currently describes only a no-argument synchronization command, while the factory-update documentation explicitly establishes the exact two-tree range as the update boundary (`.claude/docs/commands.md#Update Commands`; `.claude/skills/admin-factory-update/SKILL.md#4. Delta scan (front-gate)`).
- **Real enforcement, not fixture-only proof:** a fixture runner registered in `framework:verify` proves the analyzer behaves correctly, but it does not by itself reject an actual unbumped schema edit. The registered command must run both the fixture suite and a repository-facing verification over the active framework change set. `framework:verify` is the existing umbrella chain and already registers the factory-update delta fixtures in this form (`package.json#scripts`; `.claude/docs/framework-overview.md#Verification`).

The deterministic core should remain deliberately narrower than semantic version classification. It answers only: which schema files changed, what their old and new declared versions are, and which comparable changes have different bytes but equal versions. It must not decide whether a valid bump should have been patch, minor, or major. That preserves the operator-settled "no inference" boundary and leaves correctly bumped changes on the existing tier contract (`.claude/skills/admin-schema-sync/SKILL.md#Version Logic`).

# Recommended Direction

## 1. Add one typed analysis core under `admin-schema-sync`

Create a small TypeScript core under `.claude/skills/admin-schema-sync/scripts/` with pure functions for pair analysis and aggregate reporting, plus a thin Git-backed command entrypoint. The project already compiles all skill TypeScript under strict settings and already carries `js-yaml` with types, so the implementation should parse each schema once at the boundary and validate a top-level semantic-version string rather than scrape YAML with a regex (`tsconfig.skills.json#compilerOptions`; `package.json#dependencies`; `.claude/hooks/infrastructure/frontmatter-utils.ts#parseYamlObject`).

Use discriminated result variants instead of nullable, partially-filled records:

- `modified`: old and new path are the same; carries old/new versions, byte-change evidence, and `version_changed`.
- `renamed`: carries old/new paths and the same comparable evidence; a pure rename with identical bytes is not an unbumped content change.
- `added`: carries only the new path and validated new version; there is no prior version to bump.
- `deleted`: carries only the old path and validated old version; there is no new declaration to compare.

The mismatch set is exactly modified or renamed schemas for which the old and new file bytes differ and the parsed version strings are equal. Added and deleted schemas remain visible evidence but are not mislabeled as "unbumped," because that comparison is undefined. Missing, non-string, or non-semver top-level versions are hard analysis errors with the schema path and ref in the error; they must not be reported as a successful confirmation result.

The aggregate JSON should be stable and machine-readable: resolved merge range, sorted per-schema evidence, sorted unbumped paths, and `confirmation_required`. Stable ordering makes fixtures exact and keeps multi-schema updates reviewable.

## 2. Make Git inspection explicit and safe

The command accepts exactly `<pre_merge_sha> <post_merge_sha>`, resolves both through `git rev-parse --verify`, obtains schema changes with `git diff --name-status --find-renames`, and reads the relevant blobs from the resolved commit SHAs. Use argument-array process execution rather than a shell command. Git failures should propagate with the refs, exit status, and stderr so a missing object or shallow-history problem cannot be mistaken for "no schema mismatch."

Do not add a guessed-range fallback. `admin-factory-update` already establishes the exact two-tree boundary precisely because `HEAD~N..HEAD` is unreliable across its merge seam (`.claude/skills/admin-factory-update/SKILL.md#1. Capture the pre-merge ref (BLOCKING)`; `.claude/skills/admin-factory-update/scripts/run-delta-scan.ts#captureChangeSet`).

## 3. Wire the consumer gate through the existing owner

Update `.claude/skills/admin-factory-update/SKILL.md` Step 5 so its call to `admin-schema-sync` carries `pre_merge_sha` and `post_merge_sha`. Update `.claude/skills/admin-schema-sync/SKILL.md` to require those refs, run the deterministic command first, show the reported diff for every unbumped comparable schema, and require the existing minor confirmation before continuing. If more than one schema is unbumped, present one aggregate confirmation covering the complete sorted set; do not allow one accepted path to hide another.

Correctly bumped changes continue through the existing patch/minor/major prose. A mismatch does not invent a new tier or `MANUAL ATTENTION` label: it selects the operator-settled minor confirmation behavior. Preserve the `.spec/` agent-workspace non-deletion protection unchanged (`.claude/skills/admin-schema-sync/SKILL.md#Protection`).

Because the required invocation contract changes, update `.claude/docs/commands.md` and the `admin-schema-sync` reference-index row if its purpose or related-surface list needs to mention the deterministic gate. The current index description accurately says the skill is version-aware but does not yet name a script because no script exists (`.claude/docs/reference-index.md`, row `.claude/skills/admin-schema-sync/`; `.claude/skills/admin-schema-sync/SKILL.md`).

## 4. Enforce producer discipline in `framework:verify`

Add a fixture runner beside the core and register a named package script adjacent to `test:factory-update-delta-scan`; include that script in `framework:verify` (`package.json#scripts`). The fixtures should import the pure analyzer, not duplicate its comparison rules.

The registered verification command must also analyze the repository's active schema change set and exit nonzero when `unbumped_paths` is non-empty. Define that set as the tree at `git merge-base main HEAD` versus the current working tree, including committed branch changes, staged changes, unstaged changes, deletions, renames, and untracked files under `.claude/schemas/`. Resolve `main` and the merge base explicitly; if either is unavailable, raise a contextual verification error instead of silently switching baselines. This matches the issue workflow's implementation-root verification model and lets the same command work on an issue branch or on dirty `main` before commit (`.claude/docs/framework-overview.md#Verification`; `issues/config.yaml#branch_prefix`). A fixture-only command is insufficient for the upstream-enforcement acceptance criterion.

Keep consumer reporting and producer enforcement as separate thin entrypoints over the same core if their exit semantics differ: the consumer command returns evidence so the skill can ask for confirmation, while the producer verifier throws on the same mismatch. This avoids a flag-driven multi-mode command and prevents two comparison implementations from drifting.

## 5. Prove the boundaries, not just the happy path

The regression suite should cover:

- no schema path changed: empty evidence and no confirmation;
- existing schema body changed, version equal: one mismatch and confirmation required;
- existing schema body changed with patch, minor, and major bumps: no mismatch from this detector, leaving tier handling unchanged;
- version-only edit: no unbumped mismatch;
- multiple changed schemas with a mixed bumped/unbumped set: deterministic sorted evidence and aggregate confirmation;
- added schema with a valid version: reported as added, not unbumped;
- deleted schema: reported as deleted, not unbumped;
- pure rename versus rename-plus-content-edit with an unchanged version;
- missing, non-string, and malformed semantic versions: specific hard errors;
- invalid or unavailable Git refs: specific hard errors carrying both requested refs;
- Windows path separators and unusual but valid schema filenames: normalized repo-relative paths without shell interpolation.

The end-to-end fixture should exercise the operator consequence, not only the pure boolean: unchanged version plus changed bytes must produce the minor-confirm branch and must never reach the patch auto-apply branch.

# Risks

1. **High — fixture-only enforcement can satisfy the checklist cosmetically while leaving the source defect open.** A green unit fixture means the detector works on synthetic inputs; it does not mean `framework:verify` inspected the schema edit being shipped. Verification must include a live change-set invocation in addition to fixtures (`package.json#framework:verify`; `.claude/docs/framework-overview.md#Verification`).

2. **High — implicit merge refs recreate the trust gap at a different layer.** If schema sync guesses a range, reads only the post-merge tree, or assumes parent-shell variables survive invocation, the detector can produce a false clean result. Required, validated pre/post refs are part of the public skill contract (`.claude/skills/admin-factory-update/SKILL.md#1. Capture the pre-merge ref (BLOCKING)`; `.claude/skills/admin-factory-update/SKILL.md#3. Fetch and merge (connector-owned transaction)`).

3. **Medium — one overloaded CLI can have contradictory success semantics.** Consumer mismatch is a successful detection followed by confirmation; producer mismatch must fail verification. Separate thin entrypoints over one pure core keep those semantics explicit without duplicating the algorithm.

4. **Medium — additions, deletions, and renames can be accidentally forced into a two-version record.** Model them as distinct states. Treating a missing side as an empty version would create false mismatches or silent passes.

5. **Medium — parsing the version with a line regex is brittle.** YAML quoting, comments, or formatting changes can fool textual extraction. Parse YAML once, validate the top-level field, then compare the validated strings; retain byte comparison for the actual content-change evidence (`package.json#dependencies`; `.claude/schemas/browser-pack.schema.yaml`).

6. **Low — broad semantic diffing would exceed the settled scope.** The detector should not decide that an enum addition is minor or that a removal is major. It only identifies broken version evidence; the existing tier model and operator review own the meaning of valid bumps (`.claude/skills/admin-schema-sync/SKILL.md#Version Logic`).

# Simpler Alternative

The smallest acceptable alternative is one pure analyzer plus one Git-backed consumer command and one fixture runner, with `admin-factory-update` explicitly passing the merge refs. The fixture runner can also own the producer-side nonzero assertion if it executes the real active change set after its synthetic cases.

Anything smaller is not sufficient:

- prose-only reminders leave the original convention unenforced;
- an upstream-only verifier does not protect consumers that receive a bad release;
- a consumer-only confirmation path lets the framework continue shipping invalid version evidence;
- a fixture-only package entry tests code but does not enforce the repository change.

# Checklist

- [ ] Define the exact comparable mismatch rule: changed bytes plus equal validated versions across two available schema blobs.
- [ ] Define discriminated evidence for modified, renamed, added, and deleted schemas.
- [ ] Add the pure typed analyzer under `.claude/skills/admin-schema-sync/scripts/`.
- [ ] Add a Git-backed consumer entrypoint requiring explicit pre/post refs and emitting stable JSON evidence.
- [ ] Validate refs before blob reads and preserve full Git error context.
- [ ] Update `admin-factory-update` Step 5 to pass its captured refs into schema sync.
- [ ] Update `admin-schema-sync` usage and process to run the detector before tier handling.
- [ ] Route any non-empty unbumped set to one aggregate minor show-diff-and-confirm gate.
- [ ] Preserve correctly bumped patch/minor/major behavior and `.spec/` non-deletion protection.
- [ ] Add pure fixtures for unchanged, bumped, unbumped, mixed, add/delete, rename, malformed-version, and invalid-ref cases.
- [ ] Add an end-to-end assertion that an unbumped content edit cannot reach auto-apply.
- [ ] Register a named schema-version verification command in `package.json` and include it in `framework:verify`.
- [ ] Ensure the registered command checks the active repository change set as well as fixtures.
- [ ] Update `.claude/docs/commands.md` for the explicit ref contract.
- [ ] Add or amend the `.claude/docs/reference-index.md` entry for the new deterministic script and test surface.
- [ ] Run the focused fixture command, skill TypeScript checking, and the full `framework:verify` chain.

## Rebuttal Addendum

Claude's position materially strengthens two parts of the brief, and synthesis should retain them: `admin-factory-update` must pass its already-captured `pre_merge_sha` and `post_merge_sha` into schema sync, and the detector must distinguish additions, removals, comparable edits, and invalid declarations instead of returning one ambiguous boolean. The live composed flow owns the exact two-tree boundary but currently invokes `admin-schema-sync` without those refs (`.claude/skills/admin-factory-update/SKILL.md#1. Capture the pre-merge ref (BLOCKING)`; `.claude/skills/admin-factory-update/SKILL.md#5. Conditional schema sync`; `.claude/skills/admin-schema-sync/SKILL.md#Usage`).

The proposed version ledger should not be adopted, however.

1. **High - the ledger cannot enforce its own append-only claim from one working tree.** A checker that sees only the current schema and current `.schema-versions.json` can prove that their hashes agree, but it cannot prove that an existing `{ version, hash }` entry was not edited or that prior history was not deleted. Enforcing append-only history still requires comparison with an earlier Git tree, so the ledger does not eliminate the baseline problem; without that comparison it moves the same self-attestation defect from `version:` into a second hand-maintained file. It also adds a new registry, bootstrap, generator mode, and permanent per-edit maintenance obligation beyond the operator-locked minimal mismatch detector. The repository already demonstrates the intended `framework:verify` shape: fixture assertions plus a blocking scan of live repository state, rather than a second ledger that mirrors that state (`.claude/docs/validation.md#Static Contract Gates`; `.claude/hooks/tests/test-producer-consumer-bindings.ts`, test `live blueprints bind declared producer deliverables to consumer inputs`; `package.json#scripts`). Use the issue implementation root's explicit `main` baseline and current working tree for producer verification, with missing `main` or merge-base treated as a contextual hard error. Managed issue worktrees are the documented implementation roots, and existing issue audit tooling already derives their comparison base with `git merge-base main <worktree-branch>` (`.claude/docs/framework-overview.md#Verification`; `issues/.scripts/audit-reference-index-drift.ts#buildWorktreeAuditPlan`).

2. **High - keeping no-range standalone behavior preserves a supported bypass.** `admin-factory-update` explicitly says every composed unit remains independently invocable, while `admin-schema-sync` currently advertises a no-argument invocation (`.claude/skills/admin-factory-update/SKILL.md`; `.claude/skills/admin-schema-sync/SKILL.md#Usage`). If bare schema sync silently falls back to today's declared-version-only behavior, the issue's consumer-side acceptance criterion remains false for that public path. Change the standalone contract to require explicit old/new refs (or halt with the exact required invocation); do not retain an unsecured fallback.

3. **Medium - hashing content with the `version:` line stripped is unnecessary and more fragile than the mismatch rule.** Parse each old/new YAML document once to obtain and validate its top-level version, then compare the complete old/new bytes. For comparable files, `bytes differ && parsed versions equal` is exactly the defect being detected; a version-only edit naturally has unequal parsed versions and is not a mismatch. This avoids regex-like line removal, duplicate-key ambiguity in the stripping layer, hashing, and line-ending normalization policy. The repository already has strict skill TypeScript coverage and a typed `js-yaml` dependency; its shared YAML utility demonstrates object-boundary parsing (`tsconfig.skills.json#compilerOptions`; `package.json#dependencies`; `.claude/hooks/infrastructure/frontmatter-utils.ts#parseYamlObject`).

4. **Medium - a missing or malformed version must hard-fail, not enter an ordinary minor confirmation.** The patch/minor/major gate cannot classify a document without a valid declared version, so operator confirmation does not restore the broken input contract. Report the path, ref, and parse/validation cause and stop. The existing gate is defined entirely in terms of a declared semantic version, and the live schemas use a top-level version declaration (`.claude/skills/admin-schema-sync/SKILL.md#Version Logic`; `.claude/schemas/browser-pack.schema.yaml`).

5. **Medium - rename evidence needs an explicit two-path variant.** A `git diff --name-only` list cannot faithfully represent old/new names, and a single `{ path, status }` record loses one side of the comparison. Use `git diff --name-status --find-renames` and discriminated `modified | renamed | added | deleted` evidence; a pure rename with identical bytes is clean, while a rename plus changed bytes and an equal parsed version is unbumped. The current delta scanner is intentionally only a category front-gate using `--name-only`; it is a pattern donor for the pure-core/thin-CLI split, not a sufficient change-record format for schema comparison (`.claude/skills/admin-factory-update/scripts/run-delta-scan.ts#captureChangeSet`; `.claude/skills/admin-factory-update/scripts/run-delta-scan.ts#classifyDelta`).

The synthesis path should therefore merge Claude's explicit ref handoff and edge-state emphasis with Codex's one shared typed analyzer, separate consumer/producer exit semantics, repository-facing producer scan, whole-byte comparison, hard invalid-version errors, and no standalone fallback. This satisfies both enforcement points without introducing a second source of truth or reopening the locked tier and inference decisions.

### Round 2 — Response to Claude's Rebuttal

Claude identifies a real defect in the wording of my producer-side recommendation: `git merge-base main HEAD` against a clean working tree is candidate-change evidence, not a permanent historical audit. Once a change is already committed on `main`, that range is empty. Synthesis should correct my claim and define the producer check as a **pre-ship change-set gate** over the candidate framework edit, while the consumer check remains the **post-merge update gate** over `pre_merge_sha` and `post_merge_sha`. The repository's verification model runs deterministic commands through `framework:verify`, and its managed issue tooling derives implementation-branch evidence from `git merge-base main <worktree-branch>`; neither surface claims that an arbitrary clean `main` snapshot proves all prior commits were compliant (`package.json#framework:verify`; `.claude/docs/framework-overview.md#Verification`; `issues/.scripts/audit-reference-index-drift.ts#buildWorktreeAuditPlan`).

That concession does not make the proposed ledger trustworthy. Claude's ledger can detect the ordinary case where a schema changes and the author forgets to touch the ledger, but the current-tree checker still cannot distinguish a legitimate append from editing or deleting an older entry. Its stated same-version-reuse prohibition therefore remains self-attested unless the checker compares the ledger with an earlier Git tree, which restores the same need for range evidence. The live-repository precedent Claude and I both cite is a current-state structural invariant whose truth is fully decidable from one tree; producer-consumer bindings can be recomputed from the live manifests and blueprints without reconstructing history. “This content hash was never previously registered for this version” is a historical assertion and is not analogous (`.claude/docs/validation.md#Static Contract Gates`; `.claude/hooks/tests/test-producer-consumer-bindings.ts`, test `live blueprints bind declared producer deliverables to consumer inputs`; `.claude/hooks/validation/validate-producer-consumer-bindings.ts#scanLiveProducerConsumerBindings`).

The smallest honest contract is therefore narrower and explicit:

- Consumer enforcement requires the exact update refs already captured by `admin-factory-update`; it detects the motivating bad upstream merge even after that merge has landed locally (`.claude/skills/admin-factory-update/SKILL.md#1. Capture the pre-merge ref (BLOCKING)`; `.claude/skills/admin-factory-update/SKILL.md#3. Fetch and merge (connector-owned transaction)`; `.claude/skills/admin-factory-update/SKILL.md#5. Conditional schema sync`).
- Producer enforcement fails candidate schema edits before they ship when `framework:verify` runs over the implementation branch/current worktree change set. On clean `main`, it proves only that no candidate schema edit is present; it must not claim historical compliance (`package.json#framework:verify`; `.claude/docs/framework-overview.md#Verification`).
- If the desired acceptance contract is instead “a clean tree can prove no unbumped schema edit ever entered history,” that is a different, materially deeper historical-audit requirement. It needs trusted external state or Git-history traversal and should not be smuggled into the operator-locked minimal mismatch detector as a hand-maintained JSON mirror.

Claude's malformed-version proposal should still be rejected. The settled minor lane applies to the defined mismatch “content changed while a valid declared version stayed equal”; it is not a fallback for a schema that cannot participate in the patch/minor/major contract at all. `admin-schema-sync` defines every application consequence from the declared version, so confirmation cannot turn a missing, non-string, or invalid semantic version into valid tier evidence (`.claude/skills/admin-schema-sync/SKILL.md#Version Logic`). The consumer should halt with a typed, actionable diagnostic containing the path, ref, parse cause, and shown diff—not expose a raw stack trace and not offer success-shaped confirmation.

The “mid-transaction” concern also does not match the live owner flow. `admin-fetchmerge` completes first, `post_merge_sha` is captured after it returns, the delta scan runs next, and schema sync is Step 5; a schema diagnostic stops the composed operation after the connector-owned merge transaction, just as later reconciliation can hard-block completion. The existing contract already says the update is not done when a downstream gate hard-blocks (`.claude/skills/admin-factory-update/SKILL.md#3. Fetch and merge (connector-owned transaction)`; `.claude/skills/admin-factory-update/SKILL.md#7. Consolidated report`).

I do accept Claude's complexity criticism of spelling the producer input as four independently assembled sets. Synthesis should describe one candidate snapshot boundary—merge base versus the implementation branch plus its current tracked and untracked schema paths—and leave its Git capture mechanics in the thin adapter. That refinement removes contract noise; it does not justify a ledger or change the shared analyzer's discriminated evidence.

Net for synthesis: concede the historical-audit overclaim, preserve explicit range-scoped producer and consumer gates, reject the ledger as an unverifiable history mirror, retain hard invalid-version diagnostics, and simplify the producer input wording to one candidate change-set boundary.

## Addendum Log

- Scaffolded at issue import.
- 2026-07-15: Added Codex's detailed independent planning position from the sharpened planning brief and live update-chain contracts.
- 2026-07-15: Added planning rebuttal round 1 against Claude's independent position; retained explicit ref plumbing and edge classification while rejecting the self-attesting ledger and no-range fallback.
- 2026-07-15: Added planning rebuttal round 2 against Claude's rebuttal; conceded the clean-main historical-audit gap while retaining range-scoped enforcement, hard invalid-version handling, and rejection of a self-attesting ledger.
