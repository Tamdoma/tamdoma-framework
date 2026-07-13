# Position

The planning brief has the right ownership direction and should proceed without reopening its four operator-settled decisions. The implementation should remain inside `admin-fetchmerge`: that skill owns remote repair, the merge, conflict resolution, and its own summary, while `admin-factory-update` deliberately composes it rather than reimplementing the merge. [`.claude/skills/admin-fetchmerge/SKILL.md` - Steps 1-3] [`.claude/skills/admin-factory-update/SKILL.md` - Process Steps 1-4]

The most important refinement is that "union with halt on key overlap" cannot be a naive two-tree union of the consumer's pre-merge `package.json` and the new upstream `package.json`. Existing framework keys occur in both files. An ordinary upstream change to one of those keys would therefore look like a conflict on every update. The resolver needs three inputs: the consumer's pre-merge tree, the current upstream tree, and the previous upstream merge base when one exists. `admin-factory-update` already establishes the exact-ref convention by capturing the pre-merge SHA and scanning an explicit pre/post range; the new resolver should follow that deterministic ref-based pattern. [`.claude/skills/admin-factory-update/SKILL.md` - Process Steps 1 and 4] [`.claude/skills/admin-factory-update/scripts/run-delta-scan.ts` - `captureChangeSet` and CLI]

The resulting ownership rule should be leaf-based and provenance-aware:

- A leaf present in upstream is framework-owned. A normal upstream change replaces the previous upstream value when the consumer left that leaf unchanged.
- A leaf absent from both the previous and current upstream trees is consumer-owned and survives, including later consumer edits.
- A local edit to a framework-owned leaf halts instead of being silently discarded.
- A key independently introduced by both sides with different values halts.
- A framework deletion is accepted only when the consumer did not modify that leaf from the previous upstream value; otherwise it halts.
- With unrelated histories and therefore no merge base, the resolver uses a conservative two-tree rule: upstream-only and consumer-only leaves are kept, equal overlaps are accepted, and unequal overlaps halt.
- Arrays and scalar values are atomic leaves. Objects recurse by key. This keeps the rule deterministic and prevents invented array-merge semantics.

This interpretation fulfills the operator's decision more precisely than a raw union: framework updates advance, consumer additions survive, and actual ownership collisions stop with evidence.

The protected set should be exactly `package.json`, `bun.lock`, `package-lock.json`, `tsconfig.hooks.json`, `tsconfig.skills.json`, and `tsconfig.tests.json`. Those six files exist in the live root, and the three TypeScript configs are currently strict framework compiler/test surfaces rather than generic product configs. [`package.json`] [`bun.lock`] [`package-lock.json`] [`tsconfig.hooks.json`] [`tsconfig.skills.json`] [`tsconfig.tests.json`]

The documented default for a root path outside this set should remain upstream-preferred for this issue. That preserves the requested narrow change and the existing `.claude/**` behavior; adding a newly co-owned root file later must be an explicit contract change rather than an inferred heuristic. The high-level docs call root folders the shipped output, but the live ownership model does not yet name root-level bridge files, while the live merge treats every non-`.spec/**` conflict as upstream-owned. [`.claude/docs/llm-context.md` - `## Three Zones`] [`.claude/docs/framework-overview.md` - `## Branch 1 - The Three Zones`] [`.claude/docs/architecture.md` - `## Ownership Model`] [`.claude/skills/admin-fetchmerge/SKILL.md` - Step 2.3]

# Recommended Direction

### 1. Make co-owned resolution a pre-commit transaction

Change the merge command to retain `-X theirs` but add `--no-commit --no-ff`. `--no-ff` closes the fast-forward case in which `--no-commit` alone cannot pause the operation. Capture `pre_merge_sha` before the merge and resolve `upstream_sha` from the fetched `tamdomasource/main`. If upstream is already contained in `HEAD`, take the explicit no-op path and do not manufacture a merge commit.

After Git resolves framework files and any surviving `.spec/**` conflicts are handled with the existing local-preferred rule, invoke one new deterministic connector:

