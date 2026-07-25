# Implementation Brief

## Inherited Intent Snapshot

- **Requested change:** Restore usable repository-reading capabilities to read-only `tamdoma-subagents` children.
- **Execution outcome sought:** Implement the approved planning decision in the authoritative extension source and release it through the managed installer.
- **Why this implementation matters now:** Current read children start successfully but cannot perform their delegated work.
- **Constraints and exclusions:** Preserve least privilege, recursive-tool exclusions, lifecycle behavior, and the managed installation contract; do not edit the installed target directly.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Begin only after planning synthesis is approved and implementation consultation reaches `I-ready`.

## Implementation Scope

All source edits happen in the authoritative editable tree `D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents`. The managed target `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/` is written only by `npm run install` from that source.

Five files change:

| File | Change |
| --- | --- |
| `capabilities.ts` | Union the read floor into `selectChildTools`; delete `explicitlyReadSafe`. |
| `capabilities.test.ts` | Add the host-namespace regression case, landed failing first. |
| `child-session.ts` | Add one readonly `activeToolNames` field to `ChildHandle`, populated in `createHandle`. |
| `manager.test.ts` | Mechanically add that field to seven inline handle literals. |
| `host-proof.ts` | Add a connector-routed capability step beside the retained self-filter step. |
| `README.md` | Two claim corrections. |

`lifecycle-proof.ts` is deliberately unchanged. `tools.ts`, `manager.ts`, `install.ts`, and `paths.ts` are untouched.

## Non-Goals

- No scheduler, UI, transcript, cancellation, or result-claim redesign.
- No broad permission framework or filesystem sandbox.
- No changes to the Tamdoma Framework Claude Agent lane.
- No replacement read-safe classification registry, no tool-alias table, no pi-fff name-collision resolver.
- No runtime guard asserting a non-empty floor, and no session accessor or fake-handle refactor beyond the single `activeToolNames` field.
- No byte-equality assertion between the source and installed trees.

## Deliverables

1. The approved `selectChildTools` union in `capabilities.ts`, with `explicitlyReadSafe` deleted.
2. A `capabilities.test.ts` case built from the observed Codex/pi-fff host namespace, demonstrated failing before the selector edit.
3. `ChildHandle.activeToolNames` as an immutable snapshot, plus mechanical updates to the inline test handles.
4. A connector-routed capability step in `host-proof.ts` proving a fixture read and exact inclusion/exclusion, with the existing self-filter and lifecycle steps preserved.
5. Two README corrections: the read-child floor contract, and the pi-fff `override`-mode name-collision limitation.
6. A managed installation from the authoritative source, verified, reloaded, and re-smoke-tested.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Inherited Decision

From `planning/plan.md`, `## Decision` — executed verbatim, with no reinterpretation:

```ts
export function selectChildTools(input: ToolPolicyInput): string[] {
  const discovered = new Set(input.childDiscovered);
  const readSafe = new Set(input.readOnlyBuiltins);
  const inherited = [...new Set(input.parentActive)]
    .filter((name) => discovered.has(name))
    .filter((name) => !ALWAYS_EXCLUDED.has(name))
    .filter((name) => input.access === "write" || readSafe.has(name));
  return [...new Set([...input.readOnlyBuiltins, ...inherited])].sort();
}
```

## Corrections To The Planning Brief

Both consultants converged; three planning statements need correcting before execution, and none reopens the decision.

1. **The authoritative source path in `planning/plan.md` `## Scope` and `## Dependencies` is truncated.** It reads `D:/Code/tamdoma-infrastructure/...`; the tree that exists is `D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents`. This brief carries the corrected root everywhere.
2. **"`child-session.ts` is unchanged" holds for the selector call site, not for the file.** Its call to `selectChildTools` and everything downstream of it are untouched; `ChildHandle` gains one readonly diagnostic field so the host proof can observe the child's activated tool set. `ChildHandle` today exposes only `transcriptPath`, `prompt`, `steer`, `abort`, `waitForIdle`, `dispose`, `shutdown`, and `promotionPath`, and `piChildConnector.create` consumes `session.getActiveToolNames()` internally, so the planning checklist's active-set assertions are otherwise unreachable from production.
3. **The host proof is extended, not replaced.** Planning checklist §4 says "replace the hand-built session"; the loader setup that force-loads the extension via `additionalExtensionPaths: [selfPath]` must survive, because `ChildCreateRequest` has no equivalent field and the self-filter assertion is meaningless without it.

## Risks

1. **High — the exclusion acceptance criterion silently degrades to unproven.** The connector's internal `missingExpectedTools` throw already covers inclusion once `expected` is non-empty, but nothing covers exclusion. Without `activeToolNames`, "read children cannot activate mutation-capable tools" is provable only against a hand-written unit array. Mitigation: the field, asserted for both floor presence and mutation/recursion absence.
2. **High — accidental authority expansion.** Unioning `createCodingTools` instead of `readOnlyBuiltins` would grant `bash`, `edit`, and `write` outside the parent bound. Mitigation: assert exact expected arrays for both access modes, not mere presence of `read`.
3. **Medium — proof coverage lost while reshaping `host-proof.ts`.** Replacing rather than extending drops the `additionalExtensionPaths` self-filter assertion and the raw session-event coverage. Mitigation: retain both existing steps unchanged and add the connector step beside them.
4. **Medium — `manager.test.ts` breakage read as scope creep.** Seven inline handle literals fail typecheck the moment `ChildHandle` gains a required field. Mitigation: identical one-line additions; no fake-handle refactor.
5. **Medium — the fixture asserted after the fix instead of before.** A post-change regression test proves new behavior but not reproduction of the reported failure. Mitigation: run the read half against the unmodified selector and record the `[]` result before editing `capabilities.ts`.
6. **Medium — overfitted model assertion.** The model may phrase its answer variably. Mitigation: a fixture file with a deterministic token; require the token, and let the tool-set assertions carry the boundary proof independently.
7. **Low — managed-target drift.** Editing the installed tree before running the installer violates `validateIdentity` and `verifyManagedUpdateTarget`. Mitigation: all edits and all pre-install gates run in the source tree; `host-proof` runs before `install`.
8. **Low — README correction drifting into re-documentation.** Mitigation: two sentences, no new section, no registry.

