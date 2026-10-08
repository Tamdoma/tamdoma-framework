# Review B: csp-contribution-compiler

Date: 2026-10-08
Base: `286235e6e7d27ff78da601d7eb83c551466aa106`
Reviewed head: `20eba121826a06053854c6960e22d8c918a20682`
Verdict: **fix**

Initial blind review. Read brief, plan including implementation notes, design, implementation report, affected producer/build/deploy docs and live consumer contracts. Debate is off, so positions/rebuttals are absent as expected. No peer review read. Worktree was clean. No AREA.md changes. No external mutations or credentials required.

## Fixes

### F1: Prep merges source headers instead of shipping the built file

Location: `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:1235-1307,1908` and `subroutines/prep/emit-deploy-config.md:113`.

Real source: normal static `runPrep` on a previously built project whose source `public/_headers` has subsequently changed. The existing prep test at `test/deploy-core.test.ts:2146` explicitly supplies a source-only `/static/*` rule and confirms prep retains it. Thus the emitted file differs from the chosen published build. A source-only restrictive CSP on a route would also survive and block that route despite being absent from the published policy. `loadBuiltHeaders` discards every built block except the first `/*`, then `writePublicHeaders` merges into the current source file. This cannot meet byte-equal file shipping. The `!emdash` condition still skips copying altogether for EmDash, contrary to plan D7.

Hits brief criterion 4, plan D7 and the report's byte-equal claim. The unchanged-source spine case passes because its source file already equals the built file. The modified old merge expectation contradicts the cited criterion rather than validating it.

Repair: copy the selected built `_headers` bytes to `project_root/public/_headers`, including for EmDash. Test source divergence and multiple built rules at the prep boundary. Align the procedure and old merge expectation with criterion 4.

### F2: Fingerprint is recorded but never used to invalidate evidence

Location: `.claude/skills/dev-build-astro/kit/pattern-build-origin.cjs:85-92`, `subroutines/phases/setup.md:88`, and `.claude/hooks/tests/csp-spine.test.ts:470-494`.

Real source: the criterion's post-build edit to forms, analytics, font or embed contributions. The compiler can produce a different hash, but no production consumer compares it with the published record or sends the site back to the build owner. A repository-wide search of non-test code for `contributions_sha256` finds only the writer, the policy type, build-record writer, Worker import comment, and the two explanatory docs. The build verification and prep paths do not read or compare this fingerprint. A changed input therefore leaves old build evidence accepted. Even an explicit fresh write-policy run changes source outputs without marking the existing published evidence stale.

Hits brief criterion 5 and plan D5. Stage 4 asserts only unequal numbers in a separate scratch project, not the required invalidation and return outcome. The docs claim that outcome exists without providing an executable comparison or a concrete mandatory consumer step.

Repair: wire the current-contribution comparison to the owning build-evidence boundary and return a stale result naming the build owner. Prove a post-build contribution change is rejected there, while unchanged contributions remain accepted. This concerns input identity, not the separately excluded effective-policy checker.

### F3: Font contributions revoke same-origin fonts

Location: `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts:46-51,197-231` and `compile.ts:65-79`.

Real source: the normal `phases/font-setup.md` Step 3 flow installs Google families through Fontsource, generating same-origin font files. The note still has `source: google` and `embed_url`. The new writer unconditionally emits `font-src https://fonts.gstatic.com` for that note. For a site mixing local families and provider fonts, the same issue applies. Once explicit `font-src` exists, `default-src 'self'` no longer grants local fonts. The baseline has no `font-src self`, the producer adds none, and the compiler only preserves self for script/style posture.

Concrete CLI probe with the committed spine font note returned:

```text
font-src https://fonts.gstatic.com https://use.typekit.net
```

No `'self'` appears in that directive. The documented local `/fonts/...` and bundled `/_astro/...woff2` requests are blocked. This is changed compiled behavior at the real font-delivery boundary, not a request to implement the excluded effective-policy checker. Hits plan D4's consumption of actual font delivery and brief criterion 2's working fonts policy. Existing tests assert external token presence only.

Repair: preserve same-origin font access when compiling the actual font-delivery grants. Cover the documented Fontsource and mixed local/provider delivery paths. Do not assume a Google note means the fallback external link was used.

### F4: EmDash conversion installs a Worker with an absent required import

Location: `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-worker.ts:31`, live callers `.claude/skills/dev-build-emdash/scripts/write-profile.ts:479,569` and `scripts/export.ts:128-160`.

