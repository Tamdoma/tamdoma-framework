# Review B

Verdict **fix**. Initial review on 2026-11-28.

- Base `d568b9e2e01e4f67a1754922ec037c2d741ab7b6`
- Reviewed head `c386bd3f0af227a7d74a6f99c47c4808b6647f06`

## Fixes

**F1. Affected routes can miss the HTML Astro built for them.** Remediation derives routes from source paths in INTEGRITY CHECK, which uses a trailing slash in its example. The gate projects emitted paths through the public base, then compares those keys against source-derived routes without that base. With `trailingSlash: "ignore"`, it also compares the slash literally. The Astro kit documents both subdirectory deployment and the `ignore` setting. I used the current kit record writer and Astro to build `src/pages/about.astro` with complete Dentist JSON-LD. With `base: "/docs"`, `dist/about.html` passed for `/docs/about` and the source-derived `/about/` failed with `SCHEMA_REQUIRED_ROUTE_MISSING:/about`. With `base: "/"` and `trailingSlash: "ignore"`, `/about` passed and `/about/` failed with `SCHEMA_REQUIRED_ROUTE_MISSING:/about/`. Both failures stop the fix before the JSON-LD is read. Use a consistent affected-route key through the documented producer-to-verifier path and prove both configurations while retaining the missing-route failure. This hits criteria 1–2 and D2. See `.claude/skills/test-verify/scripts/verify-schema-required.ts:101`, `.claude/skills/test-verify/subroutines/verify/remediation-coverage.md:58`, and `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs:50` and `:96`.

**F2. The gate rejects existing Astro projects whose copied build integration predates URL-policy fields.** The technical SEO fix blueprint accepts existing Astro sites and calls remediation after targeted changes. The remediation subroutine requires a successful `npm run build`, with no build-record migration step. The kit copies the build-origin integration into each project. The writer shipped before `65368452c6` still emits a valid built tree and a build record without `format` or `trailing_slash`. I rebuilt the same complete Dentist page with that exact historical writer and `base: "/"`. Astro emitted `dist/about.html` and the CLI returned 1 with `SITEMAP_ORIGIN_MALFORMED: missing format` before reading the page. Every file-based fix on that build contract fails, even with complete schema. D7's assumption that a successful rebuild always produces the current policy fields fails on this supported entry point. Prove criterion 1's pass through criterion 2's rebuild path for the existing project. See `.claude/workspaces/website/blueprints/technical-seo-fix.md:105`, `.claude/skills/dev-build-astro/kit/README.md:572`, and `.claude/skills/test-verify/scripts/verify-schema-required.ts:85`.

Both findings were reproduced in `check b-astro-schema-route-contract: 1`. The command used a temporary Astro project, the installed Astro CLI, and the current and historical kit writers. It cleaned the project on exit. The retained log is [check-b-astro-schema-route-contract-1795885832345-1274330.log](implementation/check-b-astro-schema-route-contract-1795885832345-1274330.log).

## Nit

**F3. The output can collapse two distinct incomplete nodes into one finding.** The route-level `seen` set at `.claude/skills/test-verify/scripts/verify-schema-required.ts:125` would emit one line for two distinct IDs of the same type missing the same property. D5 specifies one finding per node and property. The route still fails and I found no emitted in-scope page with that duplicate violation. An emitted page showing the second incomplete entity would promote this finding.

## Verification

- Criterion 1's checked-in fixtures passed 12/12 on the reviewed head. The planning break logs show the fixtures reject broken merge, scoping, nesting, parsing, emptiness, array-type, missing-route, and slash-normalization behavior. Their slash case uses `trailing_slash: "never"` and the root base, so it misses F1. All existing fixture records carry current policy fields, so they miss F2.
- Criterion 2's subroutine invokes the new CLI after the build for affected routes and makes a non-zero exit a FAIL with script output. F1 and F2 describe valid rebuilds for which that wiring fails. The technical SEO fix blueprint and test-verify route still point to the subroutine. The shared-library doc describes the exported walker and both consumers. The build-gate descriptions still hold. No AREA.md or lesson files changed.
- Criterion 3 passed in the conformance self-test and the unchanged hook suites (43 tests). The moved functions keep their bodies and the existing call sites are rewired to the same behavior. The shared fixture covers object-value recursion, which the conformance self-test alone did not detect in the planning break.
- Both supporting suites passed, with 17 schema-values tests including the YAML pin and 22 file-route tests. The planned implementation commands match the report, and I read their kept logs. The test-side commit was replayed unchanged and its runner, inputs and test lane were retained.
- Configured `cheap` passed on this head in verify receipt `a6c1a64e-0b44-4653-9654-b84708b9d133`. [Kept check log](implementation/check-cheap-1795885632488-1193970.log).
- `Test-Change:` trailers in `d568b9e2e0..c386bd3f0a` total zero. The test-path rule in `src/test-files.ts` covers the added fixture paths, and there are no modified, deleted, or type-changed existing test paths. The package change adds the new alias and lane entry. No existing checks were filtered or disabled.
- The proof used only local builds and dependency setup. No paid activity or operator actions apply.