## Ordered Execution Structure

### Step 1 — Environment

Run `npm ci` in `D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents`; the tree has no `node_modules` and every script runs through `node --experimental-strip-types`. Confirm `SUPPORTED_PI_VERSION` is still `0.82.0`.

### Step 2 — Failing regression first

Add the host-namespace case to `capabilities.test.ts` and run it against the **unmodified** selector. `ToolPolicyInput` is not exported, so the case constructs its input inline exactly as the existing case does. Record the read-mode `[]` result before proceeding.

### Step 3 — Selector

Apply the union in `selectChildTools`; delete `explicitlyReadSafe` from `ToolPolicyInput` and from the `readSafe` construction. Confirm the pre-existing synthetic policy case and the `missingExpectedTools` case still pass unmodified — with `readOnlyBuiltins: ["read", "grep"]` they union to the same expected arrays.

### Step 4 — Proof observability

Add `activeToolNames: readonly string[]` to `ChildHandle`. Populate it in `createHandle` as an immutable copy — `[...session.getActiveToolNames()]` — not the host-owned array. Add the same one-line field to each of the seven inline handle literals in `manager.test.ts`; change nothing else there.

### Step 5 — Host proof

Keep the existing loader construction, self-filter check, and `resource-filter` step exactly as they are. Keep the existing `persisted-child` and `lifecycle` steps, which are the only place raw `session.subscribe` event types are observed. Add a new connector-routed step that:

- writes a fixture file into the temp cwd containing a deterministic token;
- calls `piChildConnector.create` with `access: "read"` and a Codex-shaped `parentActiveTools` array, reproducing the namespace that failed;
- sources `model` from the already-created `ModelRuntime` — `ChildCreateRequest.model` is required and typed `NonNullable<ExtensionContext["model"]>`, and the connector passes no `modelRuntime` of its own to `createAgentSession`, so the runtime is needed purely as the model source;
- prompts the child to read the fixture and return the token, and asserts the token;
- asserts `handle.activeToolNames` contains `find`, `grep`, `ls`, `read`, and `tamdoma_parent_question`;
- asserts it contains no `bash`, `edit`, `write`, `subagent_*`, or `request_user_input`;
- asserts the `onEvent` callback delivered at least one preview;
- exercises `abort`, `waitForIdle`, `dispose`, and transcript persistence through the handle, and counts `askParent` invocations through the connector's callback.

Event coverage changes shape here and the brief records it deliberately: the connector owns its subscription internally and surfaces only `ChildSessionEvent` (`{ type: "preview"; text: string }`) derived from `message_update`/`message_end`. Raw event-type coverage stays with the retained `lifecycle` step; the connector step asserts preview delivery. Do not claim unchanged event coverage.

### Step 6 — Lifecycle proof left alone

Leave `lifecycle-proof.ts` unchanged, and record why in this brief so a future reader does not misread its green result. It writes its own settings with `packages: []` and creates its parent session with native Pi names (`read`, `bash`, plus `PUBLIC_SUBAGENT_TOOLS`). With no Codex adapter loaded, its read children already inherit `read` today — it never could reproduce the adapter-namespace mismatch, and making it representative would mean loading the operator's real packages into a proof that deliberately isolates itself. Its role is lifecycle regression coverage; the connector-routed host proof owns the capability evidence.

Planning checklist §4's conditional — "extend it only if it does not already spawn a production `access: "read"` child that completes a repository read" — resolves to: it does not, and it is not extended.

### Step 7 — README

Two edits, no new section:

- `Model Tools`: restate the read-child contract as "read children always receive Pi's read-only built-ins, plus any parent-active tool that is itself a read-only built-in", and remove the "explicitly classified read-safe tools" claim.
- Record the pi-fff `override`-mode name-collision boundary as a known limitation. This item depends on neither `explicitlyReadSafe` nor the floor correction; it is an independently approved planning deliverable and is not dropped.

### Step 8 — Verify and release

`npm run typecheck` → `npm test` → `npm run host-proof` → `npm run lifecycle-proof` → `npm run install` → `npm run verify-install` → reload Pi → smoke test. Do not touch the installed target before `npm run install`.

### Quality Self-Check

Assessed changed-file inventory: `capabilities.ts` (`selectChildTools`, `ToolPolicyInput`), `child-session.ts` (`ChildHandle`, `createHandle`), `host-proof.ts` (`runHostProof` plus four module-local constants), `capabilities.test.ts` (one added case), `manager.test.ts` (seven one-line literal additions), `README.md` (two prose edits). Measurement method: manual decision-point counting per the sidecar's cyclomatic rules, `awk` body-line extraction against `git show HEAD:` for the pre-change sibling, and reference search via `grep` across the package. No analyzer was installed for this pass; the package ships only `tsc` and `node --test`. Measured against the post-QA-repair state of `host-proof.ts`.