```text
bun .claude/skills/admin-fetchmerge/scripts/run-co-owned-merge.ts \
  <pre_merge_sha> <upstream_sha>
```

The connector should read all three tree versions with argument-array Git calls, parse all structured inputs, calculate all six file outcomes in memory, and only then write. A conflict in any file must produce no co-owned writes. It should raise a specific error carrying the file, JSON pointer or file-level operation, base value, local value, upstream value, and the two input refs. Do not catch that error into a success-shaped report.

The script should expose pure merge functions and keep the CLI as a thin Git/filesystem boundary, matching the established `run-delta-scan.ts` pattern. [`.claude/skills/admin-factory-update/scripts/run-delta-scan.ts` - `classifyDelta`, `captureChangeSet`, and CLI]

### 2. Resolve structured files without adding a parallel parser

Use one recursive three-input resolver for `package.json` and all three tsconfigs. Parse `package.json` as JSON. Parse tsconfigs through the already-installed TypeScript parser so `tsconfig.tests.json`'s valid trailing comma is accepted; do not add a new JSONC dependency solely for this issue. [`package.json` - `devDependencies.typescript`] [`tsconfig.tests.json`]

Validate each Git-loaded document once at the connector boundary into a strict JSON-value type. Preserve deterministic ordering by emitting upstream keys in upstream order and appending consumer-only keys in their local order, with two-space indentation and one final newline. This avoids repeated-update churn while keeping the implementation functional and testable.

Treat a missing current-upstream member of the enumerated set as ownership-contract drift and halt. Treat a file absent only from the consumer tree as upstream-created. Whole-file deletion or rename of an enumerated co-owned path should halt for an explicit contract update rather than being inferred from content rules.

### 3. Regenerate both lockfiles from the resolved manifest

Do not merge either lockfile structurally. Once all JSON/JSONC resolutions are clean and written, regenerate the tracked lockfiles with their respective owners:

```text
bun install --lockfile-only --ignore-scripts
npm install --package-lock-only --ignore-scripts --no-audit --no-fund
```

The root tracks both `bun.lock` and `package-lock.json`; a Bun-only regeneration step does not complete the stated two-lockfile contract. [`bun.lock`] [`package-lock.json`]

Each command should be retried after one structured warning if its registry operation fails, then the last error should be raised with command arguments, exit status, stdout, and stderr. A regeneration failure leaves the merge uncommitted and visible. Only after both commands succeed should the flow stage the six co-owned files and create the merge commit.

### 4. Produce a first-class co-owned summary

The connector should emit a typed JSON result such as:

```json
{
  "base_ref": "<sha-or-null>",
  "local_ref": "<sha>",
  "upstream_ref": "<sha>",
  "files": [
    { "path": "package.json", "action": "merged", "preserved": ["/scripts/build"] },
    { "path": "bun.lock", "action": "regenerated", "preserved": [] }
  ],
  "collisions": []
}
```

`admin-fetchmerge` should render this under a distinct `Co-owned root files` summary before the ordinary changed-file list. On halt, show the same section with `action: halted` and exact collision pointers. This gives the operator evidence at the merge boundary rather than allowing a downstream deployment to become the first alarm. The current summary only promises remotes and changed files, so this is an additive change at the existing reporting owner. [`.claude/skills/admin-fetchmerge/SKILL.md` - Step 3 Summary]

### 5. Keep documentation authoritative without duplicating the full contract