## Check.repair — 2026-11-28

Both initial reviews cover head `c386bd3f0af227a7d74a6f99c47c4808b6647f06`. Slot A's review raised only nits. Slot B owns the triage of F1 and F2. The 12 checked-in cases all use `base: /` and build records with current policy fields. The `ignore` cases emit directory-style paths and the slash-normalization case uses `never`. The file-route and conformance tests exercise their own consumers and do not cover this CLI's join. The [red Astro probe](implementation/check-b-astro-schema-route-contract-1795885832345-1274330.log) was written by B for review. Both fixes need a product change and independent red-first fixture proof, so B made no code or test commits. The existing fixture runner can run the added cases.

## Handed to A

- **F1** Repair the affected-route lookup and prove it with cases for a non-root Astro base and flat HTML under `trailingSlash: "ignore"`. Both cases must check the named page, and the existing missing-route case must still fail on a genuinely absent page. The unchanged proof does not cover these joins.
- **F2** Repair the existing-project rebuild path and prove it with a fixture whose build record has the historical writer's fields. The page with complete schema must pass, and the gate must still check its schema. The unchanged proof has no record with that shape.

## Check.review re-check — 2026-11-28

Verdict **fix**. Reviewed base `a1eaa34974485ccc318d50ae90fbe0995f6be84a` and head `47282490f5e2ee747e85ab5beba10ec922ec4655`. The range diff against `d568b9e2e0..c386bd3f0a` matched all three original patches and added the repair fixtures `0a8af18ff0`, the resolver change `4d3df6312e`, and the trailer-only commit `47282490f5`.

### Fixes introduced by the repair

- **F4. The gate can pass an incomplete page by checking a different HTML file.** Remediation derives slashed targets from affected source pages. With the Astro kit defaults `format: "file"` and `trailingSlash: "never"`, I built `src/pages/about.astro` with a Dentist missing its address and a separately published `public/about/index.html` with complete schema. Astro emitted both `dist/about.html` and `dist/about/index.html`. The old URL-policy projection gives these files the distinct keys `/about` and `/about/index`. At `.claude/skills/test-verify/scripts/verify-schema-required.ts:93`, the repair directs the source-derived `/about/` to the nested file first. `/about` exits 1 with `SCHEMA_INCOMPLETE_ENTITY:/about:Dentist.address` and `/about/` exits 0. This permits the exact missing-address regression criterion 1 must catch and violates criterion 2's affected-route scope. Verify the flat and nested files coexist and that the affected page's verdict holds for the route spelling remediation emits. [Astro build and CLI output](implementation/check-b-astro-dist-route-identity-1795889865601-3811951.log)
- **F5. The gate rejects valid named public paths that differ from filesystem paths.** The technical SEO fix blueprint allows explicit targets for shared-surface changes at `.claude/workspaces/website/blueprints/technical-seo-fix.md:103`. The Astro kit keeps encoded public pathnames, as exercised at `.claude/skills/dev-build-astro/kit/pattern-page-url.test.ts:43`. An Astro build of `src/pages/café.astro` emitted `dist/café.html` with public key `/caf%C3%A9`. The repaired CLI accepted `/café/` but returned `SCHEMA_REQUIRED_ROUTE_MISSING:/caf%C3%A9/` for the named public path. On the separate `base: "/docs"` rebuild, the former `/docs/about` positive control now also returns route missing, while the newly accepted source-derived `/about/` passes. The repair treats URL path text as filename text at `.claude/skills/test-verify/scripts/verify-schema-required.ts:86`. Explicit targets for those pages now fail before schema is checked, contrary to criteria 1–2. Prove both public URL forms alongside the file-derived forms. [Encoded Astro route](implementation/check-b-astro-dist-route-identity-1795889865601-3811951.log) · [Based Astro route](implementation/check-b-recheck-astro-route-contract-1795889906212-3832403.log)