Real source: the existing `dev-build-emdash` convert route. `subroutines/convert.md` runs write-profile, build-seed, fill-local, crawl-compare, run-gates and export. write-profile copies this changed Worker pattern to `src/worker.ts`, but only writes `src/emdash/security-headers.json`, not the new required `src/emdash/csp-policy.json`. The static project's root policy does not supply that import. This route never invokes the newly documented dev-build-astro setup step. A search of non-test dev-build-emdash code finds no write-policy or csp-policy materialization. Conversion therefore generates an unresolved JSON import and cannot build the Worker. Export's explicit written-path list also omits the policy file, so even adding only a local conversion write would leave the target package incomplete.

Hits brief criteria 6/9 and plan D8's explicit EmDash path. Stage 6 manually copies the missing JSON into a stub project, masking the real producer omission. The patched emdash-kit fixture similarly supplies it by hand.

Repair: materialize the compiled policy through the actual conversion producer and include it in the exported package. Verify conversion and package consumption, rather than only direct kit imports with a manually installed dependency.

## Verification

- `bun test ./.claude/hooks/tests/csp-compiler.test.ts ./.claude/hooks/tests/csp-build-materialization.test.ts ./.claude/hooks/tests/csp-spine.test.ts`: 40 pass, 2 expected todos, 0 fail. Rerun for specific concerns above.
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts --test-name-pattern 'prep (ships the built|merges the built)'`: 2 pass, 263 filtered out. Confirms the source-only rule preservation in F1.
- Real write-policy CLI over the committed font note: exit 0, explicit font-src lacks self as shown in F3. Probe directory removed.
- Reused report evidence for full hooks:selftest, parity, contracts and typechecks. No implementation edits since that evidence, only the trailer commit. No merge checks run in review.
- Criteria 1-3 have fixture/compiler evidence, with F3 exposing a real font-delivery regression outside their token assertions. Criterion 4 is blocked by F1, criterion 5 by F2, EmDash criteria 6/9 by F4. Criterion 7 producer docs remove the retired authority and origins. Criterion 8's recording has real launcher/model provenance, but the spine checks shape separately from its hand-authored compilation input.
- No standalone Nits or operator actions. No lesson file written because this verdict is fix and these concerns require repair.

## Test-Change trailers

The following trailers were inspected against the brief and live kit-copy contracts. New tests/fixtures need no old-expectation justification. Existing fixture migrations and byte-equal kit mirrors follow the retired analytics-header contract and changed kit behavior. The old merge expectation in deploy-core.test.ts is not justified by criterion 4 and is included in F1. No other existing assertion change lacked a concrete source. c7114359c's shortened fixture references are resolved by the full paths in 20eba1218.

- Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/build-origin.cjs byte-equal sync of kit/pattern-build-origin.cjs (repo convention: kit copies are byte-unchanged mirrors)
- Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/security-headers.json fixture CSP aligned to the compiled baseline the emdash worker now serves (leaf brief done-criterion 6: EmDash headers compiled in via src/emdash/csp-policy.json)
- Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/src/worker.ts byte-equal copy of the updated kit/pattern-emdash-worker.ts
- Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts added CSP assertions on redirect and fallthrough responses; no existing expectation changed
- Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/build-origin.cjs byte-equal sync of kit/pattern-build-origin.cjs
- Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/build-origin.cjs byte-equal sync of kit/pattern-build-origin.cjs
- Test-Change: .claude/skills/dev-build-emdash/test/fixture/build-origin.cjs byte-equal sync of kit/pattern-build-origin.cjs
- Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts emit-deploy-config contract row optional input renamed analytics_config_path -> dist_root to match the new declared input per leaf brief criterion 4
- Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts rewrote the four analytics security.headers prep cases to dist_root cases per leaf brief criteria 2/4/6 (deploy ships built headers byte-equal, analytics-free site still ships its policy); the malformed-analytics-INVALID_CONFIG case dropped with the input that produced it
- Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/published-dist/_headers new fixture: published build root header set including a form-action CSP line
- Test-Change: .claude/hooks/tests/csp-build-materialization.test.ts new (in-process build-origin record assertions + doc/worker source assertions, brief-3 criterion 5)
- Test-Change: worker-response.test.ts asserts the compiled CSP header on redirect and fallthrough responses (brief-3 criterion 5c light import)
- Test-Change: emdash-kit fixture gains src/emdash/csp-policy.json (write-policy baseline output); security-headers.json CSP aligned to the compiled header the worker now serves
- Test-Change: .claude/skills/dev-build-emdash/test/fixture-structure.test.ts expectation changed per leaf brief criterion 7 (analytics no longer emits security.headers); cited source: csp-contribution-compiler brief done-criteria 7/1
- Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/analytics-config.yaml fixture migrated to csp_contributions; no assertion depended on the old keys
- Test-Change: .claude/skills/dev-build-emdash/test/fixture/inputs/analytics-config.yaml fixture migrated to csp_contributions
- Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/inputs/analytics-config.yaml fixture migrated to csp_contributions
- Test-Change: .claude/hooks/tests/analytics-config-contracts.test.ts added csp_contributions doc assertions; no existing expectation changed


## check.repair — 2026-10-08

Starting head: `20eba121826a06053854c6960e22d8c918a20682`.
Repaired head: `c20aeb253`.
Read both initial reviews. A has no Fixes. No operator actions or live mutations.

### Repairs and fail-before/pass-after evidence

- F1: test commit `8065d3589`, fix commit `6f665072d`. Added static and EmDash prep cases with a published CRLF/tab/comment/multiple-rule file and a divergent source policy. Before: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts --test-name-pattern 'prep copies all published header bytes'` exited 1, 0 pass / 2 fail. Both expected the published bytes but received the source-only `/new/*` restrictive policy. After: the same cases pass; the expanded filter covering new cases, prior byte-equality, absent input/file and replaced source returns 6 pass / 0 fail. Prep reads raw bytes, writes those bytes, and includes EmDash. Removed the now-unused parser and merge machinery. Updated emit-deploy-config's procedure from merging to copying. Old merge assertion changed because brief criterion 4 explicitly requires byte-equal shipping, not source-rule retention. Test-Change trailer recorded on each affected commit.
- F3: test commit `b30f0c9bb`, fix commit `edb0f08e4`. New CLI case covers a Google/Fontsource note and mixed local/provider fonts. Before: filtered test exited 1, `Expected to contain: "'self'"`, received `["font-src", "https://fonts.gstatic.com"]`. After: whole compiler file returns 17 pass / 0 fail. Font producer declares same-origin font access alongside its external grants. The no-font baseline and pure compiler are unchanged.
- F4: test commit `dcd2bcd88`, fix commit `c20aeb253`. Real write-policy/profile test compiles the fixture input, invokes conversion, compares the Worker policy file bytes with the compiled root policy and checks the export inventory. Before: filtered test exited 1 at `existsSync(src/emdash/csp-policy.json)`, expected true, received false (0 pass / 1 fail). After: full write-profile file returns 12 pass / 0 fail. Conversion copies the build owner's compiled root policy into the Worker's import location; export records that path. The two static conversion fixtures gain actual writer-generated root policy files. The full file exposed an old `security-headers.json` assertion expecting analytics to render CSP, received undefined. Replaced that assertion with the compiled Worker policy comparison, cited to brief criteria 6/7 in the Test-Change trailer. This failure is explained by the leaf's producer/fixture migration, not an unrelated base defect. Updated convert's live instructions to require the existing compiled root artifact.