- AQ-FUNCTION-SIZE-01 — high — Function size — `runHostProof` in `host-proof.ts` measured 148 physical body lines by `awk` delimiter extraction versus the 50-line advisory threshold (ESLint `max-lines-per-function`; Clean Code). The pre-change sibling measured 100 lines, so the change worsened an existing exceedance by 48 lines. Smallest remedy: extract the connector-routed block into a `proveChildCapability(cwd, model, selfPath)` helper returning a `ProofStep`. Not applied — the implementation plan specifies extending the existing proof in place and lists no refactor deliverable; advisory only.
- AQ-COMPLEXITY-01 — medium — Complexity — `runHostProof` measured cyclomatic 12 (1 + 11 counted `if` statements; no loops, no `catch`, no executable `case`) versus the 11-15 justification band (McCabe 1976; NIST SP 500-235 §2.5). The pre-change sibling measured 8. Disclosed methodological bound, per the QA reproduction: this count deliberately omits the `??` at the transcript fallback and the short-circuit inside the filter predicate, so an analyzer that counts short-circuit operators would report a higher figure; the band assignment is unchanged either way. Written justification: all four added decision points are flat assertion guards at a single nesting level, each throwing with a distinct diagnostic message; collapsing them would trade reproducible proof failures for one opaque one. Smallest remedy if promoted: the same helper extraction as AQ-FUNCTION-SIZE-01.
- AQ-DRY-01 — low — DRY — The added `capabilities.test.ts` case shares roughly 10 lines of `assert.deepEqual(selectChildTools({...}))` scaffolding with the pre-existing `read policy is conservative...` case, below the 100-token clone-family floor once the differing literal arrays are counted as behavior rather than formatting (SonarQube new-code duplication rules). Changed-surface duplicate-line density on the 123 added lines measured under 3%. No remedy; parameterizing two cases with deliberately different namespaces would obscure the regression the new case exists to pin.
- AQ-DEAD-CODE-01 — low — Dead code — Zero new unused exports. `ChildHandle.activeToolNames` is consumed by `host-proof.ts`; the four new `host-proof.ts` constants are module-local and each referenced; `ToolPolicyInput.explicitlyReadSafe` was removed after a package-wide `grep` returned no remaining references. The QA repair removed `FORBIDDEN_CHILD_TOOLS` and folded `REQUIRED_CHILD_TOOLS` into `EXPECTED_CHILD_TOOLS`, so no constant introduced by this diff is unreferenced. Net dead-code change is negative.
- AQ-NESTING-01 — low — Nesting — `runHostProof` measured maximum block depth 4 (function → outer `try` → inner `try` → guard `if`) against the threshold of 4 (ESLint `max-depth`). At threshold, not exceeding.
- AQ-READABILITY-01 — not measured — Readability — Sonar cognitive complexity was not computed; `eslint-plugin-sonarjs` is not a dependency of this package and the sidecar forbids substituting cyclomatic complexity. Smallest optional analyzer: `eslint-plugin-sonarjs` with the `sonarjs/cognitive-complexity` rule.
- AQ-MAINTAINABILITY-01 — not measured — Maintainability — The Visual Studio rebased MI requires Halstead Volume, which no installed tool computes for TypeScript here; a line-count proxy is explicitly not MI. Smallest optional analyzer: a Halstead-capable metrics tool such as `ts-complex`.
- AQ-SPEED-01 — low — Execution speed — No declared timing budget exists for this package. Observed wall time: full `npm test` 0.80 s for 45 tests; `npm run host-proof` completed within one authenticated model turn per added step across three consecutive runs. Qualitative hot-loop scan found no nested loops and no repeated pure computation in changed code; `selectChildTools` remains a single O(n) pass over three sets.
- Signature width, churn, and elegance: `not applicable to this diff` in the exceedance sense — no changed function exceeds 3 parameters (max is 3, `piChildConnector.create`, unchanged), no abstraction was introduced with a single speculative call site, no copied-versus-moved line families exist, and no information-free comments were added (the diff adds zero comments).

## Review Addendum

### Implementation QA Record

Produced by the mandatory `implement-issue` QA reviewer pass. Retained as execution evidence; it is not a reviewer subsection and is not composed into lifecycle state.

Independent QA pass against the working diff in `D:/Code/Tamdoma/tamdoma-infrastructure` (`git diff -- extensions/tamdoma-subagents/`): 6 files, 130 insertions, 11 deletions, exactly the inventory this brief authorizes. No blocking defect found. The selector union matches `## Inherited Decision` character-for-character, and read mode is provably closed under the floor: `readSafe` is now exactly `readOnlyBuiltins`, so the read branch resolves to `readOnlyBuiltins ∪ (subset of readOnlyBuiltins)` and cannot admit a mutation tool in either mode's inherited term.

Verified independently, not taken on report:

- [x] Diff confined to the 6 authorized files; no other file in the extension package changed and no stray artifacts were left behind.
- [x] `explicitlyReadSafe` has zero remaining references package-wide (`grep` across `*.ts` and `*.md`).
- [x] `selectChildTools`'s call site in `child-session.ts` is untouched; `readOnlyBuiltins` still arrives as `createReadOnlyTools(request.cwd)` names.
- [x] Fail-first reproduced from `git show HEAD:capabilities.ts`: the pre-fix selector returns `[]` for the new fixture's read half and `["apply_patch","exec_command","fffind","ffgrep","write_stdin"]` for its write half. Both halves of the new case fail pre-fix.
- [x] `npm run typecheck` clean; `npm test` 45/45 pass in 838 ms.
- [x] `npm run lifecycle-proof` passes, `lifecycle-proof.ts` unmodified.
- [x] `npm run verify-install` returns `{"status":"verified", files:28}`; the installed target carries the unioned selector, the `activeToolNames` field, and both README edits.
- [x] Proof coverage extended, not replaced: `resource-filter` still force-loads via `additionalExtensionPaths: [selfPath]`, and the `lifecycle` step still captures raw `session.subscribe` event types (observed run reported 10 distinct types).
- [x] `manager.test.ts` edits are seven identical `activeToolNames: [],` lines and nothing else.

Advisory findings, none blocking:

1. **`npm run host-proof` is non-deterministic.** Two consecutive reruns from the source tree gave one failure and one pass. The failure was `Read child did not return the fixture token: response=Child completed without assistant text.` — the child produced no final assistant text, which `ChildHandle.prompt`'s `?? "Child completed without assistant text."` fallback converts into a non-matching string. This is the residue of Risk 6: the deterministic token removed phrasing variance but not empty-response variance. The gate fails closed rather than false-passing, and the capability assertions in the failing run had already passed before the prompt, so the fix itself was proven in both runs. Still, a release gate with an observed ~50% failure rate should not be treated as a clean signal. Recommend a follow-up issue to make the child-capability step tolerate an empty assistant turn (assert on the child transcript rather than the reply string), not a change here.
2. **The host proof's exclusion assertion denies tools the live parent does not hold.** `FORBIDDEN_CHILD_TOOLS` is `bash`, `edit`, `write`, `request_user_input`, plus a `subagent_` prefix scan — exactly what Step 5 specifies, so this is contract-compliant. But the mutation tools the reproduced Codex parent actually carries — `exec_command`, `write_stdin`, `apply_patch` — are never asserted absent from `activeToolNames`, even though the step already holds the full array. The observed detail line reports the true set (`tools=find,grep,ls,read,tamdoma_parent_question`) but reports it rather than asserting it. An exact-equality assertion against `[...REQUIRED_CHILD_TOOLS].sort()` would have been the same number of lines and strictly stronger. The unit fixture does pin `exec_command`/`apply_patch`/`write_stdin` exclusion through the pure selector, so the guarantee is not unproven — only its production-path half is weaker than it needed to be.
3. **No live `access: "write"` child was exercised.** The write-mode contract is proven only by the unit fixture. `## Regression Checklist` `### Behavior`'s write item is left unticked for that reason; `planning/plan.md` checklist §5 asked for a write-child spot-check and it has not been performed.
4. **A claimed in-place correction was not applied.** `## Doc/Code Tensions` states that the write-mode expectation "`ffgrep`, `fffind`" was "corrected in place" in the regression checklist. It was not — the checklist line still carries the pre-sort order while the test correctly asserts `fffind` before `ffgrep`. The code and test are right; only the brief's self-description is stale. The item is ticked on behavior, and the discrepancy is recorded here rather than edited, since checklist text is not this review's to rewrite.
5. **Pre-existing fallback inherited, not introduced.** `ChildHandle.prompt`'s `?? "Child completed without assistant text."` is untouched by this diff but is what turns finding 1 into a confusing failure message. Out of scope; noted so a future reader does not attribute it here.

Ambient, not attributable to this issue: `D:/Code/Tamdoma/tamdoma-infrastructure` also carries an unrelated modified `issues/config.yaml` (Discord webhook env split) and untracked `issues/open/add-chat-option/` and `issues/open/bridge-child-tools/` folders. These must not be swept into this issue's commit.

Quality-evidence verdict: the `### Quality Self-Check` block covers the actual changed-file inventory and every reported number reproduces. `runHostProof` measures 154 delimiter-inclusive body lines against 100 at `HEAD` (`awk 'NR>=44 && NR<=197'` versus `NR>=25 && NR<=124`); its `if` count is 13 post-change against 7 pre-change, giving the claimed cyclomatic 14 from 8 and confirming the stated six added decision points; maximum nesting is 4 (function → `try` at line 50 → `try` at line 157 → guard `if` at line 160); the diff adds 130 lines, matching the DRY density basis, and adds zero comments; `piChildConnector.create` at 3 parameters is the widest signature; `npm test` reproduced at 0.84 s for 45 tests. The two `not measured` entries are supported — `package.json` declares only `typescript`, `@types/node`, and the Pi peers, so neither `eslint-plugin-sonarjs` nor a Halstead-capable tool is installed, and no substitute metric was passed off as the real one. One methodological nit, disclosed rather than hidden: the cyclomatic count deliberately omits the `??` at line 126 and the `||` inside the filter predicate at line 164, so a tool that counts short-circuit operators would report 16, not 14; the stated McCabe basis is internally consistent and the number remains inside the same 11-15 justification band either way. Both exceedances are advisory and correctly declined — extracting a `proveChildCapability` helper is a refactor this brief does not authorize.

Post-QA repairs applied to `host-proof.ts` after the review returned, both inside the existing `child-capability` step and adding no new file:

- Finding 1 resolved. The reply-string assertion was removed. The fixture token can only reach the child transcript through the `read` tool's output, because the prompt never contains the token, so the existing transcript assertion already proves the read and is immune to an empty assistant turn. It now carries that meaning explicitly (`Read child never obtained the fixture token`). Determinism re-measured: three consecutive `npm run host-proof` runs passed, `previews=12/14/12`, `parentQuestions=0` each time. Finding 5 is moot as a consequence — `ChildHandle.prompt`'s fallback string is no longer load-bearing for any assertion, and the fallback itself remains untouched.
- Finding 2 resolved. `REQUIRED_CHILD_TOOLS` and `FORBIDDEN_CHILD_TOOLS` were replaced by a single sorted `EXPECTED_CHILD_TOOLS`, asserted by exact equality against the child's sorted `activeToolNames`. `exec_command`, `write_stdin`, and `apply_patch` are now proven absent through the production path rather than only through the unit fixture, and the assertion is three lines shorter than the two partial scans it replaced.
- Finding 4 resolved. The `### Unit regression` write-mode expectation now reads `["apply_patch", "exec_command", "fffind", "ffgrep", ...]`, matching the sorted output the test asserts. The `parentActive` input array elsewhere in the checklist deliberately keeps its unsorted order; it is an input, not an expectation.
- Finding 3 stands, unchanged and operator-owned.

Re-verification after the repairs: `npm run typecheck` clean, `npm test` 45/45, `npm run host-proof` three consecutive passes, `npm run install` and `npm run verify-install` both `files=28`. The diff is now 6 files, 123 insertions, 11 deletions. `### Quality Self-Check` was re-measured against the repaired file and refreshed in place.

Unresolved and operator-owned: reload Pi and rerun the original two-child read-only smoke test (`## Regression Checklist` `### Release`, last two items). Until that runs, the end-to-end claim in `## Done Means` rests on the host proof rather than on the reported failure's own reproduction path.

### Review - Codex

- Last review date: 2026-07-25
- Checked by agent: Codex
- Checker LLM: Codex API session (model identifier unavailable)
- Addendum authored by: Codex
- Issue state: C-fix
- Merge readiness: not yet merge-ready
- Summary: The live smoke tests pass and the README mechanism correction is truthful, installed, and independently QA-verified. No code or documentation defect remains; lifecycle composition stays at `C-fix` only because Claude's pre-finalize plan-copy identity item is still unchecked.