### Verification

- **F1 and F2** passed for the original repro inputs. The same Astro build probe now exits 0 for the source-derived target with a non-root base, the flat page with `trailingSlash: "ignore"`, and the page rebuilt using the historical writer. The checked-in runner passed 15/15 at the reviewed head, including the absent-route and unlisted-route cases. [Original repro re-run](implementation/check-b-recheck-astro-route-contract-1795889906212-3832403.log) · [Fixture result](implementation/check-b-recheck-schema-required-1795889878212-3815844.log)
- The implementation report links an early aborted fixture run as the pre-fix result. The [completed red run](implementation/check-fix-red-1795887157438-2345933.log) instead shows 11 passing and four failing, with the stated route and legacy-record symptoms. The report also says the D2 and D7 replacement was recorded in implementation notes, but the current plan still carries only the original D2 and D7. Update those references in the next repair record.
- The conformance, hook, file-route, and schema-values logs are green. Verify receipt `0d3e44cc-4c32-4849-91a4-ee170be008cc` is green for `4d3df6312e`, whose tree matches the reviewed head. The final empty commit adds fixture-path citations. The changed slash fixture still requires the real schema finding for the affected page, now named as entered. The `Test-Change:` citations cover the replaced expectation and the new fixture paths.
- The remediation subroutine still runs the same CLI after the build and uses its output to fail. No area or lesson files changed in the repair. F3 is the original deferred nit. The review used local fixtures and no covered operations.

## Check.repair — 2026-11-28, round 2

Both fixes apply to head `47282490f5e2ee747e85ab5beba10ec922ec4655`. The 15 CLI fixtures are green on that head and cover neither the wrong-page selection nor the lost public path forms. The file-route tests exercise projection outside the CLI. The red Astro probes in the re-check were written by B. Each fix needs code and independent acceptance proof in the existing CLI runner. Slot B made no branch commits.

## Handed to A

- **F4** Repair route selection and add a red-first fixture with flat and nested HTML for distinct routes. The named, incomplete page must fail even when the unlisted file contains complete schema. No existing CLI case distinguishes these files.
- **F5** Restore lookup for public paths with a configured base and percent encoding. Add red-first CLI cases that verify the page behind each public path while keeping the file-derived forms and legacy-record cases green. No existing CLI case supplies either public path.

For the repair record, cite the [completed F1/F2 red run](implementation/check-fix-red-1795887157438-2345933.log) and record the adopted route lookup in the plan's implementation notes with its red and green evidence.

## Check.review re-check — 2026-11-28, round 2

Verdict **fix**. Reviewed base `610c0d8574a3ed79cf509cd2921b037a3cb8f48b` and head `3a7f3323413eb27d48d32472f2385ce6685724de`. The range diff against `a1eaa34974..47282490f5` showed the round-2 fixtures `3f51aed5eb`, resolver `f35e1d62b6`, trailer-only `3a7f332341`, and the rebase resolution in `2021959d90`. The resolved package lane retains main's tests and the schema-required fixture runner.

### Fixes introduced by the repair