- Extend `.claude/docs/architecture.md` `## Ownership Model` with the three merge classes, the exact six-file co-owned list, each class's resolution semantic, and the upstream-preferred default for other framework-tracked root paths.
- Add one short co-ownership pointer in `.claude/docs/framework-overview.md` and `.claude/docs/llm-context.md` rather than copying the full list into both vocabulary docs. Both currently describe the three zones without the bridge-file exception. [`.claude/docs/framework-overview.md` - `## Branch 1 - The Three Zones`] [`.claude/docs/llm-context.md` - `## Three Zones`]
- Rewrite `admin-fetchmerge` Steps 2-3 and its frontmatter description around the protected transaction and distinct summary. Its current contract says all non-`.spec/**` conflicts take upstream. [`.claude/skills/admin-fetchmerge/SKILL.md` - frontmatter and Step 2.3]
- Update only the inherited wording in `admin-factory-update` that describes the old two-zone behavior; do not change its gate, delta scan, schema sync, or reconciliation decisions. The skill explicitly composes `admin-fetchmerge` as an independently invocable unit. [`.claude/skills/admin-factory-update/SKILL.md` - introduction and Process Step 3]
- Update the `admin-fetchmerge` reference-index row and add rows for the new connector and fixture runner, following the existing indexed `run-delta-scan.ts` convention. [`.claude/docs/reference-index.md` - Skills rows for `admin-fetchmerge`, `admin-factory-update`, and `run-delta-scan.ts`]

### 6. Verify both the pure decision law and the real Git seam

Create `.claude/skills/admin-fetchmerge/test/run-fixtures.ts` and wire `test:fetchmerge-co-owned` into `framework:verify`, beside the existing factory-update fixture entry. The package already uses skill-local `test/run-fixtures.ts` commands and includes them explicitly in the framework verification chain. [`package.json` - `test:factory-update-delta-scan` and `framework:verify`] [`.claude/skills/admin-factory-update/test/run-fixtures.ts`]

The fixture suite should cover:

- unrelated histories: consumer-only `scripts.build` survives while upstream framework keys arrive;
- repeated update: an upstream framework-key change advances when local still equals the prior upstream value;
- consumer-only key edited after a previous merge remains consumer-owned because it is absent from both upstream refs;
- a local edit to an upstream-owned leaf halts;
- both sides adding the same leaf with equal values succeeds, while different values halt;
- upstream deletion with unchanged local state succeeds, while a locally modified deleted leaf halts;
- nested object recursion, atomic arrays, `null`, and scalar changes;
- JSONC/trailing-comma tsconfig input;
- malformed structured input produces a typed parse error with path and ref;
- a collision in the last file proves write-none atomicity across all earlier calculated files;
- lockfile regeneration is requested for both tracked lockfiles and never runs lifecycle scripts;
- an actual temporary two-repository merge remains paused before commit, resolves the co-owned files, commits once, and can run a second time with zero repair;
- the summary distinguishes `merged`, `regenerated`, `unchanged`, and `halted` outcomes.

Fixtures must live under `.claude/` and must not read live `issues/open/` state, matching the repository's verification rule. [`.claude/docs/architecture.md` - `## Verification`] [`.claude/docs/framework-overview.md` - `## Verification`]

# Risks

1. **Critical - naive two-way union makes routine updates halt.** Existing framework leaves differ whenever upstream legitimately updates them. Mitigation: compare local against the previous upstream merge base and classify provenance before resolving.
2. **Critical - committing before restore recreates the silent-damage window.** The current merge command commits automatically when Git resolves everything. Mitigation: `--no-commit --no-ff`, resolve and regenerate first, then create exactly one merge commit. [`.claude/skills/admin-fetchmerge/SKILL.md` - Step 2.2]
3. **High - Bun-only regeneration leaves `package-lock.json` stale.** Both lockfiles are tracked. Mitigation: invoke both lockfile owners with lockfile-only and no-script flags. [`bun.lock`] [`package-lock.json`]
4. **High - partial writes make a reported halt hard to repair.** Resolving files sequentially could mutate `package.json` before a later tsconfig collision. Mitigation: parse and calculate the full set first, then write only when the collision set is empty.
5. **High - JSON-only parsing rejects a live tsconfig.** `tsconfig.tests.json` contains a trailing comma. Mitigation: reuse the installed TypeScript JSONC parser and test that exact shape. [`tsconfig.tests.json`] [`package.json` - `devDependencies.typescript`]
6. **Medium - duplicated ownership lists drift.** Mitigation: keep the executable constant in the connector, the full human contract in `architecture.md`, and add a fixture that asserts the documented paths match the exported constant. [`.claude/docs/architecture.md` - `## Ownership Model`]
7. **Medium - changing `admin-factory-update` mechanics would widen scope.** Mitigation: leave its gate untouched and update only prose that inherits the corrected `admin-fetchmerge` behavior. [`.claude/skills/admin-factory-update/SKILL.md` - Process Steps 3-7]
8. **Medium - package-manager execution can run untrusted lifecycle code or fail opaquely.** Mitigation: use lockfile-only plus ignore-scripts, retry with a warning, and propagate the final subprocess context.
9. **Low - deterministic serialization can still create a one-time formatting diff.** Mitigation: preserve upstream key order, append local-only keys deterministically, standardize current two-space formatting, and prove the second run is stable.

