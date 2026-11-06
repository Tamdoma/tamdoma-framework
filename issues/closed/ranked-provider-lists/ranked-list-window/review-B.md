# Review B: ranked-list-window

Date: 2026-11-04. Phase: initial `check.review`. Verdict: **fix**.

Base: `eb9831cc7341fa614f788c49a42f1964451fbd06`.
Reviewed head: `ca4b77444bc610f93163a2bfd0f8c8d07f2514ff`.
The worktree is clean. This review is independent of A's current review. No code, tests or locked artifacts were edited, and no commit was made.

## Fixes

### F1: Preserve list identity instead of merging and sorting separate provider lists

Location: `.claude/skills/_shared/libraries/ranked-list.ts:43-61`.

The locator flattens every provider-bearing `<ol>`, sorts its items by printed rank, then merges consecutive ranks. Two separate provider lists therefore count as one, including when their displayed order is reversed. Assembly accepts both examples below as `ASSEMBLY_OK`:

```markdown
3. Client Co leads.

## Later picks

4. Delta Air follows.
5. Zeta Plumbing trails.
```

```markdown
4. Delta Air follows.
5. Zeta Plumbing trails.

## Earlier pick

3. Client Co leads.
```

Boundary reproduction: the existing `assemble-page.test.ts` helpers and `windowed ranked list` setup, with `WIN_ORDER = ['Beta Hydro', 'Rival Air', 'Client Co', 'Delta Air', 'Zeta Plumbing']`, `winBody(list)` and `winSeed(..., { planned_topn_slug: 'other-topn' })`. A temporary copy imported the original helpers by absolute path, retained the original setup, and asserted refusal with `ranked_list_section_missing`. Both assertions failed because assembly exited 0. The temporary copy and fixture roots were removed.

This directly violates brief criterion 3, binding design 3b and plan D1. The design requires exactly one provider `<ol>`. Sorting also conceals the displayed sequence instead of checking the earned order.

There is a real recorded source for the added exception: `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/water-heater-installers/index.html` contains ranks 2–8 before a later, separate rank-1 client list. The recorded-DOM probe confirms that the new locator returns these as a single rank-1-first array. This is a pre-existing recording shape, not permission to change the locked contract. The implementation note in `plan.md` explicitly introduces the same exception. The new `merges adjacent ols continuing the same numbering into one run` test pins behavior contrary to criterion 3.

Required result: zero or multiple provider lists refuse, regardless of their numbering. Keep each list's document order. Resolve the recording/test-expectation conflict through the repair rules rather than retaining this exception.

Evidence:

- `check review-b-c1-c3-boundary: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-review-b-c1-c3-boundary-1793801453877-3355231.log`
- `check review-b-recorded-dom: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-review-b-recorded-dom-1793801525480-3384954.log`

### F2: Keep a repeated provider visible to the per-item validator

Location: `.claude/skills/_shared/libraries/ranked-list.ts:63-67`.

The locator discards a run when a provider occurs twice. On a single provider list containing `3. Client Co`, `4. Client Co`, `5. Zeta Plumbing`, assembly emits only `ranked_list_section_missing`. It never reaches the per-item comparison that should identify rank 4 as `ranked_list_item_wrong_provider`.

Brief criterion 1 explicitly requires that finding when an item differs from `order[start - 1 + i]`. This is a criterion-named refusal outcome, not a hypothetical extra case. The current repair instruction tells the writer to create exactly one provider list, although this body already has exactly one. Plan D2/D3 assign provider validation to assembly after locating the list.

Required result: locate the single list without discarding it for a repeated provider, then emit the specified wrong-provider finding. The third case in the same temporary assembly reproduction failed its assertion for that finding.

Evidence: `check review-b-c1-c3-boundary: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-review-b-c1-c3-boundary-1793801453877-3355231.log`.

### F3: Correct the link-check instruction's index calculation

Location: `.claude/skills/test-audit-satellite-network/subroutines/validation/check-link-payload.md:38`.

The new instruction subtracts the list's `start` from the client's **index** in the sitemap `providers` array. The implementation uses `indexOf(...) + 1 - start`, which converts the zero-based index into a rank first. For the planned rank-3 window case, the documented expression gives `2 - 3 = -1`, while the correct client item index is 0.

Source: the link-check subroutine consumed by the audit agent. Consequence: its written placement rule points at the wrong item on valid lists. This violates criterion 4's requirement that the instructions state the rule the checker enforces. State the client's one-based rank minus `start`, or the explicit array-index formula with `+ 1`.

Evidence: `check review-b-final-scope: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-review-b-final-scope-1793801553569-3385650.log`. The implementation at `link-payload-core.ts:137` adds 1 before subtracting `start`.

## Verification and contract audit

Read the brief, design, plan, ponytail reference, standing design, reference index, skills area, changed instruction pages, all 18 changed files and every `rankedListItems` caller. No `AREA.md`, lesson, dependency, runner configuration or check configuration changed. The free-heading and window instructions are updated, but F1 and F3 prevent agreement with the checker. No dead documentation pointer was found in the reviewed changes.

`implementation/report.md` is absent. The implementation summary is in `plan.md`; its claims were checked against kept logs rather than treating the summary as proof. No proof-command correction was recorded. The configured cheap check and planned locator, assembly, audit, document and e2e commands have completed green logs. The current locator log includes both cases added in the final product commit, so an older ten-case run was not treated as proof of those cases. The final commit `ca4b77444b` changes no file relative to `9b6aae4722`.

Read back through `akrogon log`:

- `check locator-tests: 0 .../implementation/check-locator-tests-1793801083404-3063117.log`: 12 pass.
- `check assemble-tests: 0 .../implementation/check-assemble-tests-1793800992606-2980698.log`: 98 pass.
- `check audit-fixtures: 0 .../implementation/check-audit-fixtures-1793801027698-3023217.log`: planned client-link selection, including rank-3-windowed and rank-excludes, passed.
- `check doc-rule: 0 .../implementation/check-doc-rule-1793800492566-2769585.log`: 12 pass.
- `check e2e: 0 .../implementation/check-e2e-1793801045502-3027462.log`: six-site real verify/audit test passed.
- `check fixture-network: 0 .../implementation/check-fixture-network-1793801019490-2989902.log`: recorded spine and negative suite passed.
- `check cheap: 0 .../implementation/check-cheap-1793801184070-3107748.log`: completed configured cheap verification on `9b6aae4722`, whose tree equals the reviewed head.

Here `...` is `/home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window`.

The three additional criterion assertions are red for the changed locator, so no unrelated-base retry or known-red disposition applies to them. An exploratory recorded-dist probe exited 1 because it tried to read a generated sitemap that is not stored in the recording tree (`check-review-b-recorded-dist-1793801499981-3380831.log`). It is not product evidence or a required check result. The subsequent recorded-DOM probe reads only the existing HTML and proves the physical two-list shape directly.