- **F6. Checking every candidate makes unlisted pages fail remediation.** Criterion 1 limits the gate to named routes. In a successful Astro build using the kit's file format and `trailingSlash: "never"`, a complete `src/pages/about.astro` emitted `dist/about.html` and a sibling `public/about/index.html` emitted a distinct page with a missing Physician address. Naming the source-derived `/about/` still returns that separate file's address finding and exit 1. The same build has `base: "/docs"`, a complete `src/pages/team.astro`, and an incomplete `src/pages/docs/team.astro`. Its public routes are `/docs/team` and `/docs/docs/team`. Naming explicit public route `/docs/team` fails with the second page's missing Dentist address, because the resolver checks the original and stripped stems. The union at `.claude/skills/test-verify/scripts/verify-schema-required.ts:93` and `:118–130` closes the earlier false pass while breaking the complete-page and named-only outcomes in criteria 1–2. Prove the scope in both directions, including a complete affected page beside an incomplete unlisted page, and verify the two distinct based routes independently. [Astro proof](implementation/check-b-astro-named-route-scope-1795891893549-772765.log)
- **F7. The base path itself can be reported missing while the built homepage is present.** The same kit build emitted `dist/index.html` with complete schema and its shared route projection printed public key `/docs`. A shared-surface fix can use that explicit public target under the technical SEO fix blueprint. `/docs/` exited 0 but `/docs` exited 1 with `SCHEMA_REQUIRED_ROUTE_MISSING:/docs`. At `.claude/skills/test-verify/scripts/verify-schema-required.ts:102` and `:119` the normalized base always ends in a slash, so the unslashed base root never reaches the first candidate `index.html`. This blocks criteria 1–2 for the site's homepage and extends F5 beyond the tested subpage forms. [Astro proof](implementation/check-b-astro-named-route-scope-1795891893549-772765.log)

### Verification

- F4's original incomplete-flat/complete-nested case and F5's original prefixed and encoded subpages are green. All 18 CLI cases passed on the reviewed head, including the earlier base, slash, legacy-record and missing-route cases. The [pre-fix run](implementation/check-fix2-red-1795890305270-3916066.log) showed the three new cases failing on the round-1 resolver. [Current fixture run](implementation/check-b-round2-schema-required-1795891911414-775338.log)
- The conformance self-test and 43 hook tests are green in their recorded proof logs. Configured `cheap` passed for the tree shared by `f35e1d62b6` and the reviewed head. [Kept check log](implementation/check-cheap-1795891761670-399855.log)
- The `Test-Change:` trailers cite the F4 fixture paths in `coexisting-shapes`, the F5 fixture paths in `public-base-path` and `public-encoded-path`, and the `package.json` rebase resolution. The fixture path citations, including both UTF-8 HTML files, match the red scenarios. No planned fixture or lane entry was removed.
- The old red-run link is corrected. The round-2 plan note still describes unconditional removal of a leading segment, while the reviewed code uses `.build-origin.json`'s base and adds both stems. Record the actual route contract with the next repair. The subroutine still invokes the CLI after the build, with a non-zero exit failing verification. No area or lesson files changed in this repair. F3 remains deferred.

## Check.repair — 2026-11-28, round 3

F6 and F7 apply to head `3a7f3323413eb27d48d32472f2385ce6685724de`. The 18 existing CLI cases pass on this head. The coexistence case only exercises an incomplete named flat file beside a complete nested file. The public-base case exercises subpages whose source paths do not start with the deployment base. No existing case names the unslashed base root. The [real Astro probe](implementation/check-b-astro-named-route-scope-1795891893549-772765.log) shows all three new failures and was written by B. Both fixes therefore need a code change and independent red-first tests in the existing CLI runner. B made no branch commits.

## Handed to A

- **F6** Repair page selection for both collisions. Prove the complete affected flat page passes beside an incomplete unlisted nested page, and keep F4's inverse case green. Prove `/docs/team` and `/docs/docs/team` check their own pages when both files exist under base `/docs`. The existing cases cannot distinguish correct selection from checking every candidate.
- **F7** Make the explicit public homepage target `/docs` resolve to `dist/index.html` under base `/docs`. Add a red-first case for the unslashed target and keep the slashed form and real missing-route cases working. The existing public-base fixture has no target equal to the base.

Record the route lookup actually used in the plan's implementation notes, with red and green evidence.

## Check.review re-check — 2026-11-28, round 3

Verdict **fix**. Reviewed base `b7b3010176bd41f20016f0a6b0ce903de40842c4` and head `82c7deef43489fa5a95d8b8e504c7666128ce842`. The range diff against `610c0d8574..3a7f332341` matched all nine previously reviewed patches. The two new commits add the round-3 CLI fixtures and change the resolver.

### Fixes introduced by the repair