# Simpler Alternative

The smallest tempting patch is to copy `package.json` before `git merge`, restore it afterward, and shallow-union `scripts`. I do not recommend it. It would ignore dependencies and other nested manifest fields, leave both lockfiles inconsistent, omit the three co-owned tsconfigs, and still cannot distinguish a legitimate upstream update from a consumer collision.

The smallest viable solution is one connector with pure three-input resolution functions, one fixture runner, and orchestration changes confined to `admin-fetchmerge`. It reuses the existing skill-local script/test pattern and leaves `admin-factory-update`'s gate intact. [`.claude/skills/admin-factory-update/scripts/run-delta-scan.ts`] [`.claude/skills/admin-factory-update/test/run-fixtures.ts`] [`.claude/skills/admin-factory-update/SKILL.md` - Process Step 3]

# Checklist

### Ownership law

- [ ] Define the exact six-file co-owned set once in `run-co-owned-merge.ts`.
- [ ] Define strict discriminated states for a ref-backed file: present or absent.
- [ ] Define strict recursive JSON values without `any` or unvalidated dictionaries.
- [ ] Implement base-aware leaf provenance and the conservative no-base rule.
- [ ] Make arrays/scalars atomic and objects recursive.
- [ ] Halt on whole-file deletion/rename of an enumerated path.
- [ ] Emit collision locations as JSON pointers with base/local/upstream evidence.
- [ ] Calculate every result before writing any file.

### Merge orchestration

- [ ] Capture `pre_merge_sha` and fetched `upstream_sha` inside independently invocable `admin-fetchmerge`.
- [ ] Add an explicit already-up-to-date path.
- [ ] Run `git merge ... --no-commit --no-ff -X theirs`.
- [ ] Preserve the existing `.spec/**` local-preferred conflict rule.
- [ ] Invoke the connector before any merge commit.
- [ ] Leave a halted merge uncommitted with exact repair/abort instructions.
- [ ] Stage only the resolved co-owned paths plus normal conflict resolutions.
- [ ] Commit exactly once after structured resolution and both lockfile regenerations succeed.
- [ ] Preserve remote repair and push-reminder behavior unchanged.

### Structured files and lockfiles

- [ ] Parse `package.json` once as JSON at the Git boundary.
- [ ] Parse each tsconfig once as JSONC using TypeScript's installed parser.
- [ ] Serialize deterministically with stable key order, two spaces, and final newline.
- [ ] Regenerate `bun.lock` with Bun lockfile-only and ignore-scripts flags.
- [ ] Regenerate `package-lock.json` with npm package-lock-only, ignore-scripts, no-audit, and no-fund flags.
- [ ] Retry registry-backed regeneration with a warning, then raise the last contextual error.
- [ ] Report both lockfiles as regenerated, never merged.

### Reporting and documentation

- [ ] Add the typed co-owned result payload.
- [ ] Render a distinct `Co-owned root files` summary for success and halt.
- [ ] Update `architecture.md` as the single detailed ownership contract.
- [ ] Add concise pointers in `framework-overview.md` and `llm-context.md`.
- [ ] Rewrite `admin-fetchmerge` frontmatter, merge steps, rationale, and summary.
- [ ] Refresh only stale inherited wording in `admin-factory-update`.
- [ ] Update the reference-index skill row and add connector/test rows.
- [ ] Spot-check the revised index rows against the final live paths and behavior.

### Regression and acceptance