`grants: []`. No covered, paid, live or outside operation was launched. Reviewed proof logs use local fixtures/recordings. No operator action or cleanup resource remains.

## Test-Change trailers

Listed from `eb9831cc7341fa614f788c49a42f1964451fbd06..HEAD`, judged against their cited source and the path rule in akrogon's `src/test-files.ts`:

| Commit | Trailer path | Cited source/reason and judgment |
| --- | --- | --- |
| `1f1493327f` | `.claude/skills/test-audit-satellite-network/test/ranked-list.test.ts` | Criteria 1/3, order-keyed locator and removal of heading pins. Valid source for the original rewrite. |
| `1f1493327f` | `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` | Criterion 2, rank-3-windowed pass and excluded-run refusal. Valid source. |
| `1f1493327f` | `.claude/skills/write-satellite-content/test/assemble-page.test.ts` | Criteria 1–3, window, ambiguity, steps and free-heading cases. Valid source. |
| `1f1493327f` | `.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts` | Criterion 4, instruction agreement and retired heading clause. Valid source. |
| `1f1493327f` | `.claude/skills/write-satellite-content/test/fixtures/bodies/topn_list.body.md` | Criterion 3, free heading. Valid source. |
| `1f1493327f` | `.claude/skills/write-satellite-content/test/fixtures/readable-outbound-links/bodies/best-tucson-hvac.body.md` | Criterion 3, free heading. Valid source. |
| `1f1493327f` | `.claude/skills/arch-plan-satellite-network/test/fixtures/one-client-link-e2e/body-topn.md` | Criteria 1/3, ranks 3–8 with a free heading. Valid source. |
| `1f1493327f` | `.claude/skills/arch-plan-satellite-network/test/fixtures/one-client-link-e2e/body-topn-client.md` | Criterion 3, free heading. Valid source. |
| `a0b01d3e31` | `.claude/skills/write-satellite-content/test/assemble-page.test.ts` | Correct the new wrong-item case to put the link outside the client's slot. Valid source from the named contract. |
| `640f5bfe8a` | `.claude/skills/write-satellite-content/test/assemble-page.test.ts` | Heading removal, excludes-client rename, allowlisted wrong-provider input and injected-body draft correction. Valid source for those expectation/input corrections. |
| `9b6aae4722` | `.claude/skills/test-audit-satellite-network/test/ranked-list.test.ts` | Recorded dist splits the client into a separate list. The source exists, but cannot override criterion 3. Rejected contract expansion under F1. |
| `ca4b77444b` | `.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts` | Worker brief 5 / plan D6, dossier order and offset-aware client index. Valid source for the runner change in `477dc47957`; this trailer-only commit changes no files. |

No existing regression expectation was otherwise removed without a brief outcome. The new ambiguity test covers only two lists that restart at 1, leaving F1's continuing-number cases uncovered. Existing wrong-provider cases use distinct providers, leaving F2 uncovered. The instruction tests do not check the arithmetic described in F3.

## Nits and operator actions

None. Request `check.repair` with verdict `fix`.

## 2026-11-04 check.repair

Read both initial reviews at `ca4b77444bc610f93163a2bfd0f8c8d07f2514ff`. Base remains `eb9831cc7341fa614f788c49a42f1964451fbd06`. B's committed handoff head is `a52eb3ac2ef9a6478bb176edd2c94d526f26307a`. No branch refresh occurred.

### Repaired

- **F2:** added one assembly-boundary reproduction in `00209618a8c0b693a7d74a58cc09dc1fc0baa11d`, then removed duplicate-provider rejection in `31927b5fcfdff71103c14d9643b9fe9baff72ec2`. No existing expectation changed. Red: `check repair-b-f2-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-repair-b-f2-red-1793801777726-3399785.log`. Green: `check repair-b-f2-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-repair-b-f2-green-1793801794136-3400697.log`. The existing planned assembly command then passed all 99 tests on the committed handoff head, not just B's new case.
- **F3:** `a52eb3ac2ef9a6478bb176edd2c94d526f26307a` states that the zero-based item index is the client's one-based rank minus `start`. Before: subtract `start` from the provider array index. After: convert the index to a rank first. Before/after diff: `check repair-b-f3-commit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-repair-b-f3-commit-1793801811676-3401643.log`. Planned doc-rule proof passed 12 tests.
- **Review-A Fix 1:** created `implementation/report.md` under the authoritative leaf. It records changed files, base/reviewed/repaired heads, all current proof commands and results, wall times, five original worker launches, zero B workers, the historical configured-check result, and the remaining incomplete criteria. Original worker count was reconstructed from A's recorded tool metadata, not guessed from planned units. This is a pass artifact outside the worktree, so it has no code commit.

All five planned proof commands were rerun because the locator or instruction input changed. Current head evidence, all read back using `akrogon log`:

```text
check locator-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-locator-tests-1793801839660-3402454.log
check assemble-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-assemble-tests-1793801840952-3402451.log
check doc-rule: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-doc-rule-1793801839634-3402452.log
check audit-fixtures: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-audit-fixtures-1793801842280-3402453.log
check e2e: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-e2e-1793801852460-3402455.log
check fixture-network: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-fixture-network-1793801915345-3408613.log
```

The existing locator suite still contains the expectation contradicted by F1, so its green result does not close that finding. Current C3 and full C4 agreement remain incomplete. No full configured checks or merge checks ran on the handoff route, as required by `check.repair`. No operator action, new external call or leftover temporary resource is open.

### Handed to A

- **F1:** restoring exactly-one-provider-list behavior requires correcting the existing `merges adjacent ols continuing the same numbering into one run` expectation and resolving its recorded-dist input conflict. Exception: “any correction of a test expectation” belongs to A under `check-issue/SKILL.md`, `check.repair`. Keep criterion 3 and design 3b unchanged. Correct the contradictory D1 implementation note, restore list identity, and use existing `assemble-page.test.ts` `winSeed`/`winBody` helpers with `bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts` to prove that continuing and reversed two-provider-list bodies refuse. This is an expectation/recording correction with an existing runner, not missing proof machinery.

Request `check.fix` for the remaining F1 handoff.

## 2026-11-04 check.review after check.fix

Verdict: **fix**, for new repair finding F4 below.

Prior reviewed base: `eb9831cc7341fa614f788c49a42f1964451fbd06`.
Prior reviewed head: `ca4b77444bc610f93163a2bfd0f8c8d07f2514ff`.
B repair handoff: `a52eb3ac2ef9a6478bb176edd2c94d526f26307a`.
Current base: `eb9831cc7341fa614f788c49a42f1964451fbd06`.
Current reviewed head: `5b7203a5b9539bc455732c0246cd852aa7741596`.