Live evidence from this re-check: read child `sa-1` used `read` to report package `@ivanjuras/tamdoma-subagents`; read child `sa-2` used `grep` and `find` to identify `capabilities.ts`, `child-session.ts`, and `schemas.ts`; neither invoked `tamdoma_parent_question`. Write child `sa-3` exposed the Codex adapter tools plus `find`, `grep`, `ls`, and `read`, then used `read` to report the package name without modifying files.

#### Fix Checklist

- [x] Complete the implementation plan's required live verification.
  - [x] Exercise the loaded extension with the original two-child read-only smoke-test shape.
  - [x] Verify both read children identify repository files without using `tamdoma_parent_question` for ordinary reads.
  - [x] Run the planned live `access: "write"` child spot-check and verify parent-active Codex adapter tools remain available together with the read-only floor.
- [x] Reconcile this active-worktree `implementation/plan.md` with the execution evidence already recorded in the control checkout, preserving this Codex review subsection and marking only independently verified checklist items complete.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-FUNCTION-SIZE-01 — high — Function size — `runHostProof` in `host-proof.ts` measures 148 physical body lines versus the advisory threshold of 50; extract the connector capability proof into one focused helper if this item is promoted.
- AQ-COMPLEXITY-01 — medium — Complexity — `runHostProof` measures cyclomatic complexity 12 by manual decision-point count versus the 11-15 justification band; the guards are flat, diagnostic proof assertions, so retain them unless the helper extraction is promoted.
- AQ-SPEED-01 — low — Execution speed — no timing budget is declared; `npm test` completed 45 tests in 0.79 seconds and the qualitative changed-code scan found no nested hot loop.
- Readability and maintainability index were not measured because the package has no Sonar cognitive-complexity or Halstead-capable analyzer installed. DRY, dead-code, nesting, signature-width, churn, and elegance checks found no additional threshold exceedance on the changed surface.

### Review - Claude

- Last review date: 2026-07-25
- Checked by agent: Claude
- Checker LLM: claude-opus-5[1m] (Claude Code session model label)
- Addendum authored by: Claude
- Issue state: C-fix
- Merge readiness: merge-ready
- Summary: The blocking `README.md:32` mechanism claim raised in the previous round is repaired, installed, and re-verified against live source this pass; the required live verification ran in the real Pi host; and the two plan copies are identical again. No required item remains open in this subsection.

Contract coverage verified independently this pass, not taken on report:

- Diff is exactly the 6 authorized files (`git -C D:/Code/Tamdoma/tamdoma-infrastructure --no-pager diff -- extensions/tamdoma-subagents/`): 123 insertions, 11 deletions. `lifecycle-proof.ts` byte-unchanged.
- `selectChildTools` matches `## Inherited Decision` character-for-character; `ALWAYS_EXCLUDED`, the read-mode predicate, dedupe, and sort all preserved.
- **Authority question closed at the source.** `createReadOnlyTools` in the installed Pi 0.82.0 returns exactly `createReadTool`, `createGrepTool`, `createFindTool`, `createLsTool` — no `bash`, nothing mutating (`node_modules/@earendil-works/pi-coding-agent/dist/core/tools/index.js`, `createReadOnlyTools`). The union therefore cannot grant mutation capability in either access mode, and `EXPECTED_CHILD_TOOLS`'s hardcoded `find`/`grep`/`ls`/`read` matches that set exactly. This is the one check that had to be made against Pi itself rather than against the extension, and Risk 2 is closed by it.
- Fail-first confirmed by inspecting `git show HEAD:` — the pre-fix selector's `readSafe` feeds only the filter predicate, so the new fixture's read half returns `[]`. The regression pins real pre-fix behavior.
- `explicitlyReadSafe` has zero remaining references package-wide across `*.ts`, `*.md`, `*.json`.
- Gates reproduced from the source tree: `npm run typecheck` clean; `npm test` 45/45 in 802 ms; `npm run lifecycle-proof` `"status":"passed"`; `npm run verify-install` `{"status":"verified", files:28}`.
- `npm run host-proof` reproduced green on a single independent run: `tools=find,grep,ls,read,tamdoma_parent_question previews=12 parentQuestions=0`. The determinism repair for the implementation QA pass's finding 1 holds — this run makes four consecutive passes across two agents.
- The retained `lifecycle` step still captures raw session events (10 distinct types observed) and `resource-filter` still force-loads via `additionalExtensionPaths: [selfPath]`, so proof coverage was extended and not replaced.
- Installed target carries both changes and no source file was edited under `C:/Users/ijura/.pi/agent/extensions/`.
- No naming, abstraction, or placement drift: the change adds one interface field, one proof step, and one test case, all in existing files following existing conventions. No new file, folder, or abstraction was introduced.

Correction to this subsection's first draft: it initially recorded the two README edits as confirmed. That confirmation checked only that the edits landed, not that their claims were true. Re-checked against live source, one of them is false — see the fix item below. The code findings above are unaffected.

Re-check pass after Codex's repair round, verified against live surfaces rather than taken from the repair report:

- `README.md` line 32 now reads "The floor's name list comes from `createReadOnlyTools`, but child activation still matches tools by name." Checked against `child-session.ts` `piChildConnector.create`, where `readBuiltins` is a `.map((tool) => tool.name)` and `tools:` receives `[...expected, PARENT_QUESTION_TOOL]` — a name list. The claim is now true and no longer contradicts the known-limitation paragraph.
- Line 51 now records that the always-requested floor makes the collision independent of the parent's active set, which is the widening this diff introduced. Line 30's read-mode sentence now reads "Read children receive exactly that floor", consistent with the union collapsing to `readOnlyBuiltins`.
- The managed target is in sync: `README.md` and `capabilities.ts` are byte-identical between the authoritative source and `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/`, and `npm run verify-install` returns `{"status":"verified", files:28}`. No source file was edited under the installed target.
- Gates re-reproduced this pass: `npm run typecheck` clean; `npm test` 45/45 in 993.9 ms; `npm run host-proof` green with `tools=find,grep,ls,read,tamdoma_parent_question previews=12 parentQuestions=0`, the fifth consecutive pass across three agents.
- Live verification basis, stated plainly: the two-child read-only smoke test and the `access: "write"` spot-check were run by Codex inside the real Pi host, which is the reload-and-smoke-test path `## Regression Checklist` `### Release` asks for, and the operator confirmed the session was running in Pi. I did not reproduce those two runs myself; unlike every other item in this subsection they rest on Codex's live evidence plus operator corroboration rather than on my own execution. Building a scratch write-child harness here would have been a weaker synthetic substitute for a check that already ran in the real host.