- [ ] Add pure fixtures for every provenance, conflict, deletion, JSONC, and atomicity branch.
- [ ] Add a temporary-Git-repository end-to-end fixture for initial and repeated updates.
- [ ] Assert both lockfile commands and no lifecycle-script execution.
- [ ] Assert the second identical update needs zero repair and produces stable co-owned content.
- [ ] Add `test:fetchmerge-co-owned` to `package.json` and `framework:verify`.
- [ ] Run the focused fixture command.
- [ ] Run `bun run framework:verify`.
- [ ] Verify the changed-file report and the co-owned report are separate.
- [ ] Verify `.claude/**`, `.spec/**`, remote repair, factory-update gating, and direct `admin-fetchmerge` invocation retain their existing contracts.

## Rebuttal Addendum

Claude identifies one real classification defect in my independent position and one real first-merge defect, but its proposed commit boundary and lockfile selection would weaken the issue's central safety guarantee.

### Accepted: classify the six protected root artifacts by treatment

Claude is right that the enumerated six-file set is not one homogeneous merge class. The live tsconfigs include only `.claude/hooks/**`, `.claude/workflow/**`, and `.claude/skills/**`; they are framework compiler/test configuration despite living at the repository root. [`tsconfig.hooks.json`] [`tsconfig.skills.json`] [`tsconfig.tests.json`]

The synthesis should therefore retain the exact operator-settled six-file protected set while distinguishing three treatment classes inside it:

- `package.json`: structurally co-owned and resolved before commit;
- `bun.lock` and `package-lock.json`: generated from the resolved manifest, never structurally merged;
- `tsconfig.hooks.json`, `tsconfig.skills.json`, and `tsconfig.tests.json`: framework-managed and taken from upstream, but still explicitly included in the protected-root report so their treatment is visible.

This is a terminology correction, not a reason to drop paths from the enumerated set. The detailed documentation should call the umbrella the **protected root-artifact set** and reserve **co-owned** for content that genuinely accepts consumer and framework contributions. The live architecture contract currently has no root-artifact category, while the overview only names root folders as shipped output, so synthesis must make this distinction explicit rather than describing all six files as semantically co-owned. [`.claude/docs/architecture.md` - `## Ownership Model`] [`.claude/docs/framework-overview.md` - `## Branch 1 - The Three Zones`]

### Accepted with refinement: consumer identity needs an explicit no-base rule

Claude is also right that my conservative unrelated-history rule would halt on a normal first merge when consumer identity scalars such as `name`, `version`, and `description` differ from the framework manifest. Those fields are present in the live framework manifest and would normally differ in a consumer project. [`package.json`]

The fix should not be a blanket "all scalar keys stay local" rule, because scalar shape does not establish ownership and some framework-owned top-level fields may legitimately need to advance. Instead, the manifest policy should declare a small consumer-identity allowlist whose local values win, then use the base-aware recursive rule for the remaining object leaves. With no previous upstream base, consumer-only and upstream-only leaves union, equal overlaps pass, and unequal shared non-identity leaves halt. This accepts Claude's identity concern without recreating silent local-wins behavior for every scalar.

The three-input rule remains necessary after the first merge. A two-input key union cannot distinguish an ordinary upstream dependency or script update from a consumer edit to the same existing key; it would halt on routine framework updates. `admin-factory-update` already captures an exact pre-merge ref and passes exact refs to its deterministic delta connector, so the root-artifact resolver should retain that ref-driven pattern. [`.claude/skills/admin-factory-update/SKILL.md` - Process Steps 1 and 4] [`.claude/skills/admin-factory-update/scripts/run-delta-scan.ts` - `captureChangeSet`]

### Rejected: commit the damaging merge before restoration

Claude's follow-up-commit sequence is not compatible with the requested atomic guarantee. The current `git merge ... -X theirs` commits automatically when Git resolves the merge; if the resolver then halts, `HEAD` already contains the exact upstream-preferred manifest replacement this issue is meant to prevent. The operator would be left after a reported halt with consumer content removed in a durable commit, and `admin-factory-update` could observe that commit boundary if orchestration were resumed incorrectly. [`.claude/skills/admin-fetchmerge/SKILL.md` - Step 2.2] [`.claude/skills/admin-factory-update/SKILL.md` - Process Steps 3 and 4]