Scope: repair commits only. Independent `git range-diff eb9831cc..ca4b7744 eb9831cc..5b7203a5` shows all ten original commits unchanged, followed by B's three recorded repair commits and A's single F1 repair commit. The merge-base remains the recorded base. No main commits or conflict resolutions entered this diff. The worktree is clean and `git diff --check` passes. No code or tests were changed during this review.

### Earlier findings

- **F1 resolved in product code:** the locator selects exactly one provider-bearing `<ol>` and keeps its item order. It no longer merges or sorts lists. The corrected locator expectation and the two assembly cases cover continuing and reversed two-list bodies. The plan note now retains the locked single-list decision.
- **F2 remains resolved:** repeated providers reach the per-item comparison. The current 101-case assembly run includes the passing repeated-provider reproduction.
- **F3 remains resolved:** the link-check instruction uses one-based provider rank minus `start` for the zero-based item index. The single-list writer instruction now agrees with the product locator.
- **Review-A Fix 1 remains resolved:** `implementation/report.md` exists with proof and revision mapping, and A appended its repair evidence.

### F4: Regenerate the recorded build instead of hand-patching its HTML

Location: `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/water-heater-installers/index.html`, changed in `5b7203a5b`.

The repair directly removed the early `<ol start="2">` and inserted seven literal `<li>` strings into the later client list. A's session records the Python `html.replace(...)` / `open(path, 'w').write(html)` operation at `2026-11-04T14:26:46.355Z`. It did not capture output from the real build producer. Grepping the renderer and checking that MarkdownIt emits one list do not regenerate the recorded build.

This is a new defect in the repair's proof input. The real source is the fixture spine's `recorded-build` stage: `execBuild` in `run-fixture-network.ts:674` copies this `07-build` tree, and the per-site audit consumes it. The fixture README explicitly labels that tree as recorded external build output. The binding standing design requires model/outside recordings to be “re-recorded never hand-patched”. The repair handoff also explicitly required reconciling this recording without hand-editing it.

Consequence today: the green recorded-spine result exercises manually assembled HTML instead of an output captured from the renderer. The patched file also still contradicts the source arrangement it claims to reproduce. A diagnostic rendering the committed page body through the repo's `markdownBodyToHtml` yields:

```text
source render: Intro, Methodology note, ranked-list, ol:8, Entry blurbs, Verdict
patched dist:  Intro, Methodology note, Entry blurbs, Verdict, ranked-list, ol:8
```

The section-order difference is supporting evidence that the manual patch is not a regeneration, not a separate finding about the old recording. The rejected change is the new hand-written replacement of recorded output. A valid real producer capture must replace it, with source revision/date and the exact command recorded, then the affected recorded-build consumers must rerun. Keep the correct product locator and criterion-3 refusal tests.

Evidence, read back with `akrogon log`:

- `check recheck-b-repair-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-recheck-b-repair-diff-1793802531067-3483040.log`
- `check recheck-b-recording-trace: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-recheck-b-recording-trace-1793802592120-3499322.log`
- `check recheck-b-recording-order: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-recheck-b-recording-order-1793802638784-3505188.log`

The last command is a local diagnostic on the newly changed proof input, not a required check command or a failure unrelated to the diff. Its source is the committed page, parsed by `parseMarkdownDocument`, rendered by `markdownBodyToHtml`, and compared against the committed dist's `main` heading/list sequence. No base-red retry or known-red classification applies.

### Proof and trailer audit

Read back A's kept fail-before and pass-after evidence:

```text
check f1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-f1-red-1793802386532-3444380.log
check f1-red-loc: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-f1-red-loc-1793802386707-3444525.log
check f1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-f1-green-1793802410949-3448817.log
check locator-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-locator-tests-1793802411124-3449548.log
check audit-fixtures: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-audit-fixtures-1793802426338-3451277.log
check doc-rule: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-doc-rule-1793802426495-3452376.log
check fixture-network: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-fixture-network-1793802442134-3452675.log
check e2e: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-e2e-1793802454623-3455912.log
check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-cheap-1793802474003-3458718.log
```

The reds show the actual continuing/reversed cases incorrectly passing under the old locator. The full assembly green covers 101 cases, and locator green covers 12. The added/changed tests were run after their final edits and before committing the same tree. Audit, documents, e2e and configured cheap verification then passed on the committed repair head. No planned test was filtered out or disabled, and no proof-command correction was made. The configured cheap result remains green. The fixture-network result cannot close F4 because it replays the patched recording.

New `Test-Change` trailers since the initial review, in addition to the original table above:

| Commit | Path | Judgment |
| --- | --- | --- |
| `00209618a` | `.claude/skills/write-satellite-content/test/assemble-page.test.ts` | B F2 / criterion 1, new repeated-provider reproduction only. Valid. |
| `5b7203a5b` | `.claude/skills/test-audit-satellite-network/test/ranked-list.test.ts` | F1 / criterion 3, remove the expectation for rejected cross-list merging. Valid. |
| `5b7203a5b` | `.claude/skills/write-satellite-content/test/assemble-page.test.ts` | F1 / criterion 3, add continuing/reversed two-list refusal cases. Valid. |
| `5b7203a5b` | `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/water-heater-installers/index.html` | The committed Markdown is a real source for identifying the bad recording, but it does not authorize a manual replacement of recorded output. F4 rejects this method of correction. |

No `AREA.md`, lesson, dependency, runner or check configuration changed in A's repair. The affected writer/audit instruction pages and recorded-build README were read. No unrelated original behavior was reopened. No reusable Nit is held, and no lesson or new issue was added.

`grants: []`. No covered operation was launched in this review. Only local read-only probes ran, with setup under the configured install lock. No operator action is currently identified. Request `check.repair` for F4 with verdict `fix`.

## 2026-11-04 check.repair — F4 routing

Latest reviewed and handoff head remains `5b7203a5b9539bc455732c0246cd852aa7741596`, base `eb9831cc7341fa614f788c49a42f1964451fbd06`. Read the latest review, brief, design, plan, implementation report and renderer entry contract from disk. F4 is the only open Fix. F1–F3 remain closed.

No product repair is required: the missing result is a genuine recorded renderer output replacing the patched fixture. The `check.repair` rule explicitly assigns a proof lacking only a “case, capture or recording that the existing runner and helpers can run” to A. B therefore makes no code/fixture changes and no commits in this pass.

The earlier repair missed because it treated a recorded external-build result as an editable HTML fixture. It changed literal strings without invoking the build producer. The search for the same mechanism in this leaf's recorded-input diff found exactly one changed recording, the site-2 `water-heater-installers/index.html` named by F4. No other fixture-network recording was changed by this leaf.

Existing tools were verified rather than proposing new machinery:

- `.claude/skills/dev-render-satellite/renderers/1.11.3/render.js` is present and accepts `bun <absolute-render.js> <absolute-request.json>`. Its request takes `site_root`, `site_id`, `site_url` and `seed`. Its actual render path calls `renderSiteDist` and writes the site dist.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` already exports `runFrozenBundle`, which creates that request, stages old-bundle-compatible persona inputs, invokes the frozen renderer, and restores inputs/removes its request afterward. Prefer this existing wrapper where staging is needed.
- The recorded site's `07-build/build-record.json` pins renderer `1.11.3`. A's earlier use of current MarkdownIt or inspection of `1.15.0` is not a capture from that pinned producer.
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` supplies the existing fixture staging and downstream replay. Its `recorded-build` step copies recordings, so rerunning that step alone cannot regenerate the file.

Evidence:

```text
check repair-b-f4-renderer-contract: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-repair-b-f4-renderer-contract-1793802820644-3536775.log
check repair-b-f4-handoff-scope: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-repair-b-f4-handoff-scope-1793802848143-3539813.log
```

No proof inputs changed, so no tests were rerun. The prior configured-check and product proof results are retained with their existing scope. F4 remains open, so no merge or full verification is attempted. No covered operation, model call, external call, fixture capture or live mutation ran. No temporary files or operator actions remain.

### Handed to A

- **F4:** C2/C3's recorded-build integration evidence needs the site-2 `water-heater-installers` output recaptured with the existing pinned `1.11.3` frozen renderer (`render.js <request.json>`, or existing `runFrozenBundle` wrapper) on the real staged fixture inputs. Exception: the proof lacks only a recording that existing tools can produce. Capture the producer's output bytes, not HTML reconstructed with string replacement, DOM edits or a partial MarkdownIt render. Record the exact invocation, source/input revision, renderer pin and capture date, preserve F1–F3, and rerun the affected recorded-build consumers. Use `check-recheck-b-recording-order-1793802638784-3505188.log` as before evidence and verify the replacement bytes against the actual producer output. Do not weaken the locked single-provider-list rule or add new proof machinery.

Request `check.fix` for this recording-only handoff.

## 2026-11-04 check.review — F4 recapture accepted

Verdict: **ready**. F1–F4 and review-A Fix 1 are resolved. No new Fix, Nit or operator action is held.

Prior reviewed and handed-off head: `5b7203a5b9539bc455732c0246cd852aa7741596`.
Prior/current base: `eb9831cc7341fa614f788c49a42f1964451fbd06`.
Current reviewed head: `d7a50764667d4770f543520a5dee65478cb4ea87`.
Product/recording commit: `c581fd08778fb1adbba9765df27792e8f069423d`.

Independently computed `git range-diff eb9831cc..5b7203a5 eb9831cc..d7a50764`: all fourteen prior commits are unchanged. The only additions are the recording commit and an empty trailer-citation commit. There is no rebase, base change, main commit or conflict resolution to review. The current tree equals `c581fd087` exactly. Worktree clean, `git diff --check` green. No code, test, fixture or instruction was changed during this review.

### F4 closure

The repair replaces the patched page with actual output from frozen renderer `1.11.3`. I read the producer helper and the original execution trace, including the successful `2026-11-04T14:44:48.576Z` invocation and its `rendered to /tmp/site-2/07-build/dist renderer 1.11.3` result. This is a real producer run, not a MarkdownIt-only render or a reconstructed HTML fragment.

For durable provenance, the actual helper calls the existing wrapper with its full arguments:

```ts
const siteRoot = '/tmp/site-2';
const sitemap = JSON.parse(await (await import('node:fs/promises')).readFile(siteRoot + '/03-ia/sitemap.json', 'utf8'));
const out = await runFrozenBundle('1.11.3', versionDirFor('1.11.3', 'site-2'), 'site-2', siteRoot, 'https://tucsonplumbingscout.example', sitemap.seed ?? 'site-2');
```

The new `07-build/RERECORD.md` identifies the source revision, capture date, staged inputs, reconstructed chrome input, renderer pin and helper command. The successful execution and helper content are also kept in the review logs below. Only the relevant generated page was copied into the recording, leaving other dist pages unchanged.

Independent byte comparison of the generated page and committed page passes: 9,781 bytes, SHA-256 `c8b44978857369e5b70687945cb192a1e19f136ba7694fb6548e50c7575c72a7`. Independent `treeHash(dist, [])` matches the updated build record: `a50536c200a082224deb2ad4744730381e5f5554de20472bd8ddb7e3dac78fa8`. The ranked section now precedes Entry blurbs, matching the source and the real producer output. The changed build-record hash is justified by those regenerated bytes.

Evidence, read back through `akrogon log`:

```text
check recheck-b-f4-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-recheck-b-f4-diff-1793803698291-4027690.log
check recheck-b-f4-execution: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-recheck-b-f4-execution-1793803795162-4101931.log
check recheck-b-f4-byte-compare: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-recheck-b-f4-byte-compare-1793803833082-4123200.log
check recheck-b-f4-tree-hash: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-recheck-b-f4-tree-hash-1793803833255-4123297.log
```

### Verification and earlier findings

Read the report and the kept consumer outputs through `akrogon log`. All six reported proof logs below are under this leaf's `implementation/` directory:

| Retained output | Result |
| --- | --- |
| `check-recheck-b-ranked-list.log` | 12 pass, 0 fail. |
| `check-recheck-b-assemble.log` | 101 pass, 0 fail, including both two-list refusals and the repeated-provider refusal. |
| `check-recheck-b-runfixtures.log` | Selected client-link cases pass, including rank-3-windowed and rank-excludes. |
| `check-recheck-b-docrule.log` | 12 pass, 0 fail. |
| `check-recheck-b-e2e.log` | Six-site pipeline: 1 pass, 0 fail. |
| `check-recheck-b-fixture-network.log` | Complete recorded-build consumer run passes, including four-site/75-page contract, boundary, negative-suite and second-run checks. The timeout wrapper did not terminate the completed run. |

Configured verification also completed green on `c581fd087`, whose tree is identical to the reviewed head:

`check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-cheap-1793803650182-3912150.log`.

That log identifies `c581fd08778fb1adbba9765df27792e8f069423d` as its head and includes the current recorded fixture-network consumer run. No planned cases or runner configuration were disabled. No product/helper/test edit followed the proof runs. The earlier F1–F3 product repairs and report remain unchanged. The fresh recording closes the remaining integration-evidence gap. No further suite rerun was needed for this read-only re-check.

### Trailer and documentation audit

The final citation commit `d7a507646` supplies three new trailers, supplementing the earlier trailer tables:

| Path under `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/` | Cited source and judgment |
| --- | --- |
| `dist/water-heater-installers/index.html` | Real `runFrozenBundle` 1.11.3 output replaces the unfaithful recording. Valid, independently byte-compared. |
| `build-record.json` | Recomputed dist-tree hash for the regenerated recording. Valid, independently recomputed. |
| `RERECORD.md` | Capture provenance. Valid new artifact describing the real producer run. |

