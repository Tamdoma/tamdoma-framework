# Review B: redirect-region

Date: 2026-11-18. Initial blind check.review.
Base: `5dd899868d339802c8699d38607e74ff25155d41`.
Reviewed head: `522589192f01968da07e338c0e1812f071b4d81b`.
Verdict: **fix**.

Read the brief, design, full plan, implementation report, all five changed files, emission/verification docs, skill entry points, quickref, reference index and extension consumers. No peer review read or peer contacted. No code changed or commits made. No AREA.md changed or lesson line removed. Readiness has no grants, and no paid/live operation or grant count is owed.

## Findings

### F1: Equivalent fields with different spacing are rejected (Fix, P2)

Locations: `.claude/skills/dev-build-redirects/scripts/emit-map.ts:60` and `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts:301`.

Source: criterion 4 explicitly permits foreign rules equal in source, target and status 301. Hand-authored whitespace-separated rules reach these functions unchanged. The source issue itself shows double-space separators in client content. Both functions compare full trimmed text instead of fields.

Boundary reproduction: approved `/old -> /new`, foreign `/old  /new  301`. Emission throws a conflict, leaving the file unchanged. A normal marked region followed by that foreign line fails verification with `Duplicate redirect rule source: /old`.

Consequence: equivalent existing redirects block the recovery flow, violating criterion 4 and the binding recovery-shape decision. Plan D2b/D5 and the emission doc incorrectly narrow equivalence to identical text. Compare fields while preserving foreign bytes. The existing test covers only single spaces.

### F2: The source issue's suffix splats do not match (Fix, P1)

Location: `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts:236`.