- **F8. A source-derived route starting with Astro's base prefix can pass by checking another page.** INTEGRITY CHECK derives names from affected source files before invoking the gate, and also accepts explicit targets from the plan. In a real file-format Astro build with `base: "/docs"`, editing `src/pages/docs/team.astro` derives `/docs/team/`. The affected page in `dist/docs/team.html` lacks its Dentist address. The separate `src/pages/team.astro` produces complete `dist/team.html`. The repair unconditionally strips the prefix at `.claude/skills/test-verify/scripts/verify-schema-required.ts:117–122`. The current CLI passes `/docs/team/` and fails `/docs/docs/team` for the missing address. On the same build, the round-2 CLI rejected `/docs/team/` for the affected page's address. This lets the incident shape in criterion 1 pass the criterion 2 remediation gate. The caller needs to preserve whether it derived a source route or received a public target, or convert both into one unambiguous route form before lookup. Prove that the source-derived route and the explicit public target can name their separate pages even when their spelling overlaps. [Astro and before/after CLI proof](implementation/check-b-astro-source-route-format-1795892892262-998025.log)
- **F9. Astro's preserve-format build can pass an incomplete index page through a flat public copy.** The framework's shared URL policy accepts `format: "preserve"` at `.claude/skills/_shared/libraries/file-route/index.js:15`. I built `src/pages/about/index.astro` with a Dentist missing its address and `public/about.html` with complete schema. Astro emitted the source page to `dist/about/index.html` and copied the separate flat file. The resolver at `.claude/skills/test-verify/scripts/verify-schema-required.ts:132–134` chooses the flat file because the format is not `directory`. The source-derived `/about/` now exits 0. The round-2 CLI exited 1 for the missing address on the same build. This breaks criteria 1–2 on a supported build format. Prove that selection follows the named emitted page for both source file layouts in preserve mode. [Astro and before/after CLI proof](implementation/check-b-astro-source-route-format-1795892892262-998025.log)

### Verification

- F6's original named-only cases and F7's original unslashed homepage pass on fresh Astro output. All 21 CLI fixtures are green at the reviewed head, including the earlier legacy-record and encoded-path cases. The [pre-fix runner](implementation/check-fix3-red-1795892198992-835001.log) shows the three round-3 cases failing on the prior resolver. [Astro re-run](implementation/check-b-round3-original-scope-1795892904385-1000440.log) · [Current fixture result](implementation/check-b-round3-schema-required-1795892891808-998026.log)
- I read the green conformance and 43 hook test results and the configured `cheap` receipt `032239e4-adb4-4926-a8f1-9b8c05d91e14` for the reviewed head. [Kept check log](implementation/check-cheap-1795892717128-943162.log)
- The new `Test-Change:` trailers cite all fixture paths in `collision-flat-wins`, `base-collision`, and `base-root-index` against F6 or F7. The cases reach the CLI and discriminate on the reviewed builds. No earlier fixture, runner, or lane entry changed in this rebase.
- The subroutine still derives source routes and runs the CLI after the build. Its source-route instruction remains reachable, which is the source of F8. The notes describe the latest base and format choices. No area or lesson paths changed. F3 remains deferred.

## Check.repair — 2026-11-28, round 4

F8 and F9 apply to head `82c7deef43489fa5a95d8b8e504c7666128ce842`. The 21 existing CLI cases pass on this head. The base-collision case labels both inputs as public paths, and the coexistence cases use `format: "file"`. The [Astro before/after probe](implementation/check-b-astro-source-route-format-1795892892262-998025.log) that demonstrates both false passes was written by B. Both fixes require product changes and independent red-first acceptance proof. B made no branch commits.

## Handed to A

- **F8** Preserve the difference between routes derived from affected source files and explicit public targets at the remediation boundary. With base `/docs`, prove that an edit to `src/pages/docs/team.astro` checks `dist/docs/team.html`, and that explicitly naming public `/docs/team` still checks only `dist/team.html`. The existing fixture does not run the source-derived case.
- **F9** Resolve a preserve-format route to the HTML Astro emitted for its source page. Prove that an incomplete nested output fails beside a complete flat public copy, and that a complete named page passes beside an incomplete unlisted copy. The existing fixtures contain neither preserve-format collision.

## Check.review re-check — 2026-11-28, round 4

Verdict **fix**. Reviewed base `b7b3010176bd41f20016f0a6b0ce903de40842c4` and head `d35cd9be565aa814978b57e514e8ff4158859a5b`. The repair diff from `82c7deef43` adds the three CLI fixtures in `5cb3c1c79d` and changes the CLI and remediation subroutine in `d35cd9be56`.

### Fixes introduced by the repair