The citation commit is empty and changes no proof inputs. No existing behavioral test expectation changed in this round. No `AREA.md`, lesson, dependency or runner configuration changed. The only added documentation is recording provenance, which was read against the actual helper and execution. No documented product behavior changed in this repair.

No reusable Nit is held, so no lesson write is required. `grants: []`: this review launched no covered, external or live operation. Local read-only checks ran after setup under the configured install lock. Request `merge` with verdict `ready`.

## 2026-11-04 merge — rejected full verification

Attempt: `0470f39d-e496-4356-bec2-96d8b512bf67`.
Wake: `red`, rejected verify run `f2ae00e7-0df3-4c5b-b79c-28570e1bceb0`.
Prior reviewed base/head: `eb9831cc7341fa614f788c49a42f1964451fbd06` / `d7a50764667d4770f543520a5dee65478cb4ea87`.
Rebase target: `ae04800dd6036f050282feeea358a8a9619c4013`.
Rejected/rebased tested head: `d4819e62e2d6731798d276e4c40661e328efe7c3`.

The command already applied this rebase. B did not fetch, rebase, edit, commit or push. Independent `git range-diff eb9831cc..d7a50764 ae04800d..d4819e62` shows all sixteen leaf commits unchanged except their rebased IDs. The worktree is clean. This rebased head and target are the comparison points for A's repair and B's subsequent re-check.

### Failed command and result

The land run invoked `akrogon verify --attempt 0470f39d-e496-4356-bec2-96d8b512bf67`. The configured merge command `merge_checks.verify` is that same invocation. Its full framework verification (`bun run framework:verify`, including `framework:verify:core` → `framework:verify:rest-d` → `test:satellite-content`) exited 1. The failing unit's exact package command is:

```text
bun test --isolate ./.claude/skills/write-satellite-content/test/
```

Kept merge result, read with `akrogon log`:

`check verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-verify-1793804233398-4165377.log`.

The satellite-content unit completed 638 tests: 636 pass, 2 fail. Both failures have a direct cause in the leaf's diff, so no unchanged-head retry, known-red comparison or base-red filing is appropriate. The earlier green cheap check did not run this full satellite-content unit. This is not an inconsistent check.

### F5: Retire the obsolete heading-suffix expectation

Source: the real full framework build runs `.claude/skills/write-satellite-content/test/direction-instructions.test.ts`. Its `KIND_DUTIES.topn_list` still includes `/heading that ends in the words/i`, asserted at line 78. This leaf correctly removes that instruction from `page-kind-topn_list.md`, as brief criterion 4 requires. The test now demands the rule the leaf is required to remove.

Observed failure:

```text
error: write-satellite-content/subroutines/targeted/page-kind-topn_list.md must still state duty heading that ends in the words
Expected substring or pattern: /heading that ends in the words/i
(fail) page-kind files keep coverage, drop order prescription > page-kind-topn_list.md names its duties and coverage, never a part list or its order
```

Consequence: the required merge check is red. Correct this outdated expectation using criterion 4 as the source, preserving the other valid duties. Do not restore the heading formula in product instructions.

### F6: Refresh the evidence hash for the changed outbound-link fixture

Source: the same real build runs `readable-outbound-links-e2e.test.ts`, which loads the committed body and evidence fixtures and calls real assembly. This leaf changed `test/fixtures/readable-outbound-links/bodies/best-tucson-hvac.body.md` from `## Tucson providers ranked list` to `## Where Tucson providers stand`. Its paired `test/fixtures/readable-outbound-links/evidence/best-tucson-hvac.json` was not updated.

Observed failure at `readable-outbound-links-e2e.test.ts:366`:

```text
ASSEMBLY_FINDING links best-tucson-hvac paragraph-0 anchor_judgment_body_mismatch: judgments cover 1d6cc9c55d4c3b8ca1e262b49cc65d94da6ffc5ba7ba4716e295223364e7af3e body hashes to 5cdcff366e11f09bb5accccc5ad1ccc13df966fedf98d6915f99a13164a1c458
Expected: 0
Received: 1
(fail) readable-outbound-links e2e > AC5.1/AC5.3 pools, providers, briefs, assembly, verify, and render run green
```

Consequence: the real assembly gate refuses the fixture, stopping the required merge check. Refresh its derived evidence hash against the current final body, using the existing `finalBodyOf` / `draftFor` semantics in the e2e file. Preserve the hash guard and existing assertions. The source for the fixture correction is the criterion-3 free-heading change and this real assembly output.

### Handed to A

- **F5:** test-expectation correction, reserved to A by merge-issue's explicit “B corrects no test expectation at merge” rule. Retire the obsolete suffix assertion under brief criterion 4.
- **F6:** repair the paired fixture evidence so the existing assembly/e2e assertion passes with the current body. Keep this alongside F5's repair of the same red satellite-content unit, with its own scoped fixture change and source citation.

Narrow reproduction for A, using the configured `bun test --isolate` runner and only the two failing files:

```text
akrogon run-check --name merge-red-repro -- bun test --isolate ./.claude/skills/write-satellite-content/test/direction-instructions.test.ts ./.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts
```

A must record this reproduction red on rejected head `d4819e62e2d6731798d276e4c40661e328efe7c3`, then green after repair, including the command/arguments and before/after base/head in `implementation/report.md`. Do not reproduce the whole merge suite through run-check. The full merge suite remains owned by the merge attempt.

Read-only tracing evidence: `check merge-b-red-causes: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-merge-b-red-causes-1793804346151-243632.log` and `check merge-b-repair-boundary: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-merge-b-repair-boundary-1793804357939-245712.log`.

No operator action or covered external operation is involved. No merge gate, push or broadcast was attempted. Request `check.fix` under the held attempt for these two failures.

## 2026-11-04 check.review — merge-repair re-check

Verdict: **ready**. F5 and F6 are resolved. F1–F4 and review-A Fix 1 remain closed. No new Fix, Nit or operator action is held.

Rejected/rebased head: `d4819e62e2d6731798d276e4c40661e328efe7c3`.
Rejected/current base: `ae04800dd6036f050282feeea358a8a9619c4013`.
Repaired/reviewed head: `9931bb802c4fcbf5bf90d1996404b61f46e72728`.

Independent range comparison `git range-diff ae04800d..d4819e62 ae04800d..9931bb80` shows all sixteen existing commits unchanged plus one repair commit. There was no further rebase or conflict resolution. Only two lines in two test/fixture files changed. The worktree is clean and `git diff --check` passes. B made no edit or commit during this review.

### Finding closure