### Handed to A

- F2: missing planned build-evidence invalidation unit. The fingerprint comparison and stale return to the build owner are absent. check.repair assigns missing planned units to A. This requires wiring current contribution collection to the authoritative evidence consumer, including its inputs and stale routing, rather than changing an existing comparison in place. No plan/design edits made by B. Criterion 5 remains unfulfilled until A proves that post-build changes invalidate evidence and return to the build owner. The existing unequal-hash test is not that proof.

### Verification

- `bun test ./.claude/hooks/tests/csp-spine.test.ts`: 13 pass, 2 expected todos, 0 fail. Stages 1-6 and the missing-contribution red case pass with the repairs.
- `bun run hooks:parity`: 23 pass / 0 fail.
- `bun run contracts:verify`: exit 0, `contracts: ok`, existing backlink warnings only.
- Configured `checks.test` is the parity/contracts command pair above. Configured `checks.test_changed` was run verbatim with AKROGON_BASE=286235e6e7d27ff78da601d7eb83c551466aa106: exit 0, 23 pass and contracts ok. An earlier mistaken `bun run test` invocation found no package.json script and ran `/usr/bin/test` with no arguments (exit 1). Corrected to the configured command text. This was an invocation error, not a failed configured check.
- `bun run skills:typecheck && bun run test:migrate-deploy-workers:typecheck && bun run hooks:typecheck`: exit 0.
- Real write-policy CLI consuming committed stage-1 recorded analytics output: exit 0. Scratch output removed.
- `git diff --check 20eba1218...HEAD`: exit 0. Worktree clean after commits.
- Criteria 1/2: real compiler/spine forms, analytics-on/off, font/embed paths pass. Criterion 3: review-only filtering and forbidden origins pass. Criterion 4: real build/deploy spine plus new divergent-source static/EmDash prep cases pass. Criterion 5: open F2 handed to A, despite the unequal-hash demonstration passing. Criterion 6: Worker response spine and repaired real conversion/artifact boundary pass. Criterion 7: producer doc checks in hooks suite. Criterion 8: recording tier replay plus real CLI acceptance. Criterion 9: spine stages 1-6 pass, with expected unowned stages 7-8 todos.
- No merge_checks run. No additional Nits held by B. Repair finishes through check.fix because F2 remains.