- **F10. Explicit public targets in a preserve-format build can pass through a separate nested file.** The remediation subroutine accepts explicit public paths. In a preserve-format Astro build with base `/docs`, `src/pages/guide.astro` emitted incomplete `dist/guide.html` with canonical URL `https://fixture.example/docs/guide`, rendered by the kit's `pageUrl` helper. Astro separately copied complete `public/guide/index.html`. The code at `.claude/skills/test-verify/scripts/verify-schema-required.ts:113` and `:158` now prefers the nested file for every preserve-format collision. Explicit target `/docs/guide` moved from exit 1 on the prior CLI to exit 0, while the new source-path form still finds the missing address. This permits incomplete schema through criteria 1–2. The build format alone cannot tell which shape a preserve-format source emitted. Verify the explicit-public route against the actual flat emission and retain the repaired nested-index case. [Astro proof](implementation/check-b-astro-round4-route-contract-1795893718308-1311453.log)
- **F11. Dynamic page files fail verification even when the plan supplies their explicit targets.** The build skill uses `src/pages/[...<param>].astro` for named template families and `getStaticPaths` emits their concrete pages. The new collection step at `.claude/skills/test-verify/subroutines/verify/remediation-coverage.md:58` passes every affected page file in addition to the plan targets. In a real Astro build, `src/pages/[...service].astro` emitted `dist/regions/north.html`. Its explicit public target `/docs/regions/north` passed with complete schema. Passing both arguments as instructed failed with `SCHEMA_REQUIRED_ROUTE_MISSING:src/pages/[...service].astro`, because the source branch tries to turn the unresolved template filename into a single emitted page. Keep explicit targets as the page inputs for dynamically routed sources. This blocks criteria 1–2 on an existing template-family workflow. [Astro proof](implementation/check-b-astro-round4-route-contract-1795893718308-1311453.log)
- **F12. A directory-format homepage derived from its source can check a different page.** With `format: "directory"`, Astro emitted `src/pages/index.astro` as `dist/index.html` and copied a distinct complete `public/index/index.html`. The homepage lacked its Dentist address and naming public `/` correctly failed. Naming `src/pages/index.astro` as the new subroutine instructs exited 0. The source resolver strips only a suffix of `/index` at `.claude/skills/test-verify/scripts/verify-schema-required.ts:119`, then prefers `dist/index/index.html` instead of the homepage. This lets the incident shape pass criteria 1–2 when the homepage source was edited. [Astro proof](implementation/check-b-astro-round4-route-contract-1795893718308-1311453.log)

### Verification

- F8's source/public overlap and F9's nested preserve emission behaved as expected on fresh builds. The [pre-fix proof](implementation/check-fix4-red-1795893101061-1079387.log) shows all three new fixtures failing on the prior resolver. The [current CLI run](implementation/check-b-round4-schema-required-1795893717775-1311452.log) passed all 24 cases, including earlier route-scope, legacy-record, base-root and encoded-path cases.
- The conformance self-test and 43 hook tests are green in their recorded proof logs. Configured `cheap` passed on reviewed head `d35cd9be56` in receipt `2ec63885-d49e-4666-99c2-01c3f427a397`. [Kept check log](implementation/check-cheap-1795893519688-1182539.log)
- The round-4 `Test-Change:` trailers cite each new path in `source-derive-collide`, `preserve-index-incomplete`, and `preserve-index-complete` against F8 or F9. The new fixtures match those cases. Existing fixtures and lane entries remain active.
- The revised subroutine still runs the CLI after the build and fails with its output. Its new target collection is the source of F11 and the input path for F12. No area or lesson files changed. F3 remains deferred.

## Check.repair — 2026-11-28, round 5

**F11 repaired in `300be48e16`.** Before, INTEGRITY CHECK said to pass "each affected_files entry that is a page file" as its source path. It now says to "Pass statically routed page files" as source paths and explicitly requires plan-supplied public URLs for dynamic page files. Read the updated step for criterion 2. The unchanged CLI's real Astro probe already demonstrates the result of both invocations on the same build. Passing the template path with `/docs/regions/north` exited 1, while passing the explicit route alone exited 0. The repair makes the subroutine select the latter invocation for that template. [Astro proof](implementation/check-b-astro-round4-route-contract-1795893718308-1311453.log)