- **F5:** `direction-instructions.test.ts` removes only `/heading that ends in the words/i` from `KIND_DUTIES.topn_list`. Brief criterion 4 explicitly removes this mandate. The ranked-list and claim-binding duties, all other assertions, and the free-heading product instruction remain intact. The removal is justified by the criterion, rather than weakening a valid regression assertion.
- **F6:** the fixture's `anchor_judgments_body_sha256` changes from `1d6cc9c55d4c3b8ca1e262b49cc65d94da6ffc5ba7ba4716e295223364e7af3e` to `5cdcff366e11f09bb5accccc5ad1ccc13df966fedf98d6915f99a13164a1c458`, exactly the assembled-body hash reported by the rejected run. The body, judgments, links and hash gate do not change in this repair. The unchanged real assembly/e2e assertion now passes with the correctly bound evidence.

Both `Test-Change` trailers in `9931bb802` are valid: the direction-test correction cites criterion 4, and the evidence-fixture correction cites the criterion-3 heading rename and actual assembly output. No test case was removed or skipped, no runner was changed and no new prose-wording assertion was introduced.

### Red-merge evidence and current proof

The original merge invocation, failed output, target and tested head remain recorded in the preceding merge entry. `implementation/report.md` round 3 identifies the rejected head, both failures, the exact narrow reproduction command and its red result, repair head, identical green command, full satellite-content pass and configured verification result. The report's shorthand parenthetical `base eb9831cc` refers to the original review base. The actual rejected/current merge base, confirmed independently, is `ae04800dd6036f050282feeea358a8a9619c4013` as recorded here and in the merge-rejection entry.

The reproduction command was unchanged between red and green:

```text
bun test --isolate ./.claude/skills/write-satellite-content/test/direction-instructions.test.ts ./.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts
```

Read back through `akrogon log`:

```text
check merge-red-repro: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-merge-red-repro-1793804476900-264181.log
check merge-green-repro: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-merge-green-repro-1793804523360-323093.log
check satellite-content: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-satellite-content-1793804562479-326788.log
check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-cheap-1793804599132-378581.log
```

The rejected-head reproduction has the same two failures as the merge: 40 pass, 2 fail across two files. The repaired reproduction has 42 pass, 0 fail. The full package command `bun test --isolate ./.claude/skills/write-satellite-content/test/` then passes all 638 tests across 34 files. Configured `akrogon verify` is green on `9931bb802`, with that head identified in the cheap log. These are current results after the final fixture/assertion edits. No proof-command correction or unrelated-red disposition is involved.

Prior criterion proof remains applicable where its inputs are unchanged. The full satellite-content pass also covers assembly and document tests after the repair. This review did not rerun the merge suite or modify proof inputs. Merge-time verification remains required on the next tested integration top.

Scope evidence: `check recheck-b-merge-repair-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-recheck-b-merge-repair-diff-1793804665413-464714.log`.

Read the affected top-N instruction page even though it is unchanged in this repair. No documented product behavior changed. No `AREA.md`, lesson, dependency, lockfile or runner/check configuration changed. No reusable Nit is held. No covered or external operation was launched, and no cleanup resource was created. Request `merge` with verdict `ready`.

## 2026-11-04 merge — renderer fixture reconciliation failure

Attempt: `34a5cb34-ef6f-465c-beb5-aa4bd44b7eb7`.
Rejected verify run: `11074dee-05cc-4802-b798-bc7af457c766`.
Rebase target and current base: `ae04800dd6036f050282feeea358a8a9619c4013`.
Prior reviewed, applied top and rejected tested head: `9931bb802c4fcbf5bf90d1996404b61f46e72728`.

This attempt did not change the reviewed head. B made no code, fixture, test, rebase or commit change. The worktree is clean. F5/F6 remain resolved: the full satellite-content unit passes all 638 cases in this rejected merge run.

### Exact merge command and observed failures

`akrogon verify --attempt 34a5cb34-ef6f-465c-beb5-aa4bd44b7eb7` ran the configured full merge verification and exited 1. Kept result, read using `akrogon log`:

`check verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-verify-1793806413482-1354862.log`.

| Reference | Failing package command | Recorded result |
| --- | --- | --- |
| F7 | `bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/` | 240 pass, 16 fail across 33 files. Renderer/favicons/photos baseline builds fail, including `NETWORK_BUILD_FAILED` from site-2's rank-link audit. |
| E1 | `node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js` | `[FAIL] no network attempts during build: CONNECT cdn.shopify.com:443`. |
| E2 | `bun .claude/skills/dev-render-satellite/test/record-expectations.ts` | `[FAIL] scenario old-pin: ENOENT` copying source `renderers/1.99.9/render.js` into the old-pin scratch case. |

F7's representative failing output:

```text
NETWORK_BUILD_FAILED: site site-2 audit:
{"routes_checked":18,"site_id":"site-2","site_placement":"rank","violations":[{"reason":"position_mismatch","route":"/water-heater-installers","slug":"water-heater-installers"}]}
(fail) dev-render-satellite e2e > upgrade recovery: file matching neither record nor target migrates per source and renders; repeat writes nothing
```

That error is at `run-render-sites.test.ts:666`. The ordinary render, deterministic rerender, fixture-assignment, upgrade, deploy, favicon and photo cases also fail in this same renderer unit. The complete log names all sixteen cases. Expected-negative variant-parity and offer-tracking diagnostics were not classified as failures: their surrounding fixtures explicitly pass. E1 and E2 are actual failing package commands.

### F7: Fix the existing render fixture helper that creates two provider lists

Real source: the renderer/favicons/photos e2e files build their seed through `render-fixture-run.ts --prepare-seed`, which calls `buildFixtureSites` from `.claude/skills/dev-render-satellite/test/fixture-ctx.ts`. That existing helper reconciles recorded page content with a fresh link plan before the real renderer and audit run.

The defect is in `fixture-ctx.ts`:

- `stripAuthoredMarkup` at line 218 uses a regex matching `## ranked-list` plus the first linked client item and deletes that match. On the actual committed site-2 page, this leaves the seven other provider items behind.
- `reconcileSiteContent` subsequently appends `plannedLinkBlock(placement, link)` to the file. The rank branch of `plannedLinkBlock` at line 205 creates a new `## ranked-list` and `1. [client](url)` block.
- Rendering therefore recreates the same malformed two-provider-list shape identified earlier: ranks 2–8 in one list, and the linked client in a second list. The corrected shared locator properly refuses that body, so the link audit returns `position_mismatch`.

Consequence today: the real full renderer suite cannot reach its intended assertions because its existing fixture-generation path violates the leaf's locked single-provider-list contract. Re-recording the static dist alone did not fix this separate dynamic input producer. This is a demonstrated existing-helper defect, not absent proof machinery.

Repair this shared reconciliation path so rank placement leaves one genuinely ranked provider list and inserts the planned client anchor in its earned slot. Preserve home/footer behavior, current product locator semantics and existing outcome assertions. Do not merge separate lists in the product checker, append another client list, or hand-patch generated HTML. Fix the shared helper once rather than individual renderer/favicons/photos test cases.