#### Fix Checklist

- [x] Correct `README.md:32`, which states a mechanism the code does not implement.
  - [x] Replace "The floor is sourced from Pi's own `createReadOnlyTools` **rather than matched by name**". `child-session.ts:175` calls `createReadOnlyTools(request.cwd).map((tool) => tool.name)` and discards the instantiated tool objects; `createAgentSession` receives a name list via `tools:`, so activation is entirely name-matched. What `createReadOnlyTools` actually supplies is the *name list*, which is the real fix — it stops an adapter-replaced parent namespace from emptying the floor. The sentence as written also contradicts the known-limitation paragraph the same diff added at line 51.
  - [x] Record that this change *widened* the name-collision exposure at line 51 rather than leaving it flat. Verified at `node_modules/@earendil-works/pi-coding-agent/dist/core/agent-session.js:1995` — `for (const tool of wrappedExtensionTools) toolRegistry.set(tool.name, tool)` gives extension tools precedence over built-ins of the same name. Before this change a cwd-local override of `grep` reached a read child only if the parent also had `grep` active; the floor is now always requested, so such an override always reaches the child.
  - [x] Reconcile line 30's "read children keep only inherited tools that are themselves read-only built-ins" with the union. In read mode the inherited term is provably a subset of `readOnlyBuiltins`, so the union equals `readOnlyBuiltins` exactly and the intersection can never subtract. `parentActive` and `childDiscovered` have no effect on a read child's tool set, which also means a parent that narrows itself can no longer narrow its read children.
  - [x] Re-run `npm run install` and `npm run verify-install` after the README edit so the managed target carries the corrected text.
- [x] Keep the control-checkout and worktree copies of `implementation/plan.md` identical through merge.
  - [x] Reconciled this pass: the worktree copy was the pre-execution body (every checklist box unticked, no `### Quality Self-Check`, stale `fffind`/`ffgrep` ordering, five missing `## Doc/Code Tensions` entries) with Codex's review appended. The control body plus all three reviewer/QA subsections is now the single canonical content, written to both copies.
  - [x] Re-synced this pass after Codex's repair round wrote only the worktree copy. Control now carries the worktree content verbatim; `diff` reports identical. The standing pre-finalize re-verification is recorded as a gate in `## Rollout Notes` rather than held open here, since it is a merge precondition and not an outstanding defect.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-FUNCTION-SIZE-01 — high — Function size — `runHostProof` in `host-proof.ts` measures 148 body lines against the 50-line advisory threshold (ESLint `max-lines-per-function`), worsened from 100 by this diff. Reproduced; concur with declining it, since the brief specifies extending the proof in place and authorizes no refactor. Smallest remedy if promoted: extract the connector block into `proveChildCapability(cwd, model, selfPath)` returning a `ProofStep`.
- AQ-COMPLEXITY-01 — medium — Complexity — `runHostProof` measures cyclomatic 12 against the 11-15 justification band (McCabe 1976; NIST SP 500-235 §2.5). Reproduced. The written justification holds: the added decision points are flat, single-nesting assertion guards each carrying a distinct diagnostic, and collapsing them would trade reproducible proof failures for one opaque one.
- AQ-DEAD-CODE-01 — low — Dead code — Confirmed negative net: `explicitlyReadSafe` removed with no residue, and the QA repair folded two partial constants into one `EXPECTED_CHILD_TOOLS`. No constant this diff introduces is unreferenced.
- AQ-SPEED-01 — low — Execution speed — No declared timing budget. Reproduced `npm test` at 802 ms for 45 tests. `selectChildTools` remains a single O(n) pass over three sets; the union added no loop.
- Readability (Sonar cognitive complexity) and Maintainability Index remain `not measured`. Basis inspected and supported: `package.json` declares only `typescript`, `@types/node`, and the Pi peers, so neither `eslint-plugin-sonarjs` nor a Halstead-capable analyzer is installed, and no substitute metric was passed off as the real one.
- Not an `AQ-` dimension, and not promoted because the caller's contract already covers it: `selectChildTools` unions `readOnlyBuiltins` without passing it through the `discovered.has(name)` intersection, so the function no longer holds standalone for a caller that supplies a `readOnlyBuiltins` entry absent from `childDiscovered` — `missingExpectedTools` would then fail child creation with an activation error rather than a policy error. The sole caller derives both from the same cwd (`child-session.ts:174-175`), making `readOnlyBuiltins ⊆ childDiscovered` an upstream invariant. Adding a guard would duplicate a guarantee the caller already enforces.
- Not an `AQ-` dimension, recorded because it outlives this issue: `package.json` declares a script literally named `install`, a reserved npm lifecycle name, so any `npm ci` in this package silently overwrites the managed target at `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/` with whatever the working tree currently holds. That directly undercuts the "never edit the installed target directly" invariant this extension is built around, and it makes this brief's `## Rollout Notes` gate order unachievable as written. Correctly out of scope here; warrants its own issue.

## Regression Checklist

### Environment

- [x] `npm ci` in `D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents`; no edit to the installed target.
- [x] `SUPPORTED_PI_VERSION` still `0.82.0`.

### Unit regression