F10 and F12 require resolver changes and independent red-first CLI fixtures. The 24 existing cases are green. They cover preserve-format nested emissions and a public homepage target, while the two remaining bugs require a preserve-format flat emission and a homepage passed as a source file.

## Handed to A

- **F10** Repair the explicit-public lookup for a preserve-format flat source page beside a separately published nested file. Prove the public target checks the flat page and keep the existing nested-emission cases green. The existing fixtures cover only the nested emission.
- **F12** Resolve `src/pages/index.astro` to the homepage in directory-format builds. Prove an incomplete `dist/index.html` fails beside a complete `dist/index/index.html` when the homepage is passed as a source path. The existing homepage fixture uses a public URL.

## Check.review re-check — 2026-11-28, round 5

Verdict **fix**. Reviewed base `b7b3010176bd41f20016f0a6b0ce903de40842c4` and head `06b17ecb79968e87b1a45b045bbd4f6fa94f8552`. The diff from `d35cd9be56` includes B's F11 subroutine change `300be48e16`, A's proof commit `03cb8347d7`, and the resolver change `06b17ecb79`.

### Fix introduced by the repair

- **F13. An unslashed canonical URL can name a nested Astro page.** The rule at `.claude/skills/test-verify/scripts/verify-schema-required.ts:168–174` now always picks the flat file for an unslashed public target when both shapes exist. I built `src/pages/about/index.astro` with an incomplete Dentist and `public/about.html` with complete schema. Both `directory` and `preserve` builds with base `/docs` and `trailingSlash: "never"` emitted the affected page as `dist/about/index.html`, with canonical URL `https://fixture.example/docs/about` produced by the kit's `pageUrl` helper. The prior CLI failed exact public target `/docs/about` for the missing address in both builds. The repaired CLI exits 0 in both builds, while the slashed target still fails. This is the original missing-address failure in criteria 1–2, reached through an explicit canonical URL. F10's real flat preserve page also emits an unslashed canonical URL, so the trailing slash cannot distinguish the two preserve emissions. Prove both preserve layouts and the directory case with their canonical public inputs, preserving the existing F10 result. [Astro before/after proof](implementation/check-b-astro-unslashed-nested-1795894516395-1451115.log)

### Verification

- F10's flat preserve public target and F12's source-derived homepage now fail correctly for missing addresses on fresh Astro output. The F11 subroutine still requires explicit routes for dynamic templates, and the explicit dynamic target passes on the same rebuild. [Astro re-run](implementation/check-b-round5-original-route-contract-1795894529542-1456909.log)
- All 26 fixture cases pass on this head. The [pre-fix run](implementation/check-fix5-red-1795893946238-1350429.log) shows both newly added cases failing on the prior resolver. [Current fixture run](implementation/check-b-round5-schema-required-1795894516022-1451114.log)
- The conformance self-test and 43 hook tests passed in the retained logs. Configured `cheap` passed on the reviewed head in receipt `8cff28f0-2c23-4a50-b502-fbcf833f7a4b`. [Kept check log](implementation/check-cheap-1795894355846-1389782.log)
- Round-5 `Test-Change:` trailers cite each new path in `preserve-flat-public` and `homepage-source-directory` against F10 and F12. The new tests reach the real CLI and match their cited scenarios. The original fixtures and lane are intact. No area or lesson paths changed. F3 remains deferred.

## Check.repair — 2026-11-28, round 6

F13 applies to head `06b17ecb79968e87b1a45b045bbd4f6fa94f8552`. The 26 existing CLI cases pass on this head. The preserve-index fixtures use slashed public targets, and the unslashed collision fixture has a flat source emission. None verifies an unslashed public target whose source emits nested HTML beside a complete flat public file. B wrote the [Astro proof](implementation/check-b-astro-unslashed-nested-1795894516395-1451115.log). The fix needs resolver changes and independent red-first acceptance cases in the existing CLI runner. B made no branch commits.

## Handed to A

- **F13** Resolve the explicit public URL to the HTML Astro emitted for that route. Prove that the unslashed canonical `/docs/about` finds the incomplete nested page in both `directory` and `preserve` builds while F10's unslashed flat preserve target still finds its own page. For preserve collisions the two layouts can emit the same canonical URL form, so identify the emitted page from build or source evidence. Keep prior named-only, homepage, and dynamic-template outcomes green.