Trace evidence, read back with `akrogon log`:

```text
check merge-b-render-root-cause: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-merge-b-render-root-cause-1793806539024-1632395.log
check merge-b-render-fixture-contract: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-merge-b-render-fixture-contract-1793806545803-1636124.log
```

### Handed to A

- **F7:** correct the existing test-fixture reconciliation code and replay its consumers. This is a proof-helper logic change beyond the mechanical merge repairs. The configured merge command has a concrete leaf-related cause, so B does not repeat the entire known-red suite without a repair. A should reproduce the root failure on `9931bb802` with `akrogon run-check --name merge-render-repro -- bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts`, then rerun that file and the affected `favicon-e2e.test.ts` and `operator-photos-e2e.test.ts` cases after the shared repair. Record rejected/rerun commands, arguments, bases, heads and red/green results in the report.
- **E1/E2:** retain and investigate the two additional red commands through their narrow existing package entry points (`bun run test:remote-image` and `bun .claude/skills/dev-render-satellite/test/record-expectations.ts`). This leaf changes neither the remote-image implementation nor renderer-version discovery. Their causes are not established, and no completed base comparison is held. Do not label them pre-existing/base-red or widen this leaf into speculative fixes. Apply the normal unrelated-red retry and known-red disposition where justified, keeping both logs. A green narrow run does not erase the original full merge failure, and full merge verification remains the merge seat's responsibility.

The E1/E2 observations do not weaken F7 or permit merge. No base-red issue was filed because no qualifying base evidence exists. No operator action, covered launch, live mutation, push or broadcast occurred. Request `check.fix` under this held attempt.

## 2026-11-04 check.review B — F7 repair re-check

Verdict: **ready**. F7 is resolved. F1–F6 and review-A Fix 1 remain closed. No new Fix, Nit or operator action is held.

Rejected/prior reviewed head: `9931bb802c4fcbf5bf90d1996404b61f46e72728`.
Rejected/current base: `ae04800dd6036f050282feeea358a8a9619c4013`.
Repaired/reviewed head: `dded0619d044a776a0f6cf2b25408ff54a4ad49a`.
Rejected merge attempt: `34a5cb34-ef6f-465c-beb5-aa4bd44b7eb7`, run `11074dee-05cc-4802-b798-bc7af457c766`.

B independently compared `git range-diff ae04800d..9931bb802 ae04800d..dded0619d`: all seventeen prior commits are unchanged, with one added repair commit. The repair changes only the shared renderer fixture helper and 34 renderer expectation files. The worktree is clean and `git diff --check` passes. B made no code change or commit.

### F7 closure and test changes

The actual site-2 seed now retains its multi-item provider list during stripping. Reconciliation unlinks the prior client anchor and links the numbered item whose bare text equals the new plan's anchor, preserving its rank and list. The standalone injected-block path remains for bodies without a matching numbered item. Existing render, deterministic rerender, upgrade, favicon and photo tests reach their intended assertions again. Product list-location semantics and all existing outcome assertions remain unchanged.

The reproduction is the identical command before and after the helper repair:

```text
bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts
```

On rejected head `9931bb802` it has 9 pass, 9 fail, including the real site-2 `position_mismatch`. After the helper repair it has 18 pass, 0 fail. The affected favicon/photo command has 19 pass, 0 fail, and the full renderer test directory has 256 pass, 0 fail. These executions follow the final helper edit. No test is removed, skipped, filtered beyond the separately identified narrow reproduction, or rewritten to permit two lists.

Each changed expectation JSON differs only at `/sites/site-2/dist_tree_hash`. The producer remains the existing frozen-renderer recorder. A's execution trace shows `record-expectations.ts --record <version>` for the affected versions, and the subsequent unmodified comparison command reproduces every committed expectation, current source and both scenarios. No renderer bundle, token hash, manifest hash, other site's result or comparison assertion changes. The renderer-pair release test reads the changed 1.11.1 expectation file. Its prior full-directory run predates the recordings, so B reran that exact consumer on the committed repair: 10 pass, 0 fail. The other renderer tests do not consume the changed historical expectation files. The dedicated expectation comparison also runs after all 34 recordings.

All 35 new `Test-Change:` trailers are listed below. The helper trailer cites the demonstrated F7 source. The 34 hash trailers cite that same input repair and regeneration with the real recorder. All match their changed old test/fixture path and are justified as one batch by the changed real fixture input. Prior trailers retain their earlier judgments.

### Verification evidence

The prior merge entry records the exact rejected full command, target, tested head and failing output: `akrogon verify --attempt 34a5cb34-ef6f-465c-beb5-aa4bd44b7eb7`. Report round 4 records the rejected base/head, F7 cause, exact narrow red/green commands and arguments, repaired head and resulting passes. Configured cheap verification is green on the committed repair head.

Read back through `akrogon log`:

```text
check merge-render-repro: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-merge-render-repro-1793806851454-1776489.log
check merge-render-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-merge-render-green-1793806911888-1823224.log
check render-fav-photos: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-render-fav-photos-1793806934486-1837197.log
check render-full: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-render-full-1793806968733-1852444.log
check e2-record-exp-rerun: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-e2-record-exp-rerun-1793807147835-1932606.log
check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-cheap-1793807263277-2070201.log
check recheck-b-f7-release-current: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-recheck-b-f7-release-current-1793807645383-2273360.log
check recheck-b-f7-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-recheck-b-f7-diff-1793807325476-2138159.log
check recheck-b-f7-audit-complete: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-recheck-b-f7-audit-complete-1793807525725-2193719.log
```

Prior locator, assembly, link-audit, document, dossier and fixture-network criterion proofs retain unchanged inputs. The shared helper is used by the renderer test consumers rerun above and by the expectation recorder. The standalone fixture-network runner does not use this reconciliation helper or these expectation files. No fresh fixture-network result is needed to establish this repair, and B does not rely on the report's unspecific current-run claim for that proof.

### E1 correction and E2 disposition

**E1 was misclassified in B's preceding merge entry.** The remote-image package finished successfully in the rejected merge (`Done in 24.94s`). Its `proxy-control.js` deliberately injects a fetch, asserts that the child exits 1, and prints `remote-image proxy control: attempted fetch rejected`. The normal subsequent run prints `remote-image: all assertions passed`. Kept stdout/stderr are grouped rather than chronological, so the expected child failure appears later. All three narrow run-check receipts also exit 0. The report's claim of alternating red/green runs is unsupported by these receipts. E1 is closed as a passing negative control, with no retry or known-red classification needed.

Source and result evidence, read back: `check-recheck-b-f7-e1-runner-1793807471102-2191860.log`, the original merge log `check-verify-1793806413482-1354862.log`, and `check-e1-remote-image-rerun2-1793807160183-1970949.log`, all under `implementation/`.