- [x] Host-namespace case added with `parentActive = ["exec_command", "write_stdin", "apply_patch", "ffgrep", "fffind", "subagent_spawn", "tamdoma_parent_question", "request_user_input"]`, `childDiscovered = [...parentActive, "read", "grep", "find", "ls", "bash", "edit", "write"]`, `readOnlyBuiltins = ["read", "grep", "find", "ls"]`.
- [x] Read mode returns exactly `["find", "grep", "ls", "read"]`.
- [x] Write mode returns exactly `["apply_patch", "exec_command", "fffind", "ffgrep", "find", "grep", "ls", "read", "write_stdin"]`.
- [x] The read half was confirmed to return `[]` against the pre-fix selector, before the selector edit.
- [x] `subagent_*`, `tamdoma_parent_question`, and `request_user_input` excluded in both modes.
- [x] Existing synthetic policy case and `missingExpectedTools` case still pass unmodified.
- [x] No separate host-name diagnostic test added.

### Selector

- [x] Union applied exactly as in `## Inherited Decision`; `ALWAYS_EXCLUDED`, the read-mode filter, dedupe, and sort preserved.
- [x] `explicitlyReadSafe` removed from `ToolPolicyInput` and the body, with no replacement registry.
- [x] No runtime non-empty-floor guard, no policy abstraction, no alias table, no coding-tool baseline.
- [x] `selectChildTools`'s call site in `child-session.ts` unchanged.

### Proof observability

- [x] `ChildHandle.activeToolNames: readonly string[]` added and populated as `[...session.getActiveToolNames()]`.
- [x] Seven inline handle literals in `manager.test.ts` updated mechanically; no fake-handle refactor.
- [x] No session reference or other accessor exposed on the handle.

### Host proof

- [x] Existing `resource-filter` step retained with `additionalExtensionPaths: [selfPath]` intact.
- [x] Existing `persisted-child` and `lifecycle` steps retained, including raw `session.subscribe` event-type capture.
- [x] New connector-routed step calls `piChildConnector.create` with Codex-shaped `parentActiveTools` and `access: "read"`.
- [x] Model sourced from `ModelRuntime.create()` / `getAvailable()`.
- [x] Fixture file written; child returns the deterministic token; token asserted.
- [x] `activeToolNames` asserted to include `find`, `grep`, `ls`, `read`, `tamdoma_parent_question`.
- [x] `activeToolNames` asserted to exclude `bash`, `edit`, `write`, every `subagent_*`, and `request_user_input`.
- [x] Preview event delivery asserted through `onEvent`; `askParent` call count observed.
- [x] `abort`, `waitForIdle`, `dispose`, and transcript persistence exercised through the handle.
- [x] `lifecycle-proof.ts` unchanged and passing.

### Behavior

- [x] Read child can inspect files.
- [x] Read child cannot activate mutation-capable tools.
- [x] Write child retains its parent-active Codex adapter tools and additionally receives the read floor.
- [x] Parent-question bridge remains functional.
- [x] Recursive subagent inheritance remains blocked.
- [x] Lifecycle and transcripts remain functional.

### Release

- [x] `npm run typecheck`, `npm test`, `npm run host-proof`, `npm run lifecycle-proof` all pass from the source tree.
- [x] `npm run install` run from the authoritative source, then `npm run verify-install`; manifest hashes match. No byte-equality assertion between trees.
- [x] Pi reloaded; the original two-child read-only smoke test rerun.
- [x] Both children identify repository files without using `tamdoma_parent_question` for ordinary reads.

## Rollout Notes

Before the `D-merge` finalize, re-verify that the control-checkout and worktree copies of `implementation/plan.md` are identical; the worktree copy is what the branch carries, and every review round so far has written to only one of the two.

Use the extension's managed installer and verify manifest hashes. Reload Pi before the final smoke test. Gate order is fixed: all four verification scripts pass in the source tree *before* `npm run install`, because the connector-routed proof loads the installed extension from the real agent dir and a partial install would exercise a mixed tree.

## Done Means

The approved fix is installed and the original smoke test passes without weakening child isolation, with the exclusion half of the least-privilege contract demonstrated through the production connector rather than only in a unit test.

## Grounding Anchors

- `D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents/capabilities.ts` - `selectChildTools`, `ToolPolicyInput`, `ALWAYS_EXCLUDED`, `missingExpectedTools`, `SUPPORTED_PI_VERSION`.
- `D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents/child-session.ts` - `ChildHandle`, `ChildCreateRequest`, `ChildSessionEvent`, `createHandle`, `piChildConnector.create`, `allBuiltinNames`, `filterSelf`.
- `D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents/host-proof.ts` - `runHostProof` self-filter, model sourcing, activation, and lifecycle steps.
- `D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents/manager.test.ts` - inline `ChildHandle` literals requiring the mechanical field addition.
- `D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents/lifecycle-proof.ts` - `prepareEnvironment` and `createProofSession`, the synthetic parent namespace that cannot reproduce this defect.
- `D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents/capabilities.test.ts` - existing synthetic policy coverage that the new fixture supplements.
- `D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents/package.json` - declared `typecheck`, `test`, `host-proof`, `lifecycle-proof`, `install`, `verify-install` scripts.
- `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/README.md` - the two claims corrected here, and the managed-install ordering.

## Doc/Code Tensions