- Final `bun run hooks:selftest`: exit 0, 2311 pass / 2 expected todos / 0 fail, 107.23 seconds. Log: `/tmp/akrogon-1000/csp-contribution-com-408e640e12f8/csp-repair-selftest-3413147.log`. All configured checks green. Criterion 5 still requires the F2 outcome assigned to A.


## check.review recheck — 2026-10-08

Repair base: `c20aeb253` (B's completed repair head).
Reviewed head: `ba64b0c6606bc092706a71a3d79bec04a57537cc`.
Verdict: **ready**.

Reviewed only A's repair diff: 7 files, one commit. No implementation edits or external mutations. Worktree clean. No AREA.md changed.

### Findings disposition

- F1 remains repaired: A's diff does not change the byte-equal prep copy or EmDash shipping path.
- F2 is repaired: `verify-csp-freshness.ts` invokes the same contribution collectors and policy builder as write-policy, compares the current fingerprint with the selected build's `.build-origin.json`, and returns exit 1 with `CSP_STALE`, `owner=build-owner` and `action=return_to_build_owner` on a post-build contribution change. The post-build gate requires the check and routes stale results back through pre-build materialization and rebuilding. The whole-skill checklist includes it. This supplies the executable outcome missing from the original unequal-hash test.
- F3 remains repaired: the extraction of collectContributions/toPolicyFile preserves the font producer's self contribution. Both local Fontsource and mixed local/provider regression inputs still pass.
- F4 remains repaired: A's diff does not change conversion materialization or export inventory. The write-policy CLI still writes the same policy shape and bytes, with an import.meta.main guard allowing the verifier to reuse its collectors without running the CLI.

No blocking defect introduced by this repair. No unresolved Nits held by B and no operator actions. No lesson entry required for an unresolved Nit.

### Verification and documentation

- `bun test ./.claude/hooks/tests/csp-compiler.test.ts ./.claude/hooks/tests/csp-build-materialization.test.ts ./.claude/hooks/tests/csp-spine.test.ts`: exit 0, 42 pass / 2 expected todos / 0 fail. The new real freshness CLI case accepts unchanged inputs, then rejects the changed forms input with CSP_STALE and build-owner routing. Existing compiler/materialization/spine behavior remains green.
- `./node_modules/.bin/tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun .claude/skills/dev-build-astro/scripts/verify-csp-freshness.ts .claude/skills/_shared/libraries/csp/scripts/write-policy.ts`: exit 0.
- `git diff --check c20aeb253...HEAD`: exit 0. Final worktree clean.
- Reused A's current-head full-check evidence from implementation/report.md: hooks:selftest 2312 pass / 2 expected todos / 0 fail, parity 23/0, contracts ok. No missing evidence or new concern warrants another full-suite run. Merge checks remain owned by merge.
- Opened the affected live build-owner docs: post-build-gate, setup, csp-security-guide and whole-skill-default. They now name the executable freshness check and its mandatory stale return. The verifier's contribution input flags match the pre-build writer. No remaining F2 claim depends only on observing two different hash values.

### Repair Test-Change trailer

`ba64b0c66`: `Test-Change: .claude/hooks/tests/csp-spine.test.ts stage 4 gains a real verify-csp-freshness invocation (fresh exit 0, changed-forms exit 1 with CSP_STALE) per csp-contribution-compiler brief criterion 5 / review-B F2: the fingerprint must invalidate stale build evidence, not just differ`.

Accepted: the change adds the actual boundary proof for criterion 5 and initializes the existing unequal-hash test through ensureBuiltSite. No old expected outcome was changed or removed.


## Merge attempt b301a446-ccf9-4d20-882b-3b611ca8b62c — 2026-10-08

Solo rebase target: `01f44f41d15b7fbd22e5726208a6c3e16d6678c0`. Prior reviewed head: `ba64b0c6606bc092706a71a3d79bec04a57537cc`. Resolved head: `0b980618412a2ebfcf487598b5076bba53050d0c`. Refreshed AKROGON_BASE: `01f44f41d15b7fbd22e5726208a6c3e16d6678c0`.

Resolved post-build-gate.md conflict: retained main’s registry-driven gate execution and the leaf’s required CSP freshness proof as a separate pre-check before registry gates, alongside the existing pre-checks. Current contribution inputs and CSP_STALE return remain required. No assertion or fixture expectation changed. No external mutation grants needed.

Range-diff:
```text
 1:  270472609 =  1:  d24e28dff feat: shared CSP directive model, pure compiler, policy writer (csp-contribution-compiler U1)
 2:  0e192ce9f =  2:  03d372fa6 feat: emit typed csp_contributions from analytics security-hints, drop rendered header and Lens/preview origins
 3:  ef928c332 !  3:  32f9aef1d test: migrate stale csp_hints fixtures and blueprint rows to csp_contributions
    @@ .claude/workspaces/website/blueprints/ecommerce-website.md: All skill phases sti
      
     
      ## .claude/workspaces/website/blueprints/local-business-website.md ##
    -@@ .claude/workspaces/website/blueprints/local-business-website.md: Phase group with prep/execution/finalize lifecycle. See SPLIT-01 in phase-decomp
    +@@ .claude/workspaces/website/blueprints/local-business-website.md: Downstream phases read the active set (`_shared/scripts/active-set.ts`), never a
      - GA4 property configuration with goal-to-event mapping
      - Microsoft Clarity heatmap/session recording config
      - Consent mode patterns (GDPR/CCPA compliance)
 4:  c7114359c =  4:  a7ae4099e feat(csp): bind compiled policy into build identity and emdash worker responses (U3)
 5:  f19a14560 =  5:  57bbe06dc test: prep ships built dist_root _headers byte-equal, gate removed
 6:  b36a690cc =  6:  cd97816e1 feat: deploy prep ships built dist_root/_headers, drops analytics gate
 7:  a66a1c36c =  7:  8769e1520 test(csp): csp-spine stages 1-6 runner, fixture site, capture driver (U5)
 8:  fd8f9e9c3 =  8:  916f2f117 test: capture csp-spine stage-1 recording; fix consumer output path and seed conversion.md
 9:  20eba1218 =  9:  0884b57d6 test: cite U3 emdash-kit and byte-copy test-file changes
10:  8065d3589 = 10:  b9b533bb3 test(csp): reproduce F1 published header copy failures
11:  6f665072d = 11:  669bf2743 fix(csp): copy published headers unchanged for F1
12:  b30f0c9bb = 12:  d712aa39e test(csp): reproduce F3 loss of local font access
13:  edb0f08e4 = 13:  4d36fc6b6 fix(csp): preserve same-origin font delivery for F3
14:  dcd2bcd88 = 14:  823a4178f test(csp): reproduce F4 missing conversion policy artifact
15:  c20aeb253 = 15:  3ab84e2e4 fix(csp): materialize and export the conversion policy for F4
16:  ba64b0c66 ! 16:  0b9806184 csp: wire contributions_sha256 staleness into post-build gate (F2)
    @@ .claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md: Runs befor
         - `schema-conformance` verifies bound schema-recommendations builds emit exactly one JSON-LD script containing one Schema.org `@graph` per indexable route, resolve same-page `@id` references, and contain no producer tokens
         - No writer metadata in data files (SEO Principles, Handoff Notes)
         - All `set:html` sinks use `md()` or explicit sanitization
    -@@ .claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md: bun .claude/skills/dev-build-astro/scripts/verify-nav-closure.js <project-path>
    - bun .claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js <project-path> --analytics-config-path <analytics-config-path> --dist-root <dist-root>
    - # Expect: exit 0 - analytics output has a closed consent lifecycle, or no analytics output exists
    +@@ .claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md: Runs before the skill reports completion.
    + (cd <project-path> && npm run build)
    + ```
      
    -+bun .claude/skills/dev-build-astro/scripts/verify-csp-freshness.ts --project <project-path> --dist-root <dist-root> [--analytics-config-path value maps to --analytics] [--forms <forms.yaml>] [--font-delivery <_font-delivery.json>] [--embed <note.json>]...
    -+# Expect: exit 0 - dist/.build-origin.json csp block matches the freshly recomputed
    -+# contributions_sha256 and header for the current inputs; exit 1 with CSP_STALE
    -+# means a contribution changed post-build — return the site to the build owner
    -+# (rerun the pre-build write-policy step, then rebuild)
    ++**CSP evidence pre-check:** Before running the gate registry, run freshness verification with the same contribution input flags used by the pre-build write-policy step. Omit inputs absent from that step and repeat `--embed` for every embed note. A `CSP_STALE` result blocks completion and returns the site to the build owner to materialize the current policy and rebuild.
     +
    - bun .claude/skills/dev-build-astro/scripts/verify-schema-conformance.js <project-path> --schema-recommendations-path <schema-recommendations-path> --dist-root <dist-root>
    - # Expect: exit 0 - no binding passes as not applicable; readable bindings emit one bound @graph per indexable route with same-page @id resolution and no residual producer tokens
    ++```bash
    ++bun .claude/skills/dev-build-astro/scripts/verify-csp-freshness.ts --project <project-path> --dist-root <dist-root> [--analytics <analytics-config-path>] [--forms <forms.yaml>] [--font-delivery <_font-delivery.json>] [--embed <note.json>]...
    ++```
    ++
    + **Gate list** (the single source of truth — this document does not enumerate gate commands):
      
    + Read `.claude/skills/dev-build-astro/verification-gates.json` and run its `gates` array in file order; file order is run order. For each gate:
     @@ .claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md: Content Safety Checks:
      - [ ] `h1-meta-content` found exactly one non-empty H1 per route: [PASS/FAIL]
      - [ ] `default-404` found `dist/404.html` with the `noindex` robots token and zero canonical, `og:url`, or `twitter:url` head tags: [PASS/FAIL]

```

### Merge checks on `0b980618412a2ebfcf487598b5076bba53050d0c`

- parity: `bun run hooks:parity`, exit 0. Log: `/tmp/akrogon-1000/csp-contribution-com-408e640e12f8/csp-merge-checks-1qkrijgk/parity.log`.
- contracts: `bun run contracts:verify`, exit 0. Log: `/tmp/akrogon-1000/csp-contribution-com-408e640e12f8/csp-merge-checks-1qkrijgk/contracts.log`.
- test: `bun run hooks:parity && bun run contracts:verify`, exit 0. Log: `/tmp/akrogon-1000/csp-contribution-com-408e640e12f8/csp-merge-checks-1qkrijgk/test.log`.
- test_changed: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`, exit 0. Log: `/tmp/akrogon-1000/csp-contribution-com-408e640e12f8/csp-merge-checks-1qkrijgk/test_changed.log`.
- selftest: `bun run hooks:selftest`, exit 0. Log: `/tmp/akrogon-1000/csp-contribution-com-408e640e12f8/csp-merge-checks-1qkrijgk/selftest.log`.
- merge_verify: `bun run framework:verify`, exit 0. Log: `/tmp/akrogon-1000/csp-contribution-com-408e640e12f8/csp-merge-checks-1qkrijgk/merge_verify.log`.

Full hooks suite: 2431 pass, 2 expected todos, 0 fail. Framework verifier: exit 0, including the rebased CSP spine (14 pass, 2 expected todos, 0 fail). No advisory failures. No external mutations or new review Nits. Completion-owner context: csp-authority ISSUE.md and both leaf briefs read. The effective-policy leaf remains open, so this merge is not expected to complete the whole issue.

The first merged --check refused because framework:verify generated an untracked Python __pycache__ under test-audit-backlink-portfolio/scripts. Removed only that generated cache. Code and tested HEAD unchanged, so green checks remain valid.

`merged --check --attempt b301a446-ccf9-4d20-882b-3b611ca8b62c` returned `ok`. Final `merged` under the same attempt returned `moved merged`. No issue complete or epic complete line was printed, so no completion broadcast was required.