**E2:** the original merge's old-pin ENOENT is real. The first standalone expectation comparison instead exposes 34 stale site-2 hashes caused by F7's input repair. After real regeneration, the identical command `bun .claude/skills/dev-render-satellite/test/record-expectations.ts` exits 0 with every expectation reproduced, `[PASS] scenario old-pin` and `[PASS] scenario removed-module`. This clears the current narrow check. The earlier ENOENT is non-reproducing/inconsistent, not proven fixed by changing hashes and not established as a base red. No base-red filing is justified. Both the first standalone red (`check-e2-record-exp-1793807052758-1913831.log`) and subsequent green are retained. Full merge verification remains required on the next integration top.

Read the top-N product instruction again: it still requires one provider-bearing ordered list and the client link in its own ranked item. No documented product behavior changed in this repair. No AREA, lesson, lockfile, dependency or check configuration changed. No covered launch, paid operation or live mutation was made by B. No reusable Nit is held. Request merge with verdict ready.

### New Test-Change trailers

- Test-Change: .claude/skills/dev-render-satellite/test/fixture-ctx.ts F7 repair: rank placement embeds the planned client anchor into the client item of the existing ranked list instead of appending a second client-only list; the block-strip regex only removes a standalone one-item injected block (review-B merge finding)
- Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.0.0.json site-2 dist_tree_hash re-recorded via record-expectations.ts --record after the F7 reconciliation fix changed the rendered bytes (review-B merge finding)
- Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.0.1.json site-2 dist_tree_hash re-recorded via record-expectations.ts --record after the F7 reconciliation fix changed the rendered bytes (review-B merge finding)
- Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.1.0.json site-2 dist_tree_hash re-recorded via record-expectations.ts --record after the F7 reconciliation fix changed the rendered bytes (review-B merge finding)
- Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.1.1.json site-2 dist_tree_hash re-recorded via record-expectations.ts --record after the F7 reconciliation fix changed the rendered bytes (review-B merge finding)
- Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.10.0.json site-2 dist_tree_hash re-recorded via record-expectations.ts --record after the F7 reconciliation fix changed the rendered bytes (review-B merge finding)
- Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.10.1.json site-2 dist_tree_hash re-recorded via record-expectations.ts --record after the F7 reconciliation fix changed the rendered bytes (review-B merge finding)
- Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.10.2.json site-2 dist_tree_hash re-recorded via record-expectations.ts --record after the F7 reconciliation fix changed the rendered bytes (review-B merge finding)
- Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.10.3.json site-2 dist_tree_hash re-recorded via record-expectations.ts --record after the F7 reconciliation fix changed the rendered bytes (review-B merge finding)
- Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.11.0.json site-2 dist_tree_hash re-recorded via record-expectations.ts --record after the F7 reconciliation fix changed the rendered bytes (review-B merge finding)
- Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.11.1.json site-2 dist_tree_hash re-recorded via record-expectations.ts --record after the F7 reconciliation fix changed the rendered bytes (review-B merge finding)
- Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.11.2.json site-2 dist_tree_hash re-recorded via record-expectations.ts --record after the F7 reconciliation fix changed the rendered bytes (review-B merge finding)
- Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.11.3.json site-2 dist_tree_hash re-recorded via record-expectations.ts --record after the F7 reconciliation fix changed the rendered bytes (review-B merge finding)
- Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.2.0.json site-2 dist_tree_hash re-recorded via record-expectations.ts --record after the F7 reconciliation fix changed the rendered bytes (review-B merge finding)
- Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.3.0.json site-2 dist_tree_hash re-recorded via record-expectations.ts --record after the F7 reconciliation fix changed the rendered bytes (review-B merge finding)
- Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.4.0.json site-2 dist_tree_hash re-recorded via record-expectations.ts --record after the F7 reconciliation fix changed the rendered bytes (review-B merge finding)
- Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.5.0.json site-2 dist_tree_hash re-recorded via record-expectations.ts --record after the F7 reconciliation fix changed the rendered bytes (review-B merge finding)
- Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.0.json site-2 dist_tree_hash re-recorded via record-expectations.ts --record after the F7 reconciliation fix changed the rendered bytes (review-B merge finding)
- Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.1.json site-2 dist_tree_hash re-recorded via record-expectations.ts --record after the F7 reconciliation fix changed the rendered bytes (review-B merge finding)
- Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.2.json site-2 dist_tree_hash re-recorded via record-expectations.ts --record after the F7 reconciliation fix changed the rendered bytes (review-B merge finding)
- Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.3.json site-2 dist_tree_hash re-recorded via record-expectations.ts --record after the F7 reconciliation fix changed the rendered bytes (review-B merge finding)
- Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.0.json site-2 dist_tree_hash re-recorded via record-expectations.ts --record after the F7 reconciliation fix changed the rendered bytes (review-B merge finding)
- Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.1.json site-2 dist_tree_hash re-recorded via record-expectations.ts --record after the F7 reconciliation fix changed the rendered bytes (review-B merge finding)
- Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.2.json site-2 dist_tree_hash re-recorded via record-expectations.ts --record after the F7 reconciliation fix changed the rendered bytes (review-B merge finding)
- Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.3.json site-2 dist_tree_hash re-recorded via record-expectations.ts --record after the F7 reconciliation fix changed the rendered bytes (review-B merge finding)
- Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.0.json site-2 dist_tree_hash re-recorded via record-expectations.ts --record after the F7 reconciliation fix changed the rendered bytes (review-B merge finding)
- Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.1.json site-2 dist_tree_hash re-recorded via record-expectations.ts --record after the F7 reconciliation fix changed the rendered bytes (review-B merge finding)
- Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.2.json site-2 dist_tree_hash re-recorded via record-expectations.ts --record after the F7 reconciliation fix changed the rendered bytes (review-B merge finding)
- Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.3.json site-2 dist_tree_hash re-recorded via record-expectations.ts --record after the F7 reconciliation fix changed the rendered bytes (review-B merge finding)
- Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.4.json site-2 dist_tree_hash re-recorded via record-expectations.ts --record after the F7 reconciliation fix changed the rendered bytes (review-B merge finding)
- Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.7.json site-2 dist_tree_hash re-recorded via record-expectations.ts --record after the F7 reconciliation fix changed the rendered bytes (review-B merge finding)
- Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.8.json site-2 dist_tree_hash re-recorded via record-expectations.ts --record after the F7 reconciliation fix changed the rendered bytes (review-B merge finding)
- Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.9.0.json site-2 dist_tree_hash re-recorded via record-expectations.ts --record after the F7 reconciliation fix changed the rendered bytes (review-B merge finding)
- Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.9.1.json site-2 dist_tree_hash re-recorded via record-expectations.ts --record after the F7 reconciliation fix changed the rendered bytes (review-B merge finding)
- Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.9.2.json site-2 dist_tree_hash re-recorded via record-expectations.ts --record after the F7 reconciliation fix changed the rendered bytes (review-B merge finding)