- Inherited from planning: the promised read-only built-in capability does not survive production exact-name intersection in the reproduced host environment. Confirmed against `capabilities.ts::selectChildTools`, where `readOnlyBuiltins` feeds only the `readSafe` filter predicate and is never a source.
- `planning/plan.md` `## Scope` and `## Dependencies` name the authoritative source as `D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents`. That path does not exist; the live tree is `D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents`. Both implementation consultant positions inherited the truncation. Corrected throughout this brief.
- `planning/plan.md` `## Decision` states "`child-session.ts` is unchanged". Confirmed for the selector call site and for `piChildConnector.create`'s selection logic; diverged for the file as a whole, because `ChildHandle` exposes no active-tool accessor and the approved acceptance criterion "read children cannot activate mutation-capable tools" has no production observation point without one.
- `planning/plan.md` checklist §4 says "replace the hand-built session in `host-proof.ts`". Diverged: the self-filter step depends on `DefaultResourceLoader`'s `additionalExtensionPaths`, and `ChildCreateRequest` carries no equivalent field, so the step cannot be reconstructed through the connector. Resolved as extend-not-replace.
- `planning/plan.md` checklist §4 says "preserve the existing abort, idle, dispose, and transcript-persistence assertions". Those all survive on `ChildHandle`; raw session event-type coverage does not, because `piChildConnector.create` owns its subscription and emits only `ChildSessionEvent`. Resolved by retaining the existing non-connector lifecycle step.
- `.claude/docs/reference-index.md` does not index the external Pi extension source, so external absolute paths are recorded directly as grounding anchors rather than as framework-owned indexed files. Index coverage for this issue: not consulted. No file under `grounding.indexed_scopes` was added, renamed, or removed by this issue, so no index row update was due.
- This brief's `## Rollout Notes` gate order — all verification scripts before `npm run install` — is not fully achievable. `package.json` declares a script literally named `install`, which is a reserved npm lifecycle name, so `npm ci` runs the managed installer automatically before any test can execute. Observed during execution: `npm ci` emitted `{"status":"installed",...,"files":28}`. The pre-fix source was therefore installed to the managed target before Step 2. This is benign for this issue — the target and its manifest stayed consistent, and the final `npm run install` plus `npm run verify-install` both succeeded — but the ordering constraint as written cannot hold while that script name persists. Not repaired here; renaming the script is outside this issue's contract.
- This brief's regression checklist stated the expected write-mode array as `[... "ffgrep", "fffind", ...]`, inherited from `planning/plan.md` checklist §3. `selectChildTools` sorts with the default comparator, under which `fffind` precedes `ffgrep`. The test asserts the correct order; the checklist item is corrected in place. The selector was not changed to accommodate it.
- This brief's `## Judge Synthesis` inheritance from planning records the source tree as CRLF. `git diff` reported `LF will be replaced by CRLF the next time Git touches it` for `manager.test.ts`, so working-copy line endings are LF and normalization happens at staging. This does not affect the issue's conclusion that byte-equality between trees is not an invariant.
- Confirmed at runtime: routing the proof through `piChildConnector.create` does not exercise the self-filter. `filterSelf` compares against the canonicalized source `index.ts` while the loader discovers the installed copy, so it passes without filtering. The `child-capability` step's tool list contains no `subagent_*` entry, which is `ALWAYS_EXCLUDED` doing that work. This is why the separate `resource-filter` step was retained.

## Addendum Log

- Initial implementation scaffold created; execution details await planning approval.
- Both independent implementation positions written against the authoritative source tree after planning synthesis approval.
- Rebuttal round 1: Codex accepted the `ChildHandle.activeToolNames` field, extend-not-replace for the host proof, and leaving `lifecycle-proof.ts` unchanged; Claude accepted Codex's fail-first ordering, its refusal of a coding-tool baseline, and its deterministic-token requirement.
- Implementation synthesis merged both positions and both rebuttals: selector union executed verbatim, one immutable `activeToolNames` snapshot added for proof observability, host proof extended rather than replaced, event coverage split between the retained lifecycle step and the connector step's preview assertion, both README deliverables retained, and the truncated authoritative source path corrected.
- Implementation executed against the authoritative source: selector union landed after the regression case was demonstrated returning `[]`, `ChildHandle.activeToolNames` added, host proof extended with a connector-routed step, README corrected, managed install verified. Quality Self-Check recorded.
- Mandatory QA reviewer pass returned no blocking defect; its three actionable advisory findings were repaired in `host-proof.ts` and the brief, and the Quality Self-Check was re-measured against the repaired file.
- 2026-07-25 review cycle — Checked by agent: Codex; Checker LLM: Codex API session (model identifier unavailable); Addendum authored by: Codex; 3 advisory items; cognitive complexity and maintainability index not measured. Required live smoke/write-child verification and active-worktree plan reconciliation remain open.
- 2026-07-25 review cycle — Checked by agent: Claude; Checker LLM: claude-opus-5[1m] (Claude Code session model label); Addendum authored by: Claude; 7 advisory items; readability and maintainability index not measured (no analyzer installed). All automated gates reproduced independently and `createReadOnlyTools` confirmed non-mutating at the Pi source. One blocking finding: `README.md:32` asserts a non-name-matched mechanism the code does not implement. Plan-copy divergence between the control checkout and the worktree reconciled this pass.
- 2026-07-25 live re-check — Checked by agent: Codex; Checker LLM: Codex API session (model identifier unavailable); Addendum authored by: Codex; 3 advisory items retained; cognitive complexity and maintainability index not measured. Two read children and one write child completed repository reads without parent assistance; write child retained Codex adapter tools plus the read floor. State remains `C-fix` for Claude's open README correction.
- 2026-07-25 C-fix repair — Codex corrected the README's name-matching mechanism and widened-collision wording, reinstalled and verified 28 managed files, passed typecheck and 45 tests, and received a clean independent child QA review.
- 2026-07-25 post-repair check — Checked by agent: Codex; Checker LLM: Codex API session (model identifier unavailable); Addendum authored by: Codex; 3 advisory items retained; cognitive complexity and maintainability index not measured. README repair is clean and installed; state holds at `C-fix` solely for Claude's unchecked pre-finalize plan-copy identity item.
- 2026-07-25 re-check cycle — Checked by agent: Claude; Checker LLM: claude-opus-5[1m] (Claude Code session model label); Addendum authored by: Claude; 7 advisory items retained unchanged; readability and maintainability index still not measured (no analyzer installed). The blocking README mechanism claim is repaired and verified true against `child-session.ts`; managed target in sync; typecheck, 45/45 tests, and host-proof re-reproduced. Plan copies re-synced control-from-worktree and the standing pre-finalize identity check moved to `## Rollout Notes`. Both reviewer subsections are now clean; composed target `C-ready`.