Use `git merge --no-commit --no-ff --allow-unrelated-histories -X theirs` instead. `--no-ff` ensures even a fast-forwardable update reaches a pre-commit merge state; the resolver, upstream tsconfig selection, and both lockfile regenerations complete before the one merge commit. This preserves two-parent merge history while making halt genuinely atomic. Auditability belongs in the typed co-owned/protected-root summary and the merge diff, not in a second commit that records damage before repair.

### Rejected: regenerate only lockfiles present before the merge

Claude's toolchain-presence concern is reasonable in a generic application repository, but it does not fit this repository's explicit six-file contract. Both lockfiles are tracked upstream today, so `-X theirs` can introduce either file even when it was absent locally. Regenerating only the pre-merge subset would leave the other newly introduced tracked lockfile at an upstream state derived from the upstream-only manifest rather than the resolved consumer manifest. [`bun.lock`] [`package-lock.json`] [`package.json`]

The narrow safe rule is to regenerate both tracked lockfiles with their owning lockfile-only, ignore-scripts commands after manifest resolution. Removing or conditionally omitting an upstream-tracked lockfile would be a separate package-manager ownership decision that the planning brief did not authorize. The live CLIs expose the required non-installing modes, and the repository currently tracks both outputs.

### Resulting refinement

Keep one deterministic transaction connector, renamed if desired to `run-root-artifact-merge.ts` so its scope matches the corrected vocabulary. It should own the protected-set constant, base-aware manifest resolution, per-file treatment result, calculate-before-write behavior, lockfile command plan, and typed summary. Skill prose should continue to own remote repair and orchestration, following the existing pure-core/thin-CLI fixture pattern. [`.claude/skills/admin-factory-update/scripts/run-delta-scan.ts` - `classifyDelta` and CLI] [`.claude/skills/admin-factory-update/test/run-fixtures.ts`]

The fixture matrix from my independent position still stands, with three additions prompted by Claude: a consumer-identity scalar survives the first unrelated-history merge, all three tsconfigs are reported as upstream-managed rather than structurally unioned, and omission of either pre-merge lockfile cannot produce a stale post-merge tracked lockfile.

### Round 2 - Response to Claude's rebuttal

Claude's rebuttal correctly exposes that my independent position compressed two different questions into one sentence: **who changed a leaf** and **who owns that leaf**. The sentence "a local edit to a framework-owned leaf halts" is correct only after the resolver has classified the leaf as framework-owned; it is not a general three-way rule for every upstream-present leaf.

#### Accepted: use the full three-way change matrix

For a base-aware structured file, the resolver should first classify change state relative to the previous upstream base:

- local unchanged, upstream changed: take upstream;
- upstream unchanged, local changed: preserve local when the ownership policy permits consumer contribution, otherwise halt on framework-contract drift;
- both changed to the same value: accept that value;
- both changed divergently: halt with base/local/upstream evidence;
- neither changed: keep the stable value.

This correction makes repeated consumer identity changes behave properly. A consumer-renamed `name` survives when upstream's framework identity is unchanged, and an explicit consumer-identity policy also makes the first unrelated-history merge possible. The live manifest demonstrates why that first-merge policy cannot be inferred from equality alone: `name`, `version`, `description`, and `private` are populated with framework values that a consumer project can legitimately replace. [`package.json`]

The no-base rule therefore remains: preserve explicit consumer-identity leaves, union consumer-only and upstream-only leaves, accept equal shared leaves, and halt on unequal shared non-identity leaves. This is the smallest rule that honors the operator-settled union-with-halt decision without false-halting every first consumer merge.

#### Rejected: local-changed plus upstream-unchanged is not universally local-wins

