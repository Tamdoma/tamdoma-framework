# verify-scoped-collapse — implementation report (2026-12-07)

Mode: `implement: inline`, serial-solo, no plan/review pass (cut-order.md correction 2026-12-07).
Seat rules honored: no full verify, no build/boot/browser tests; lane runs stopped when the watch
ordered it (the one sequential lane pass already in flight had completed green).

## What changed and why

**Scripts rewired** (package.json: 268 → 180 scripts, 91 removed). `framework:verify:core` is one
parallel `--no-exit-on-error` member list: `hooks:selftest` + 36 `test:lane-*` area lanes + 82 custom
runners, every member direct. No `--sequential` member, no heavy chain: `framework:core-heavy`,
`core-lane-a..c`, `rest-a..d` and every pure-buntest script name are gone (their files are
lane-covered). Lanes are one `bun test --timeout=10000 --isolate --path-ignore-patterns=**/*.spec.*`
invocation over `./` folder prefixes; the only per-lane ignore beyond spec is cf-pages-deploy's
on-demand smoke file. `hooks:selftest` covers all of `.claude/hooks/tests/` at `--timeout=10000`.
Cheap is objective-only: the five new `check:*` scripts, contracts, typechecks, lint, scans,
`test:schema-version-bumps`, `test:stop-census` (kept as a direct cheap token for
`release-build.ts`'s string split — design consumer note), the two secret-env validators.
Every custom runner (88 scripts) runs under `timeout <n> sh -c '<original body>'` — 60 s default,
120 s for `test:factory-update` (its measured chain wall was 3.61 s; the factory-update leaf's own
limits justify the headroom). Design note: the design named the wrap inside `run-verify-stages.ts`
as the means; the body-local `timeout` wrap covers every invocation path including direct
`bun run`, and the stated result (every custom runner runs under `timeout`) is what the brief
tests. Recorded per the locked-decisions rule.

**Lanes-by-area mapping** (open-for-plan answer, recorded in implementation/notes.md): one lane per
skill/workspace folder holding tracked `*.test.*` files, plus `.claude/workflow/scripts/` and
`integrations/`. The `verify-area-lanes` serial scripts folded into their area lanes exactly as the
lane-shape correction requires.

**K1**: preload sets `TAMDOMA_REFUSE_BUILD_BOOT_BROWSER=1` and prepends the tracked
`.claude/hooks/k1-stubs/` (7 shims: astro, wrangler, workerd, playwright, chromium, vite,
lighthouse, each exit 1 with a refusal line) to PATH in every `bun test` process.
`run-verify-stages.ts` sets the same flag and PATH for custom runners, resolved from the script's
own location so a stage spawned from another cwd still gets the surface. In-process refusals added
before any side effect: `launchTestBrowser` (browser-owner), `startLocalEmDash` +
`startProductionEmDash` (kit `local-dev.ts` and the byte-identical emdash-kit copy),
`build-entry.ts` (moved to the top of main: the whole entry refuses under the flag).
`bun run` prepends a lane's own `node_modules/.bin` ahead of the stubs — the in-process refusals
are the primary wall, PATH the net, exactly as the design concedes (a full-path spelling misses K1;
K2 is the net).

**K2**: every `bun test` invocation in every script carries `--timeout=10000`; `check:test-timeouts`
fails a script `--timeout` over 10000, a `bun test` with no timeout, `--pass-with-no-tests`
anywhere, or a per-case timeout over 10000 in a tracked test file, including multiline closing
arguments and named options objects. No exception list. Per-case
overrides found in the tree and removed in this diff: 6 in `write-satellite-content/test/
chrome-gate.test.ts` (measured padding — the cases pass in 1.77 s), 2 × 120000 in
`end-offer.test.ts` (went with the two deleted browser cases), one in `prereq-fails.test.ts`
(reduced; spawn-level timeouts on child processes are process guards, not case timeouts — out of
the scan's scope, documented in the check).

**K3**: `check:test-census` compares per-area tracked `*.test.*` file count and summed line count
at HEAD against the merge-base of `AKROGON_BASE`, one `git cat-file --batch` for content. A rise in
either count fails cheap unless the diff (or untracked working tree) carries a non-empty
`.claude/test-growth/*.md` naming that area verbatim. Fall passes free. Unset/failed base prints a
skip and exits 0. This leaf's own reason file is `.claude/test-growth/verify-scoped-collapse.md`.

**Size check**: `check-test-data-size` fails a tracked file over 512 KB under test/, tests/,
fixtures/, recordings/, snapshots/ dirs (test source and issues/ excluded) unless listed in
`.claude/hooks/tests/test-data-size-exceptions.txt`. The exception file carries the 4 permanent
technical-SEO CSVs (byte-identical to main, technical-seo-cap correction), the walk-control
transcripts until lean-walk-control, and the three mockup-video media deliverables the live media
tests read (N1-waiting), each with its reader.

**Proof-runner check**: `check-proof-runners` fails any tracked `run-*-proof.{ts,mjs,js}` outside
issues/ that no test file, verify step or recording stamp (meta.json/evidence.json/PROVENANCE.md)
references. All 5 surviving runners pass on the tree.

**Wiring check**: `check-verify-wiring` owns static ownership: every tracked `*.test.*` file
(outside issues/) executes in exactly one verify-closure step or sits on `verify-on-demand.txt`
(and never both); each `kept-spines.txt` entry resolves to an executing lane; lane shape rules
(`./` roots, spec ignore, timeout 10000, no `--pass-with-no-tests`, no `--sequential` in core).
Shared mechanics live in `.claude/hooks/scripts/verify-lanes.ts`. `verify-aliases.test.ts` is
trimmed to the staged-runner behavior cases (the root-state-guard wrapper properties, stage
ordering, lane attribution, failure reporting, the K1 lane-env case) per the design's ownership
line — `verify-scope-gate` adds its cases there.

**On-demand pruning + door items**: the four reduced spines (schema, csp, composition,
media-intake) are off `verify-on-demand.txt` and back in merge verify through hooks:selftest —
measured in-seat: 0.77 s / 2.0 s / 0.72 s / 4.1 s green. With them: build-routes (222 ms),
page-map-bindings (21 ms), wireframe-readers-move (804 ms), `_shared` check-site-design files
(0.7 s and 24.4 s — every case individually under 10 s), emdash add-offer-publish/end-offer/
launch-sequence (fast after the browser-case cut below), test-verify link-style/site-capture/
text-contrast reuse files, write-satellite-content/verify-network (4.2 s, 168 cases). Still
on-demand: real-cloudflare (env smoke), record-expectations (renderer sweep), the delete-verdict
runners recordings name, verify-variant-parity/review-variants (product scripts), the three
hook-lane-trim-area drivers run inside protected hygiene cases. The three factory-update paths
(`admin-factory-update/test/run-fixtures.ts`, `root-lock.fixtures.ts` — root-lock-staged was merged
back into it by 478bd694f8 — and `root-lock-shared.ts` as its shared half) joined the K1 proof:
scanned clean of every stubbed-tool spelling (they spawn `bun install`/git only); their runner
carries the 120 s timeout wrap; recorded in the criterion-10 output.

**rerun #1015**: `rerun-named-failures.ts` gains `setupFailureSuite`: a title ending in
` > (unnamed)` resolves to the owning file and reruns it with an explicit `./` path, the lane's
flags and no `-t` filter. Red-before captured before the fix (`capture-rerun-unnamed-red-before-*`,
`check-rerun-unnamed-red-before-*`: exit 1, "no framework:verify bun test script holds a file
naming: alpha suite > (unnamed)"); green-after in the rewritten `rerun-named-failures.test.ts`
(`check-rerun-lanes-green-*`). The lesson line is retired: LESSONS.md:234 removed, history file
carries `Applied 2026-12-07 by .claude/hooks/scripts/rerun-named-failures.ts:setupFailureSuite`.

**Cases cut under criterion 13** (failing on the tree under K1):
- `end-offer.test.ts` "captures of the other routes" (2 cases): each drives a real browser through
  `captureRoutes` (browser boots inside `endedChecks`'s unchanged-routes comparison; pre-K1 they
  passed in ~1.9 s of browser time). `cut-heavy-emdash` rewrote the file and kept these as
  "in-process capture cases" — the port-0 site double is in-process, the browser is not; the leaf
  missed it. Dropped with their redundant-in-spirit coverage: the unchanged-comparison logic is
  covered browser-free in dev-cf-workers-deploy's unchanged-output tests; the browser revalidation
  interaction itself has no fast replacement and goes with the door's rule. Test-Change line in
  the commit.
- `emdash-kit/baseline.test.ts` readiness case: drives `startLocalEmDash` with a bunx substitute
  and port-0 socket; scoped the K1 escape (`TAMDOMA_REFUSE_BUILD_BOOT_BROWSER=0` set/restored
  around the call) since it never touches the real toolchain.
- `scratch-root-inventory.test.ts`: widened scan exposed lane roots pulling product scripts into
  the import closure; corrected the audit's `bun test` directory expansion to contribute only
  `*.test.*` files (what bun actually runs), keeping the audit's strength for real test writes.

**Docs/edits for removed names** (criterion 8): `hooks/AREA.md` (selftest/wiring description),
`emdash-runtime-guide.md` tests section, `promotion-map.test.ts` wiring assertion (now lane-based),
`prereq-fails.test.ts` comment, `hooks-verify-chain.test.ts` unchanged (all its members survive).

## Proof results

Recorded through `akrogon run-check` (logs in this folder):

- C1 wiring check: red on unwired file (`check-wiring-red-unwired`), red on double-covered file
  (`check-wiring-red-twice`), red on unresolved kept spine (`check-wiring-red-spine`), green on the
  tree (`check-wiring-green-tree`: 755 tracked test files, 36 lanes).
- C2: `check-bun-empty-root` — Bun exits 1 "did not match any test files" on an empty root; no
  `--pass-with-no-tests` anywhere (scan, zero hits). Per-criterion door read of per-root execution
  is a land-log step.
- C3: `check-release-build-cheap-proof` — a scratch release build's consumer `framework:verify:cheap`
  holds no `test:stop-census` token and no script key. All required scripts exist; rest/core-lane/
  serial names gone (asserted in-repo).
- C4: current named retries across the real emdash and satellite-network lane bodies execute their
  selected cases and markers (`check-b-repair2-two-area-green-1796647021927-652897.log`). A wrong
  title filter makes the same proof red (`check-b-repair2-two-area-break-1796647022138-652995.log`).
  The earlier unnamed-setup lookup red-before remains recorded. B's corrected existing case now
  observes the target setup actually executing, its failure exit and the unrelated file's absence.
  It is red on the bare-path repair (`check-b-repair2-rerun-red-1796646931097-649548.log`) and green
  with the explicit `./` path (`check-b-repair2-rerun-green-1796646948970-650497.log`, 2 pass).
  Removing that prefix again turns the same case red
  (`check-b-repair2-rerun-deliberate-break-1796646994399-651995.log`). The earlier A capture did not
  assert target execution and is superseded by this proof.
- C5: `check-size-red-600k` (exit 1 naming the planted 600 KB file), `check-size-green-tree` (exit 0).
- C6: `check-proofrunner-red` (exit 1 naming the unreferenced runner), `check-proofrunner-green`
  (referenced runner passes), tree green (5 runners all referenced).
- C10 K1: the original `check-k1-criterion10` capture was 12 pass / 6 fail, not the previously
  claimed 18/18. B's replacement capture is 19 pass / 0 fail
  (`check-b-repair-k1-green-1796645405055-185826.log`): all 7 PATH stubs, `npm run build`,
  `bun run build`, `wrangler dev`, browser-owner, both launchers in both kit copies and the actual
  build-entry CLI. The launcher cases observe zero spawn/write/mkdir calls. Disabling the guards
  in scratch source copies makes all six launcher cases fail with effects intercepted
  (`check-b-repair-k1-deliberate-break-1796645409143-186192.log`). The full-path
  `node node_modules/astro/bin/astro.mjs build` and populated-package `bunx astro build` are
  demonstrated with harmless fixture tools and named not covered. The design assigns K2 as their
  time net; F1 is resolved by the repaired timeout scan. Custom runner under run-verify-stages sees flag + stub
  (`check-k1-custom-runner3`: `astro-in-runner exit=1 k1-stub`).
  Factory-update paths scanned clean of stubbed-tool spellings (they spawn bun/git only).
- C11 K2: `check-k2-red-scripttimeout`, `check-k2-red-notimeout`, `check-k2-red-percase2` (object
  shape), `check-k2-red-trailing` (}, 60000) shape) all exit 1 naming the violation;
  `check-k2-red-slowlane` — a planted 11 s case fails its lane at exactly 10001 ms. Every custom
  runner's limit: 60 s, 120 s for test:factory-update (88 wrapped scripts, asserted in-repo).
  After review F1 the scanner is paren-aware and classifies every `timeout:` binding and trailing
  numeric argument against its innermost open call: testish calls are violations, child-process
  spawn calls (the only legitimate over-ceiling binding, since a synchronous child cannot be
  preempted by the runner) are exempt, timers and helper numeric args are exempt, and any other
  binding (a bare or constant timeout object a case later passes) is a violation. The six-shape
  proof matrix with the two exempt counter-shapes: `check-a-fix-k2-shapes` exit 0. The live tree
  pre-fix was red naming all 5 surviving overrides (`check-a-fix-k2-red-live-tree2` exit 1);
  the fixed tree scans green (`check-a-fix-k2-green-tree` exit 0, 755 files). The overrides were
  measured padding — deferred-gates-enable 3.7 s, finding-records 4.3 s, playback-launch-failure
  2.4 s against their 10 s ceiling — and are removed in the repair commit.
- C12 K3: `check-census-red-rise` (rise, no reason file → exit 1), `check-census-green-reasoned`
  (reason file in the same diff → exit 0), `check-census-green-fall` (exit 0),
  `check-census-skip-nobase` (printed skip, exit 0), `check-census-red-oldreason` (the leaf's own
  committed reason file does NOT cover a new rise → exit 1).
  B refreshed the stripped-consumer proof from final source 3e1f9dcfb67afe611faac879a89c348526a7616c:
  `akrogon verify --sha 5a2b3595cda362c351f513a4ee27b9bd793e0a38` is green
  (`check-cheap-1796647080676-655008.log`). Its tree is identical to actual stripped release
  c4a86cebde637740190c25d93a66c7c457eb31fc, with a source ancestor attached solely to supply the
  configured producer gate's valid merge base. Forcing only the census success exit to fail makes
  the same complete cheap command red (`check-cheap-1796647108594-660091.log`, snapshot
  79c845fe99e7d54618471d88d1ce68dfb78d3d87). The proof-command correction and tree identities are
  recorded in review-B.md.
- Cheap green in-seat: `implementation/cheap-green-seat.log` (`bun run framework:verify:cheap`
  exit 0 with AKROGON_BASE set).

Named-file lane validation before the watch's order (the single in-flight sequential pass):
emdash, astro, emdash-fleet, satellite-network, satellite-content, satellite-cadence,
satellite-plan, satellite-anatomy, workflow, integrations, shared, analytics-config all green;
`hooks:selftest` green (5817 pass, 58.6 s) after the scratch-root-inventory fix. Remaining lanes
are deliberately unproven in-seat per the seat rule; the land verify owns them.

## Known limitations

- K1 misses full-path tool spellings and in-process library loads that bypass the four launcher
  surfaces (design-conceded; K2 is the net).
- Two custom runners outside the verify closure (`test:invariant-adherence`, `test:cast-draft-changelog`)
  drive on-demand files and keep no timeout wrap; the closure membership is what the design's K2
  line binds.
- `test:journey-diffusion`, `test:route-verdicts` and other scripts outside the verify closure were
  left as they are, with `--timeout=10000` normalization applied to their `bun test` invocations.
- merge-verify wall time before/after and the post-cut red-rate comparison are door steps after
  landing (regrowth 2a, flaky T1), as is the per-root execution read (criterion 2/10 land-log lines).

## check.fix pass 1 (2026-12-07)

Reviewed head: 7c8b782faffda11714a527cec7b36b2e794290ca. Base unchanged (f23a137e5e, no rebase
needed — main has not moved). F2 was closed by B in check.repair; A repaired the two handed
code-plus-proof pairs:

- F1 (K2 scanner): `.claude/hooks/scripts/check-test-timeouts.ts` rewritten with a paren-aware
  classifier (masked strings/comments, bracket pairing, innermost-call resolution). Red-before:
  `check-a-fix-k2-red-live-tree2` exit 1 on the live tree naming the 5 surviving overrides
  review-B listed. The override values removed: `SLOW` 120000 in deferred-gates-enable (7 uses)
  and finding-records (2 uses), three `{ timeout: 150000 }` per-case objects in
  playback-launch-failure; all three files re-measured green well inside 10 s (3.7/4.3/2.4 s) —
  stale padding, no case needed the time. Shape proofs: `check-a-fix-k2-shapes` exit 0 (six red
  shapes named, spawn guards/timers/helper args green); `check-a-fix-k2-green-tree` exit 0 on the
  fixed tree. The report's runtime-net claim is corrected above: explicit per-case timeouts
  override the lane default, which is exactly why the scan must catch them statically.
- F3 (file-scoped setup retry): `rerun-named-failures.ts` resolves the owning file of the suite
  title and runs `bun test` with the lane's verbatim flags against that file only; the lane script
  itself is no longer rerun for `(unnamed)` titles. Red-before: review-B's
  `check-review-b-unnamed-file-scope` exit 1 (whole-lane retry executed the unrelated file).
  Green-after: `check-a-fix-rerun-filescope-green` exit 0 — the rewritten case asserts the
  file-scoped command, lane flags intact, no `-t`, no lane-script rerun, and the unrelated file's
  marker absent. Explicitly named whole-script failures keep their behavior.

Repair commit: b172483182038422050a566ac222d6d820eb4725 (before: 7c8b782faffda11714a527cec7b36b2e794290ca).
`akrogon verify` on the committed head: green — `check-cheap-1796646555410-617129.log`.
hooks:typecheck exit 0. check:test-census exit 0 on the new head (the reason file already names
the .claude/hooks area; the rerun test's rewrite was inside the leaf's declared areas).

## check.repair pass 2 (2026-12-07)

B repaired the file-dispatch defect and its observation gap in F3. The existing case now proves
the target setup executes, fails as intended and leaves the unrelated file unexecuted. Corrected
test commit: 9b8a90cf7e76e9c5fd290515455c93dbf4209cdc. Product fix commit:
3e1f9dcfb67afe611faac879a89c348526a7616c, adding the explicit `./` prefix to Bun's file argument.
The corrected case is red before the fix, green after it, and red under a deliberate prefix
removal. F2's named two-area retry and stripped-consumer proofs are refreshed above. The full
correction evidence, source audit and unchanged-proof decisions are in review-B.md.

Final committed-head `akrogon verify` is green:
`verify cheap: 0 implementation/check-cheap-1796647141931-663081.log`.
F1, F2 and F3 are resolved. B's product-code/proof pair count for this visit is 1.


## check.repair pass 3, red merge (2026-12-07)

The previous merge attempt is red, not ready: run 72081a0b-bb33-49ed-b207-bd0ce853b077 on rejected head 3e1f9dcfb67afe611faac879a89c348526a7616c, base f23a137e5e092bbda666810212edde51f8cd90a0. Kept command/output: bun run framework:verify, exit 1, check-verify-1796647509098-670797.log. It has six browser contrast failures, nine browser join-prep failures, the staged K1 assertion and an accidentally included live Cloudflare proof. The live proof's own log confirms delete plus authenticated 404/10007 absence. B did not rerun it.

B fixed F4's inherited PATH ordering with proof commit bb38a5afba6fb84ee0c3e23080401e1200a42fd5 and product commit 8ecaab0c582641c275b7b924f144278a1a0b4b23. The existing seven staged-runner cases are red before, green after and red on deliberate reversion. Kept logs: check-b-repair3-k1-order-red-1796647878219-1213165.log, check-b-repair3-k1-order-green-1796647916511-1219346.log and check-b-repair3-k1-order-break-1796647967254-1222339.log. The fixture adds Bun's actual inherited node_modules/.bin ordering and preserves every assertion.

B reopened F1: the earlier regex scanner missed numeric separators, arithmetic, trailing commas and named numeric constants. Commit 9cf2b544b8586c79b362f18c8becd173c6992f89 uses the installed TypeScript parser and reduces 31 fast-case limits across eleven files to 10000, preserving cases and assertions. The 20-shape recorded scanner matrix fails on the rejected scanner, passes on the repair and fails under a numeric-evaluation break: check-b-repair3-k2-complete-{red,green,break}-*.log. The ten directly reduced files pass 69 tests/737 assertions in check-b-repair3-k2-reduced-files-1796648058120-1236202.log. The five fixture-install cases pass in check-b-repair3-fixture-install-1796648235802-1250285.log. Hooks types pass in check-b-repair3-final-types-1796648271538-1251717.log.

F5/F6 remain with A to redo the contradicted fast-survivor and live-lane keep/cut choices under criterion 13, preserving required fast only-catchers. The final source audit is intentionally red on exactly their seven limits: check-b-repair3-k2-final-tree-1796648306932-1253693.log. cut-heavy-hooks-shared and cut-heavy-astro-deploy missed these browser paths, and cut-heavy-astro-deploy missed the live file. The report's earlier fast-survivor claims are superseded by this actual K1 trace. No K1 escape or timeout exception was added.

The current stripped-consumer proof must be refreshed after A's cuts, since K2 changed. The prior 3e1f9dcf consumer receipt remains historical evidence only. Full commands, before/after identities, correction sources, unchanged-proof decisions and the two-item handoff are in review-B.md. B's final head is 9cf2b544b8586c79b362f18c8becd173c6992f89, worktree clean. No leaf receipt/full verify was run for this check.fix handoff. Pair count is 2. No operator action is open.

Recorded failing output includes `refused: launchTestBrowser under TAMDOMA_REFUSE_BUILD_BOOT_BROWSER` and `media-range-live: FAIL (cold coverage unproven: no first ASSETS fetch recorded MISS)`.

The narrow F4 reproducing/rerun command is `bun test --timeout=10000 --isolate ./.claude/hooks/tests/verify-aliases.test.ts` through the named run-checks above, in the leaf worktree. Before product: rejected 3e1f9dcf with only corrected test bytes (committed as bb38a5afba). After product: 8ecaab0c58, same test bytes. Base f23a137e5e throughout. Red is 6 pass/1 fail, green is 7 pass/0 fail/32 assertions. The K2 matrix's before scanner is read verbatim from rejected 3e1f9dcf, and its after scanner is identical to final 9cf2b544b8. Its scratch inputs and 20 cases are unchanged between runs. Both product repairs therefore retain red-before evidence from the rejected product, not just a green rerun.

## check.fix pass 3 (2026-12-07) — the red merge exit

Reviewed head before repair: 9cf2b544b8586c79b362f18c8becd173c6992f89. Base unchanged
(f23a137e5e). The land run (attempt 0ec54fd3) ran `bun run framework:verify` red with 17 failing
titles; B repaired the F1 scanner (TypeScript parser) and F4 (unconditional stub prepend) in
pass 3 and handed F5/F6 to A as recorded-choice redos. Repair commit:
c9a327784f2351cad15f67ae4a732cadcfe22df3.

### F5: the fast-survivor readings were wrong — redone decisions

The land evidence showed both readings wrong: the "fast" contrast measurements were failure-fast
times (the browser launch makes the cases fail in milliseconds), and the join-prep cases drove a
real browser inside `prepareJoin` after `cut-heavy-astro-deploy` rewrote only their fixture
builds. Redone per case:

- **link-style-findings / text-contrast-reuse (6 cases, 2 files)**: browser-inherent end-to-end
  proofs of `measure-text-contrast.ts` — the measurement IS rendering. Under scoped-verify L1 no
  recurring test drives a browser; the capability was proven at build time. They return to
  `verify-on-demand.txt` with the reason recorded, and the lane ignores them by exact path. Their
  per-case 300 s/240 s paddings are stripped under K2 (no exception list); manual runs carry the
  timeout on the `bun test` CLI. Contrast rendering verdicts have no fast in-merge replacement —
  the only browser-free residue would be HTML parsing already covered indirectly; recorded loss.
  Cut leaf that missed them: verify-scoped-collapse itself (my door-item measurement read
  failure-fast times as pass times).
- **form-delivery "runs the real check" cases (3 cases cut)**: the suite's only positive-path
  browser proof of `verify-form-delivery.ts`. Cut under Q1/L1 — the capability's end-to-end proof
  is a one-time build-time record, and the negative wiring (`FORM_DELIVERY_FAILED` halts,
  dist-missing, dry-run skips, dist-root plumbing) stays covered browser-free by the stubbed
  cases. `verify-form-delivery`'s own tests cover CLI edge and classifier logic browser-free.
  Recorded loss: boot-to-report integration of the form checker. Cut leaf that missed them:
  cut-heavy-astro-deploy.
- **join-prep orchestration cases (6 cases reduced, not cut)**: these test `runJoinPrep`'s
  capture-compare-halt wiring, not the browser; the fixture builds are already real (`bun emit.mjs`
  copies `src-site`). The browser was incidental — `prepareJoin` captures through `captureSite`.
  Fast replacement in the same diff: `PrepDependencies` gains a `captureSite` seam beside the
  existing `verifyFormDelivery` seam; the six cases inject the browser-free dist reader the file
  already maintains (`captureFixtureSite`). Assertions unchanged. Proof: deliberate break
  disabling the seam fails exactly the same six cases in-seat; green after
  (`check-a-fix3-joinprep-seam-green` exit 0, 258 pass in 7.05 s). `FORM_RECEIPT_MISSING` already
  passed throughout (it halts before the capture).

### F6: the Workers lane live proof

The leaf's whole-folder lane mapping picked up `test/live/media-range-live.test.ts` — a one-time
L1 proof against real Cloudflare under another leaf's grant G3b, completed and cleaned up. Merge
verify never deploys outside services. The lane now ignores it by exact path, and it is listed
on-demand with the evidence note. Its trailing arithmetic case timeout (`15 * 60 * 1000`) is
removed under K2; the inner spawn guard for the live chain remains as a legitimate child-process
timeout. The in-merge media-range checker logic stays covered browser-free by
`media-checker.test.ts` (16 pass). Cut leaf that missed it: the whole-folder mapping is this
leaf's own defect, caught by the land run.

### Proofs this pass

- `check-a-fix3-joinprep-seam-green` exit 0: deploy-core.test.ts 258 pass / 0 fail (7.05 s).
- Deliberate seam break in-seat: exactly the same six cases fail as in the land run; reverted.
- K2 final tree: `check-a-fix3-k2-final-green` exit 0 (755 files scanned; the seven F5/F6
  violations B left intentionally red are gone with the case dispositions).
- Wiring green after both lane ignore additions.
- C12 consumer-cheap refresh on the current head: release built on a non-sparse clone at
  c9a32778 (release commit 11fc3acffbdf1e6b8993edc1ab949881554781ee, tree
  655b280b57bb537d2066009a9e810a24836c4176; no issues/, no scoreboard, no stop-census key/token).
  Snapshot fbf8bc973d204679607c2a6c6c8ffb27dd5104aa attaches the identical release tree to the
  source head for the producer gate, exactly as B's pass-2 correction. `akrogon verify --sha
  fbf8bc97…` green: `check-cheap-1796649990481-1355392.log` exit 0. Deliberate census break
  snapshot 73b26747b593ef1a8dd22004f897b25c16dade37 (only the census success exit inverted):
  `check-cheap-1796650026500-1357188.log` exit 1, only census fails, all other members complete.
- Leaf receipt: `akrogon verify` on c9a327784f2351cad15f67ae4a732cadcfe22df3 green,
  `check-cheap-1796650071338-1359320.log`. hooks:typecheck and skills:typecheck exit 0.

The full merge suite stays with the land run; no lane or area runs were repeated here beyond the
single named deploy-core file the repair owns.


## check.repair pass 4 (2026-12-07) — F2 kept seam proof

F2 is repaired without any committed file or case change. Current head stays c9a327784f2351cad15f67ae4a732cadcfe22df3, source base f23a137e5e092bbda666810212edde51f8cd90a0. Exact accepting command in every run: `bun test --timeout=10000 --isolate ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, through akrogon run-check in the leaf worktree. All 258 current cases, assertions, helpers, fixtures and flags remain identical.

- `check b-repair4-seam-red-before: 1 implementation/check-b-repair4-seam-red-before-1796650536553-1737136.log`: only deploy-core.ts is temporarily restored to exact rejected-land 3e1f9dcfb67afe611faac879a89c348526a7616c bytes (the same product blob as pre-A 9cf2b544b8). 252 pass / 6 fail in 4.82 s. This supplies the rejected-product reproduction using the current accepting cases.
- `check b-repair4-seam-deliberate-break: 1 implementation/check-b-repair4-seam-deliberate-break-1796650567237-1740255.log`: only the current optional capture branch is disabled with `if (false)`. The same six cases fail, other 252 pass, in 4.89 s. This replaces the earlier unkept in-seat plant claim.
- `check b-repair4-seam-green: 0 implementation/check-b-repair4-seam-green-1796650579415-1742859.log`: restored c9a327784f2351cad15f67ae4a732cadcfe22df3 product, all 258 pass / 1726 assertions in 4.55 s.

The red output names the same six join-prep failures and `refused: launchTestBrowser under TAMDOMA_REFUSE_BUILD_BOOT_BROWSER`. K1 stayed active and refused before launching a browser. Each mutation wrapper restores exact original bytes in finally, and both red logs confirm restoration. Current worktree is clean. Setup passed first under the configured install lock (check-b-repair4-setup-1796650514133-1736548.log), and all four logs were read back with akrogon log. No real build/browser/live deployment or paid session ran, no new test/helper file was created, and all own proof terminals were removed.

F5/F6 remain with A: their browser/live cases must satisfy the locked Q1/L1 restriction covering on-demand suites. Their existing handoff reasons are in review-B.md. The six join-prep reductions and their proof are complete. Current C12 consumer evidence still applies because no permanent input changed in this visit. No new leaf receipt is run for the check.fix handoff. Pair count is 0, and no operator action is open.

## check.fix pass 4 (2026-12-07) — F5/F6 redone against the full Q1/L1 input

The pass-3 dispositions parked the browser cases on the on-demand list. The re-check identified
the omitted binding input: scoped-verify Taken Q1 bans build/boot/browser tests in "cheap, core
or on-demand suites", and L1 preserves a one-time run record, never a recurring test file. The
on-demand list is exactly such a suite — parking was the harm in a new location. Redone decisions
in commit 17394e6df4d2d148a7efdea38979861c30beb6a4:

- **link-style-findings.test.ts / text-contrast-reuse.test.ts: deleted outright.** Browser-inherent
  end-to-end proofs of `measure-text-contrast.ts` — the measurement IS rendering, and the reuse
  orchestration is CLI-internal behind the browser capture (no exports, no measurement seam), so
  no fast reduction exists short of product surgery the review does not request. Only-catcher
  assessment: the contrast gate is a design/audit correctness surface, not a P1-P11 row or the
  named risk areas (login/access, money/spend, data loss, outside-service contract); the
  outside-service contract row does not apply because the measurement runs against local dists.
  Recorded loss: end-to-end contrast measurement and verdict-reuse coverage in the suite. The
  accepted historical record is the kept land log (`check-verify-1796647509098-670797.log`) plus
  the original leaf proofs in issues/. Cut leaf that missed them: verify-scoped-collapse itself —
  the door-item pass measured failure-fast times as pass times.
- **media-range-live.test.ts: deleted.** The live proof completed under grant G3b; the land log
  holds the five deployments and the authenticated 404/10007 absence read, so cleanup evidence is
  already kept. The instrument `media-range-live.ts` survives as a direct script invocation for a
  toolchain-change replay under L1 (it is not a test file; no discovery or wiring reaches it);
  the live README now documents that invocation. The fast media-range checker logic remains in
  merge through `media-checker.test.ts`. This leaf's whole-folder lane mapping introduced the
  recurring live run; caught by the land.
- Lane exact-path ignores and on-demand entries for all three files removed with them; the lane
  roots cover what remains.

B's pass-4 check.repair closed F2's capture gap independently: red-before on the rejected product
(`check-b-repair4-seam-red-before` exit 1, 252 pass / 6 fail with the current accepting file),
the deliberate seam break (`check-b-repair4-seam-deliberate-break` exit 1), and green
(`check-b-repair4-seam-green` exit 0, 258 pass) — all three through the same runner and args.

### Proofs this pass

- wiring, K2, census, proof-runners green at 752 tracked test files after the deletions.
- Every surviving test-verify lane file re-run by name: file-format-capture, file-url-lint,
  meta-content-coverage, meta-discovery-runner, operator-dispositions, site-capture-reuse,
  site-capture, spaced-checkout, spec-contracts — all 0 fail.
- deploy-core.test.ts re-run unchanged: 258 pass / 0 fail.
- In-seat cheap exit 0; leaf receipt `akrogon verify` on 17394e6df green:
  `check-cheap-1796650914142-1779754.log`.
- No browser, build, boot or live operation ran in this pass; nothing needed one.


## check.repair pass 5 (2026-12-07) — final consumer proof and leaf receipt

F2 is closed on final source 8412640b068d0a393ca4bc60beca6d9bc9a6a156. A's report used the pre-amend SHA 17394e6df4d2d148a7efdea38979861c30beb6a4; both commits have tree b338c6f79ed6c1298ddbbf3d80d2c1e84616b4d8. No branch file or product behavior changed in this visit.

The unchanged release builder ran in a fresh nonsparse temporary Git repository and produced actual release 774604202229a82f25384ce4e506a41fefacb66b. Consumer snapshot c0dd68d76c122be8269e3ef33bec21ee695132f8 attaches the identical release tree 01a01b825e756abb6f6b5599cd669f8f7643466e to the final source head solely for the producer gate's merge-base requirement. This preserves the previously approved proof-command correction and exact-tree equivalence guard. The release/snapshot hold 750 test files, with no issues/, scoreboard, stop-census key/token or deleted browser/live test wrappers. Construction is kept in check-b-repair5-consumer-context-1796651307429-1800968.log.

- `akrogon verify --sha c0dd68d76c122be8269e3ef33bec21ee695132f8`: green, exit 0. `verify cheap: 0 implementation/check-cheap-1796651333254-1801565.log`. All consumer cheap members complete on the final inputs.
- `akrogon verify --sha 8d65ae3c7328de7911f62868cac6ba407dfab805`: deliberate red, exit 1. `verify cheap: 1 implementation/check-cheap-1796651359546-1802897.log`. This snapshot changes only the census final success message/exit into an error/exit 1. Only census fails; every other member completes. The same cases, helpers, fixtures, flags and base run in both proofs.
- Final source-head `akrogon verify`: exit 0, reusing green receipt 9a6bdd07-1193-41de-8113-1641c0ee5b3c for the identical current tree b338c6f79ed6c1298ddbbf3d80d2c1e84616b4d8. Its kept source cheap output is check-cheap-1796650914142-1779754.log, with 752 source test files, all checks green and 15 scoreboard cases passing. The command intentionally reused this receipt rather than executing unchanged checks again.

Setup completed first under the configured install lock, all logs were read back with akrogon log, and temporary repositories/indexes and own proof terminals were removed. The recorded proof objects have no branch/remote refs. No paid session, live mutation, site build, server or browser ran. No merge check/full framework suite ran in-seat. Other accepted done-criterion inputs did not change, so their earlier proofs remain current. Full correction details, identities and unchanged-proof decisions are in review-B.md.

F1–F6 are resolved. Worktree clean at 8412640b068d0a393ca4bc60beca6d9bc9a6a156. No operator action, handed item or Nit remains. Pair count is 0. Ready for merge; the land run owns full verify and the door's per-root read.

## check.repair pass 6 (2026-12-07) — committed K1 executable modes

Red merge d1d1d580-a32a-4c8c-b06e-fe2e04c2e747 rejected 8412640b068d0a393ca4bc60beca6d9bc9a6a156 on base f23a137e5e092bbda666810212edde51f8cd90a0. Its initial log check-verify-1796651552656-1806835.log has three failures. Narrow retry check-verify-1796651559954-1806835.log passes editorial identity and client handover, leaving only the staged K1 case red. The two timeouts are recorded as inconsistent, with no traced leaf or main defect.

F7: all seven K1 stubs were tracked as 100644 despite being locally executable. core.filemode=false hid the mismatch, so earlier local PATH-order proofs missed fresh-checkout behavior. Commit f0e4ef934eaa5d09425ffe565c98285b8d25973a changes only all seven modes to 100755.

- Reproduction: check-b-repair6-mode-red-1796651757319-1982703.log, exit 1. Apply rejected Git modes, run the complete unchanged verify-aliases.test.ts (6 pass, same K1 failure), restore modes in finally.
- Fixed: check-b-repair6-mode-green-1796651794775-1983939.log, exit 0. Same file: 7 pass / 32 assertions. A fresh git archive also proves each of the seven committed stubs executes and refuses, and the exported staged runner resolves the exported stub despite inherited node_modules/.bin preceding it.

Consumer criterion 12 refreshed through the same approved identical-tree/source-ancestor correction: actual release 7d1f612a3ba7f37585293bae29bea88036c74566 and consumer 881cfcec1e3e39176ecb540c0fcc93c7f699c78c share tree 43432d42810fc4fc0b25de1c067f8d56a9fa870e. It has 750 tests, seven executable stubs, no issues/scoreboard/stop-census. Construction: check-b-repair6-consumer-context-1796651830225-1985030.log.
- Consumer akrogon verify: green, check-cheap-1796651858389-1985955.log.
- Census-only break 8733544bd18cb2248214f94069f92c40aef33fed: intended red, only census fails, check-cheap-1796651874080-1987046.log.
- Source akrogon verify on f0e4ef934eaa5d09425ffe565c98285b8d25973a: fresh green, check-cheap-1796651889061-1988143.log, all cheap members complete, 752 tests and 15 scoreboard cases.

No test file or assertion changed. Unchanged proof inputs retain earlier accepted records; details are in review-B.md. All logs were read through akrogon log, temporary repositories and own terminals removed, worktree clean. No external mutation, paid launch, build, boot, browser or full merge suite ran. F1–F7 resolved. No handoff, operator action or Nit remains. Pairs=1 for the command-mode repair plus its additional committed-tree proof. Ready for command-owned merge.