Source: [#675](https://github.com/Tamdoma/tamdoma-framework/issues/675) records `/services/fillers/dermal*  /services/dermal-fillers/  301` in the existing client file. Its follow-up also names `/services/fillers/juvederm*`. These are actual preserved rule shapes. Cloudflare supports splats within a source URL, not only a complete `/*` segment.

Trace: parsing classifies the rule as dynamic, but `dynamicMatches` recognizes a splat only when the final segment equals `*`. Its literal comparison of `dermal*` cannot match a concrete pathname.

Boundary reproduction: region `/old -> /services/fillers/dermal-filler/`, that destination present as `dist/services/fillers/dermal-filler/index.html`, followed by #675's foreign `dermal*` rule. Verification returns `PASS`, errors `[]`, despite the chain through the foreign rule.

Consequence: the verifier misses a region-involving chain on the source issue's actual syntax. This violates criterion 7, binding recovery-shape and plan D4's literal-prefix trailing-splat rule. The existing `/docs/*` case does not catch it.

### F3: A valid foreign fragment destination aborts verification (Fix, P2)

Location: `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts:265`.

Source: Cloudflare's published example includes `/page/ /page2/#fragment 301` and explicitly allows fragments in destinations. This valid hand-authored content is preserved by the new emitter.

Trace: every foreign static source starts a walk. `normalizePath(rule.target)` invokes the strict approved-map fragment validator before the walk establishes region involvement.

Boundary reproduction: a passing `/old -> /new` region plus the exact Cloudflare example throws `Invalid redirect path: {"input":"/page2/#fragment"}` instead of returning a passing coverage report.

Consequence: an unrelated valid foreign redirect stops verification, breaking the design's foreign-only graph scoping and lenient foreign-rule contract. Preserve authored bytes and use redirect-routing path semantics in the graph rather than approved-map fragment restrictions. The foreign-only test lacks this published destination syntax.

### F4: An external region redirect is omitted from hop counting (Fix, P1)

Location: `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts:261`.

Source: approved `external` rows are an existing product path covered by the retained external-HTTPS fixture. Preserved redirects can lead into a region source, the direction explicitly required by criterion 7.

Trace: the HTTP(S) target check breaks before counting that redirect or recording its winning rule's region membership. External destinations end traversal, but the redirect to one remains a hop.

Boundary reproduction: approved `/old -> https://other.example/new` (`external`), foreign `/incoming /old 301`. Verification returns `PASS`, errors `[]`, for `/incoming -> /old -> https://other.example/new`.

Consequence: a two-hop chain through a region rule passes, violating criterion 7's foreign-to-region direction. Count the external hop and region membership before ending traversal. The criterion test exercises only local region destinations.

### F5: Dynamic rules consume the independent static budget (Fix, P2)

Locations: `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts:179` and `:294`.

Source: [Cloudflare's per-file contract](https://developers.cloudflare.com/workers/static-assets/redirects/#per-file) permits 2,000 static and 100 dynamic redirects, 2,100 combined. These are the limits selected by the binding design and brief criterion 8.

Trace: `staticLineCount = rules.length + foreignTextLines` counts dynamic rules toward the static limit.

Boundary reproduction: two region static rules, 1,998 foreign static rules and one foreign `/d/:id /new 301` fail with `Static redirect rule budget exceeded: 2001 static > 2000`. Actual counts: 2,000 static, one dynamic.

Consequence: a supported file is blocked despite neither budget being exceeded. The report flags the uncertainty; the cited live contract resolves it. Correct plan D5 and the verifier doc with this fix. Preserve the design's treatment of non-three-field foreign text while excluding parsed dynamic rules from the static tally. Current tests never combine a full static allowance with an allowed dynamic rule.

## Verification evidence

Reused current-head evidence because code and proof inputs are unchanged. No full check set was rerun.

- Planned `bun run test:redirect-continuity:fixtures`: `check fixtures-after-typecheck-fix: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/redirect-region/redirect-region/implementation/check-fixtures-after-typecheck-fix-1794995059159-4189185.log`. Read with `akrogon log`: 72 passed, zero failed after the final emitter repair and latest fixture/helper change.
- Required receipt: `issues/verify-runs.jsonl`, run `0ccc8a5b-0773-4f6b-bcff-73415c0e6030`, reviewed head, setup 0, cheap 0. Kept output: `implementation/check-cheap-1794995084875-4190179.log`, read with `akrogon log`; typechecks complete successfully. Earlier TS2339 red is repaired on this head.
- Red-before: `implementation/check-redirect-region-criteria-2-1794994025655-3734844.log`, read with `akrogon log`, records 62 existing passes and ten new failures. Plan records separate deliberate budget/chain breaks. No planned runner, selection or runner configuration was disabled or filtered in the diff. No proof-command correction was claimed or needed.
- Focused diagnostic command: `akrogon run-check --name review-B-boundaries -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && bun "$1"' sh <temporary probe.ts>`.
- Result: `check review-B-boundaries: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/redirect-region/redirect-region/implementation/check-review-B-boundaries-1794995258305-216643.log`. Read back with `akrogon log`. Exported real emitter/verifier, schema-valid maps, real temporary public/dist files, exact cases F1–F5 above. Six failed assertions, two belonging to F1. Setup made no dependency changes. Temporary script/sites removed. The red has the causes traced above, so unrelated-red retry and known-red handling do not apply.

Cloudflare's [redirect syntax, examples, limits and splats](https://developers.cloudflare.com/workers/static-assets/redirects/) read on 2026-11-18. Source issue and follow-up read directly. No network mutation or live proof ran.

## Test-Change trailers

Listed from `5dd899868d339802c8699d38607e74ff25155d41..HEAD`. All name `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts`:

- `29982b2724`: ten new cases citing #675 criteria 1–9, marker agreement and `redirect-region-criteria-2`. Accepted with red-before evidence.
- `cfe6d34e18`: region-wraps fixtures and expected emission bytes, moves orphan-source content inside the region, removes unused `sortedLines`, citing #675's region contract. Accepted: old whole-file expectations contradict the required owned-region outcome and old negative assertions remain.
- `53fe81206d`: auto-wraps only marker-free lists, preserving the stray-end fixture as supplied. Accepted: the cited malformed-marker scenario requires that exact input layout, with no expected outcome change. Current proof ran after this helper change.

Reviewed against installed `src/test-files.ts`'s path rule. No old case or regression assertion was deleted. Removed helper has no remaining caller. Two emission assertions now check exact ordering and pass, so this is not a current defect. No test mocks the emitter/verifier. F1–F5 identify concrete missing boundary coverage.

## Documentation and operator actions

Both changed behavior pages were reviewed, with unchanged entry-point/consumer contracts. Their equivalence and budget claims share F1/F5 and need correction with those fixes. No changed AREA.md requires a path listing. No further dead pointer or behavior-doc defect found in the affected entry points. No operator-only action required. No reusable Nit remains.


## 2026-11-18 check.repair B

Started from reviewed head `522589192f01968da07e338c0e1812f071b4d81b`. Read both initial reviews. Six distinct product fixes, with A F1 = B F4 and A F2 = B F5. No locked brief/design change, test-expectation correction, live action, recorded model choice or proof-command correction was needed. Appended one dated Implementation notes line to plan.md for requirements narrowed or omitted by D2b/D4/D5, citing brief criteria 4, 7, 8 and recovery-shape foreign-line leniency. No other plan text changed.

Each finding has its own committed boundary regression followed by its own fix commit. Every red and green command below ran the planned `bun run test:redirect-continuity:fixtures` through `akrogon run-check`, preceded by the configured locked setup. Read every cited log back with `akrogon log`. Each red completed with exactly its new regression failing and all earlier cases passing. Each following green passed all then-current cases. No unrelated-red retry or known-red disposition applies.

| Finding | Regression commit | Fix commit | Red evidence | Green evidence |
| --- | --- | --- | --- | --- |
| B F1 | `b21a61961` | `2be265cde` | `check repair-B-F1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/redirect-region/redirect-region/implementation/check-repair-B-F1-red-1794995535918-359376.log` | `check repair-B-F1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/redirect-region/redirect-region/implementation/check-repair-B-F1-green-1794995556293-372146.log` |
| B F2 | `eafbeffad` | `5be852b35` | `check repair-B-F2-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/redirect-region/redirect-region/implementation/check-repair-B-F2-red-1794995588223-376637.log` | `check repair-B-F2-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/redirect-region/redirect-region/implementation/check-repair-B-F2-green-1794995606211-378860.log` |
| B F3 | `d4030b0a7` | `485878a5e` | `check repair-B-F3-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/redirect-region/redirect-region/implementation/check-repair-B-F3-red-1794995626059-381617.log` | `check repair-B-F3-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/redirect-region/redirect-region/implementation/check-repair-B-F3-green-1794995634876-383042.log` |
| B F4 / A F1 | `fab2a6774` | `7b63cb2db` | `check repair-B-F4-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/redirect-region/redirect-region/implementation/check-repair-B-F4-red-1794995657688-388775.log` | `check repair-B-F4-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/redirect-region/redirect-region/implementation/check-repair-B-F4-green-1794995667721-391131.log` |
| B F5 / A F2 | `22fe8b072` | `05f9511c6` | `check repair-B-F5-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/redirect-region/redirect-region/implementation/check-repair-B-F5-red-1794995687913-396662.log` | `check repair-B-F5-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/redirect-region/redirect-region/implementation/check-repair-B-F5-green-1794995698786-398356.log` |
| A F3 | `26390b685` | `8812d05e8` | `check repair-A-F3-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/redirect-region/redirect-region/implementation/check-repair-A-F3-red-1794995735773-407115.log` | `check repair-A-F3-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/redirect-region/redirect-region/implementation/check-repair-A-F3-green-1794995750664-410577.log` |

Repairs:

- B F1: compares the three rule fields, preserving the original foreign bytes. Both emitter conflict and verifier duplicate paths were repaired. Removed the obsolete text-only comparison field. Updated the two behavior docs.
- B F2: matches escaped literal text, splats and named placeholders without discarding separators. Reproduces #675 suffix splats, empty splat matches and placeholder slash boundaries. Also resolves A N2 in the same matcher; no separate Nit remains.
- B F3: strips destination fragments only for graph traversal, so valid foreign fragment destinations pass while fragment-bearing paths into the region still expose loops. Resolves A N1: its premise that Cloudflare refuses fragment destinations is contradicted by the published /page/ /page2/#fragment example already cited above.
- B F4 / A F1: counts an external redirect and its region membership before ending traversal, retaining the terminal URL in the chain report.
- B F5 / A F2: removes parsed dynamic rules from the static tally, preserving the design treatment of foreign text. The new case passes both full allowances together, 2,000 static plus 100 dynamic. Updated the verifier doc.
- A F3: starts walks at foreign dynamic sources as well as exact sources, excluding dynamic patterns from exact-source lookup so the first matching dynamic rule wins. New cases cover splats, placeholders, dead duplicate rules, overlapping-rule precedence, static exceptions, rewrite termination and foreign-only paths.

The final planned fixture run reports **78 passed, 0 failed**, including the original 72 cases B did not author. Existing assertions and expectations were unchanged. Every regression commit has its exact-path Test-Change trailer with the review finding and its real source. Reusable Nits retained: none. Operator actions: none. Handed to A: none. No live/paid actions or grant counts. No temporary helper files were created in this repair.

Final repaired head: `8812d05e892883cb6ba7ecdaa774a7692bceae4e`. `akrogon verify` returned **green**, receipt run `2d4a5939-b9fa-4955-8603-2bd5911a4ce4` on that committed head, setup `0`. `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/redirect-region/redirect-region/implementation/check-cheap-1794995792284-415729.log`. Read the kept check output with `akrogon log`; skills and hooks typechecks completed. No merge_checks run by this repair seat. No code changes after the final green planned fixture run. The worktree is clean. All initial Fixes repaired; no A handoff or operator action remains. Moving to merge.