Claude's proposed general law would use temporal change state as a substitute for ownership. That would silently preserve a consumer edit to an existing framework contract leaf whenever upstream happened not to change it in the same release. In the live manifest, that includes `scripts.framework:verify`, the `hooks:*` and validator commands, framework dependency versions, and `engines.bun`; those entries drive the framework's own verification and tooling rather than consumer application identity. [`package.json` - `scripts`, `dependencies`, `devDependencies`, and `engines`]

The planning brief explicitly excludes weakening ownership of the framework's script inventory. The merge resolver must therefore combine the three-way matrix with an explicit path policy:

- consumer-identity leaves and leaves absent from both upstream refs are consumer-owned and may take the local-only-change branch;
- upstream-provided framework contract leaves are framework-owned, so a local divergence halts even when upstream is unchanged;
- divergent changes on any genuinely co-owned leaf halt.

This is not silent upstream preference: the consumer modification is retained in the paused merge state until the operator either aborts or explicitly resolves the reported collision. It prevents the update command from blessing a locally altered framework verifier as if it were an ordinary consumer customization.

#### Accepted with correction: tsconfigs are provenance-resolved bridge files

Claude is right to challenge my round-1 statement that the three tsconfigs should simply take upstream. Although their current includes target only framework hook, workflow, and skill sources, the operator-settled protected set intentionally puts them through an explicit ownership decision rather than silent `-X theirs` replacement. [`tsconfig.hooks.json`] [`tsconfig.skills.json`] [`tsconfig.tests.json`]

Document them as `provenance-resolved`: an unchanged local file advances with upstream, a local-only change survives and is reported, equal changes pass, and divergent two-sided changes halt. The TypeScript JSONC parser remains the correct existing parser for `tsconfig.tests.json`'s trailing comma; no new dependency is needed. [`tsconfig.tests.json`] [`package.json` - `devDependencies.typescript`]

This revises my round-1 `upstream-managed` treatment without collapsing the files into the manifest's per-leaf ownership policy. Their purpose remains framework-facing, but their root location and enumerated protected status give consumer edits an observable preservation path.

#### Accepted: make abort and lockfile deletion behavior explicit

The pre-commit transaction should be contiguous: paused merge, structured resolution, both lockfile regenerations, staging, then one merge commit. Every halt instruction must name `git merge --abort` as the wholesale escape path; Git exposes that operation for an in-progress merge, and `--no-commit --no-ff` is what preserves the abortable boundary before any damaging merge commit exists. [`.claude/skills/admin-fetchmerge/SKILL.md` - Step 2.2]

Claude's residual lockfile question also has a grounded answer for this issue: strict-with-report. Both lockfiles are tracked upstream and both are in the operator-settled enumerated set, so the update regenerates both from the resolved manifest even if one was absent locally before the merge. [`bun.lock`] [`package-lock.json`] [`package.json`] A consumer policy that permanently removes one upstream-tracked lockfile would change the enumerated ownership contract and belongs in a separate decision, not an inferred branch in this resolver.

#### Round-2 conclusion

The synthesis-ready rule is now narrower and clearer: use three-way change detection everywhere it is available, but let explicit ownership policy decide whether a local-only change is preserved or halted. This accepts Claude's correction without allowing local framework-contract drift to pass silently. The remaining mechanics are aligned: one pre-commit transaction, calculate-before-write atomicity, provenance-resolved tsconfigs, dual lockfile regeneration, a typed protected-root summary, and focused fixtures including consumer identity, framework-script drift, `git merge --abort`, deliberate pre-merge lockfile absence, and a second update with zero repair.

## Addendum Log

- 2026-07-13: Scaffold created at issue import.
- 2026-07-13: Codex wrote the initial independent planning position from the sharpened planning brief and live merge, ownership, documentation, and verification surfaces.
- 2026-07-13: Codex wrote rebuttal round 1 against Claude's independent planning position, accepting per-file treatment classes and explicit consumer-identity handling while retaining a pre-commit transaction and dual-lockfile regeneration.
- 2026-07-13: Codex wrote rebuttal round 2 against Claude's rebuttal, adopting a complete three-way change matrix while retaining explicit ownership policy for framework contract leaves, provenance-resolving the protected tsconfigs, and settling abort and lockfile-deletion behavior.
