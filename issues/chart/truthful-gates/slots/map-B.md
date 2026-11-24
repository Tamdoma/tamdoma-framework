# Map B: truthful-gates

Slot B, 2026-11-22, main at 9c9a9f63d7. Written blind. Paths: `SK` = `.claude/skills`, `DBA` = `SK/dev-build-astro`, `PH` = `DBA/subroutines/phases`, `WP` = `SK/_shared/libraries/csp/scripts/write-policy.ts`, `VF` = `DBA/scripts/verify-csp-freshness.ts`, `BUF` = the Buffalo repo. "Base" = Buffalo's installed framework tree (main 1533d719d7).

## 1. Per seed: main now, and the walk diff

| Seed | Main now (path, symbol) | Status |
|---|---|---|
| #812 | `.claude/hooks/scripts/run-verification-gates.ts` `main`: with `unrecordedGates().missing` empty it prints "gates recorded for attempt" and returns 0. `.claude/hooks/infrastructure/verification-gates.ts` `gateBindingMatches` matches nothing on an unbound route. No commit to the runner since base. | unchanged |
| #813 | `DBA/scripts/lib/architecture/composition-page-map-resolver.js` `pageImports`: `/import\s+(\w+)\s+from\s+['"]([^'"]+\.astro)['"]/g`. Check 16 (`composition-checks.js` `checkCompositionParity`) gained render scopes (leaf check16-layout-follow) and still uses this regex. | unchanged |
| #814 | `SK/_shared/libraries/markdown-leak-walker/index.js` `LEAK_PATTERNS`: no blockquote rule. Text is decoded before matching: `scanTextSegments` calls `decodeEntities` (`&gt;` becomes `>`) per text run between tags. Landed leaves (bracket-asterisk-markers, leak-raw-comment-skip) changed other rules only. | unchanged |
| #824 | `DBA/scripts/verify-content-specimen.js` requires `id="comp-rich-text"` and a `content-specimen` class. `SK/design-create-components/` holds neither string. Of 9 `_component-library.html` files in the repo only the hand-built proof fixture passes. | unchanged |
| #809 | `DBA/scripts/verify-variant-parity.ts` `diffBoxes`, `runScenario`, `runParity`. No commit since base. | unchanged |
| #810 | `WP` `collectContributions` and `VF` add only caller-passed inputs; `--embed` still parsed (`WP` `parseArgs`). | unchanged |
| #825 | `WP` `run` `resolveOutput`: relative outputs join `--project`. `PH/setup.md` "Pre-build CSP policy" repeats `[output_path]` in both flags. `VF` resolves `--dist-root` the same way. | unchanged |
| #811 | `DBA/libraries/tailwind-integration.md` "Mandatory Contract" and "Runtime Binding" put role classes in `@layer utilities`; "Component And Prose Rules" uses them with variants. `PH/tailwind-setup.md` imports `variant.css` into `layer(components)`. Both files byte-identical to base. | unchanged |

Walk diff against main, per file:

- F1.1 #809: `verify-variant-parity.ts`, `SK/design-create-components/kit/contracts.md`, `.../subroutines/build/component-construction.md` and fixture `fail-layout-box/dist/index.html` are byte-identical between base and main. The walk's hunks and the 6 new fixture folders apply as-is. `PH/post-build-gate.md` drifted (36 lines, 10 commits), so its one-sentence scope hunk is re-applied by hand.
- F1.2 #810: main moved under the walk. `WP` drifted 315 lines (leaf headers-cache-region), `VF` 92, `csp-compiler.test.ts` 51, `csp-spine.test.ts` 63, `setup.md` 2, `csp-security-guide.md` 2, `live-worker-proof.ts` 1. `build-verify.md` is unchanged. The walk's code change is small (`findEmbedNotes`, `--embed` removed, `EMBED_NOTE_NAME`), so it is re-written on main with the diff as reference, not patched.
- F1.3 #811: the site fix is two parts. `BUF/website/src/styles/app.css:181-186` registers the five `text-role-*` classes with `@utility`. The prose clash is patched per component with `not-prose` on the carried heading (`SectionAboutStory.astro:39`, `SectionPreventionPlans.astro:38`). The second part is not a systemic fix.
- F1.4 Verified by compile against the site's tailwindcss 4.3.3: a class in `@layer utilities` compiles plain but `hover:` and `md:` forms emit nothing; the same class under `@utility` compiles all three.
- F1.5 The walk also changed files outside this chart's seeds (`family-membership.ts`, `image-slot-assignment.ts`, `site-media-publisher.ts`, `extract-template-family.ts`, `page-assembly.md`, `site-media-map.md`, `compute-content-batch-assignments.md`). Already under N3's correction. Not ported here.

## 2. Gate inventory

Registry `DBA/verification-gates.json`: 19 blocking gates (default-404, composition-coverage, data-granularity, architecture-compliance, markdown-leak-dist, h1-meta-content, motion-coverage, sitemap-shape, page-map, archetype-intent, nav-closure, href-gate, consent-lifecycle, analytics-id-presence, form-declarations, schema-conformance, script-execution, first-paint, lighthouse-floor). 18 bind `default`, `build-verify`, `page-assembly-finalize`. `form-declarations` binds `build-verify` only. `DBA/SKILL.md` declares 13 routes. 10 bind no gate.

| # | Check | Where it runs | Fault | Verdict |
|---|---|---|---|---|
| G1 | The 19 registry gates | Twice on build-verify: `PH/post-build-gate.md` "Gate list" tells the agent to run each gate by hand, one Bash call each, and `DBA/SKILL.md` "Last step, run gates" runs the runner. Hand runs write no attempt record, so `executeVerificationGates` runs all again. Seed #812's log shows it ("ran the 19 gates by hand first"). | Double cost, including two browser gates with 600 s budgets | Keep the registry. Delete the hand-run path (R2). Medium confidence on the double run. |
| G2 | Runner on an unbound route | `run-verification-gates.ts`, 10 of 13 routes | Success with nothing checked | Fork K1 |
| G3 | `verify-content-specimen.js` | Prose: `post-build-gate.md` "Subroutine checks", `fidelity-gate.md`, `whole-skill-default.md` | Fails every valid library | Delete with its layer (fork K2) |
| G4 | `verify-variant-parity.ts` | Prose: `post-build-gate.md` step "Variant parity" | Fails valid work (#809 items 1 to 8) | Port the walk fix, then move into the registry: args `${component_library_path}` and `${dist_root}`, with manifest, record and variant read from beside the library. One run, one record. |
| G5 | `verify-csp-freshness.ts` | Prose: `post-build-gate.md` "CSP evidence pre-check" | Passes a narrowed policy: writer and checker get the same reduced flags | Move into the registry once it finds its own inputs (args `${project_path}`, `${dist_root}`). The flag prose goes. |
| G6 | `verify-metadata-boundary.js` | Prose: same block as G3 | None found | Move into the registry (arg `${project_path}`). It guards agent extraction, so K1's remove-agent-extraction leaf may delete it. Low confidence. |
| G7 | Check 16 with a missing maps path | `composition-checks.js` `checkCompositionParity`: `!fs.existsSync(compositionMapsPath)` returns ok "skipped" | Success with nothing checked when the bound path is wrong | Keep the check, make a missing path fail. Same leaf as #813. |
| G8 | Check 16 import regex | `pageImports` | Fails valid imports | Fork K3 |
| G9 | Pre-build CSP compile | `PH/build-verify.md` "pre-build CSP policy compile": runs "only when `csp-policy.json` exists in the project AND the handoff carries `forms_path`" | Silent skip, then exit 0 with fewer sources | Forks K5, K6 |
| G10 | "Manual checklist commands" greps | `post-build-gate.md` | Hand-run copies of architecture Checks 8 and 9 (`rendering-checks.js`) and of G6 | Delete (R6). Low confidence on the first two greps. |
| G11 | `verify-mockup-fidelity.js`, `verify-mockup-prefix.js`, `check-extracted-entries.js` | Prose (`fidelity-gate.md`, `build-mockup.md`, `finalize/coverage.md`) | Not in the seeds | Leave. The last one belongs to K1. |

## 3. Open forks

K1 (#812) What does the runner do when no gate binds the route?
- O1 Print a different line naming the route ("0 gates bound to route X, nothing verified by this run"), exit 0. Removes the false success line. Invites: agents read exit 0 as a pass, and a route left unbound by accident stays invisible.
- O2 O1 plus a declaration: every skill route is bound by a gate or listed under `ungated_routes` in the registry, checked in `resolveGateApplicability` beside `GATE_ROUTE_UNDECLARED`. Removes the accident class. Costs 10 entries here plus the four other routes-bound registries (arch-create-wireframe, design-create-design-system, design-satellite-homepage, write-satellite-content) in the same leaf.
- O3 Bind gates to `apply-change`. Not viable as written: `SK/_shared/subroutines/targeted/apply-change.md` has no build step, so dist gates would fail `GATE_DIST_ROOT_FOREIGN_BUILD` or judge an old build. Verification belongs to the build-verify phase that follows (K6's concern).
- B recommends O1. Nothing parses the output string (only tests and recorded logs hold it), so the change is one branch. O2 only if A wants fail-closed.

K2 (#824) Delete the check or teach the producer?
- O1 Delete `verify-content-specimen.js`, its three prose blocks, the allowlist entry in `.claude/hooks/tests/gate-route-binding-replay.test.ts` (`subroutine` set) and the specimen lines in `.claude/workflow/scripts/run-internal-gate-function-proof.ts`. Removes a check that has never passed on a real library.
- O2 design-create-components writes the wrapper. Changes model-facing design prose and adds a rule to a producer that works without it.
- B recommends O1 (R5 of the opening map, all three seats).

K3 (#813) How does Check 16 read imports?
- O1 Parse the frontmatter with `typescript` (`ts.createSourceFile`, fence split by the existing `splitFrontmatter` in `scan-helpers.js`). Covers default plus named, multiline, `import * as`, type-only. `typescript` is a framework devDependency and is installed in the consumer (`BUF/node_modules/typescript`). Could break: a consumer installed without devDependencies. Low confidence on install mode.
- O2 Wider regex. Still misses `import { default as X }` and comments. Invites the next false failure.
- O3 Delete Check 16 once pages come from a script. Not available: K1's Q3 moves page data to the script, not the `.astro` page files, so the import check keeps its subject.
- B recommends O1.

K4 (#814) Where does the blockquote rule live?
- O1 A dist pattern in `LEAK_PATTERNS`. Line-start `>` is not enough because Astro collapses whitespace, so the marker sits mid-line. Mid-line `>` has no one right answer: `> "..." >` and "Home > Services" differ only by a quote character. Invites false failures on breadcrumbs or misses unquoted blockquotes.
- O2 The rule sits at the step that owns it. `mdInline()` receives the field. `marked.lexer(input)` returns a `blockquote` token for `> "quote"` and a `paragraph` for "Home > Services". Block-level tokens in an inline call throw at build, naming the text. Today `src/utils/markdown.ts` is typed per site from `PH/content-rendering-helpers.md` "Required: Add `mdInline()`", so the helper becomes a kit file the site copies. Removes the regex guess and one agent-typed file. Does not cover a markdown field rendered as plain `{text}`.
- O3 O2 plus a narrow dist rule (`>` followed by an opening quote) as a net for plain-text rendering.
- B recommends O2. The seed's expected behavior names the dist gate, so A decides whether O3's net is wanted. Decoding is already done (section 1).

K5 (#810) How does the compiler get font, analytics and forms inputs?
- O1 Fonts are found in the project. `PH/font-setup.md` Step 2 already writes `<project>/font-delivery.json` (present at `BUF/website/font-delivery.json`), and `WP` `fontDeliveryContributions` reads only `family`, `source`, `embed_url`. Read it like the walk's `findEmbedNotes`. Removes `--font-delivery`, the `font_delivery_path` key on build-verify in 5 blueprints, and the two-files-one-name split (blueprints pass `_font-delivery.json`, `.claude/workflow/scripts/lib/blueprint-fixture.ts` passes `font-delivery.json`).
- O2 Every input flag is mandatory and a missing one fails. Mini-blueprints must then carry all three paths (K6 owns that planner).
- O3 The writer refuses to narrow: a compile that drops a `directive source` pair the existing `csp-policy.json` holds exits 1 and writes nothing. Covers analytics and forms from any caller. Replaces the prose restore rule in `build-verify.md` ("restore the previous `csp-policy.json`, `public/_headers`"), which names no kept copy. A wanted removal needs a stated path (delete the record, compile again).
- O4 Delete the `source: google` branch of `fontDeliveryContributions`. font-setup Step 3 self-hosts google families through Fontsource, and Buffalo's `dist` has 0 files naming `fonts.googleapis.com` or `fonts.gstatic.com`. The pairs #810 calls dropped are origins the built site never requests. Medium confidence: `tailwind-integration.md` "Mandatory Contract" still allows a `<link>` path.
- B recommends O1 plus O3, with O4 as its own decision since it contradicts the seed's reading and matches csp-authority's outcome.

K6 (#825) Where do outputs go?
- O1 Fixed outputs: `<project>/public/_headers` and `<project>/csp-policy.json`. Delete `--out-headers` and `--out-policy`. Every executed caller already passes exactly these. Removes the doubling class. Breaks: the EmDash second run in `setup.md` (`dev-build-emdash/scripts/write-profile.ts` already copies the root policy to `src/emdash/`, low confidence that this fully replaces it), the remedy string in `SK/dev-cf-workers-deploy/scripts/deploy-core.ts` and its test, and `csp-build-materialization.test.ts`, which asserts the prose holds both flags.
- O2 Resolve against cwd. Breaks every test and fixture that passes an absolute project with relative outputs.
- O3 Refuse outputs outside the project. Does not catch the seed: `website/website/` is inside the project.
- B recommends O1, and the same for `VF` `--dist-root` through `${dist_root}` once G5 moves.

K7 (#809 item 8) Who catches a stale `_variant-code/`?
- O1 The `code-selectors` failure names its owner and the two legal fixes (component dropped a carried class, or an approved change replaced the section and design-create-components re-carries). Removes nothing. Every client-review design change then blocks build-verify until a design skill reruns.
- O2 Parity is the carry proof. After an applied client-review round (the site-annotations manifest from `apply-site-annotations.md` Step 5 exists) parity reports "superseded by review round" and compares nothing. Removes item 8 and every later false failure. Gives up motion regression checks after review.
- O3 Delete `code-selectors` and the manifest `selectors` arrays. They are a model-typed list ("selectors it defines that sections depend on", `contracts.md` "_variant-code/manifest.json Schema") read by no other script. Layout and scenarios stay. Gives up the only check for a carried script whose hooks vanished with no scenario covering it.
- B recommends O2. It overlaps one-home-per-fact's "review lane write scope" fork; if that chart already decides where a review change is written, its answer wins.

K8 (#811) The `prose` clash.
- O1 Guide rule only: a carried heading inside a `.prose` wrapper takes `not-prose` (the site's fix). Agent-remembered, per component.
- O2 Collision check at carry: a carried class name that Tailwind or a registered plugin also generates fails where `_variant-code/` is written, naming the class, so the mockup renames it. Script-checkable (compile the carried names as candidates). Covers `.container`, `.hidden` and the like too. Medium confidence on cost.
- O3 Import carried CSS unlayered so it beats the plugin. Also beats every Tailwind utility on the same element.
- B recommends O2. The `@utility` part has no fork: the five `text-role-*` rules are the same on every site, so they ship as a kit CSS file the guide points to.

K9 (#809 items 1 to 7) Port as-is or re-derive? As-is for the four identical files (F1.1). The walk never ran `bun run test:variant-parity`. The leaf runs it first.

## 4. Removals

- R1 `verify-content-specimen.js`, its prose in three subroutines, the test allowlist entry and proof-script lines (K2). Nothing else reads `comp-rich-text`.
- R2 `post-build-gate.md` "Gate list" hand-run steps and the hand-run gate commands in `whole-skill-default.md`. The runner already runs the same registry.
- R3 `post-build-gate.md` "Hook-Enforced Gates": says gates run inside the posttool hook. `.claude/hooks/AREA.md` says they never do.
- R4 `--embed` (walk), `--font-delivery`, `--out-headers`, `--out-policy`, and `font_delivery_path` on build-verify (`build-verify.md` inputs, 5 blueprints, `blueprint-phase-split.test.ts`).
- R5 The prose restore rule in `build-verify.md` (K5 O3).
- R6 "Manual checklist commands" in `post-build-gate.md`.
- R7 `y`/`height` and "extra in dist" as parity failures (walk). Manifest `selectors` only under K7 O3.
- R8 The `source: google` CSP branch (K5 O4).

## 5. Proof

- Pure script: #812 (`gate-runs-outside-hooks.test.ts` already spawns the runner), #813 and G7 (architecture fixture corpus), #814 (`markdown-field-fixtures`, walker tests), #824 (deletion plus the replay test), #810 and #825 (`csp-compiler.test.ts`, `csp-spine.test.ts`, with committed copies of Buffalo's `font-delivery.json`, `csp-embed-google-maps.json`, `csp-policy.json`).
- #811 compile test is pure script but needs `tailwindcss` as a framework devDependency at the kit pin (`DBA/kit/pattern-package.json`, 4.3.3). The framework has none today.
- Browser run: #809 only (`bun run test:variant-parity`, headless Chromium, existing self-test, already in `framework:verify:rest-d`).
- Paid re-record: none required. The chart changes model-facing prose (`post-build-gate.md`, `build-verify.md`, `setup.md`, `fidelity-gate.md`, `contracts.md`, `component-construction.md`, `tailwind-integration.md`, `content-rendering-helpers.md`). Recordings carry their own pin (`csp-spine.test.ts` `recordedPin`), so a prose change does not fail them. No done-criterion here depends on a model's behavior. Unproven and read by the reviewer: that an agent on the new prose runs the gates once. The `internal-gate-function/recordings/fidelity` transcript shows the deleted specimen command and stays as recorded.

## 6. Pitfalls

- P1 The new "no gate" line read as success. Removed by wording it as a count with "nothing verified", and by K1 O2 if chosen.
- P2 Font discovery reading a stale file. The project copy is what the built site loads, so it cannot be stale against the build. The design-stage `_font-delivery.json` is never globbed.
- P3 A leak pattern failing breadcrumbs. Removed by K4 O2 (parser, no dist regex).
- P4 The ported diff drifting from main. #809 files are identical today; the leaf diffs base against main again before applying. #810 is re-written, not patched.
- P5 Refuse-to-narrow blocking a wanted removal. Needs the stated reset path in the same leaf.
- P6 Fixed outputs landing while a caller still passes the flags. Unknown flags already exit 2 (`WP` `parseArgs`), so a missed caller fails loudly.
- P7 Parity moved into the registry runs on `page-assembly-finalize` too. Bind it to the routes that build.
- P8 Deleting the hand-run gate list while a route's prose still expects it (`whole-skill-default.md` never names the registry). The leaf greps every gate script name in prose.

## 7. Leaf split

| Leaf | Outcome | Waits on |
|---|---|---|
| L1 runner-names-unbound-route | #812 per K1 | none |
| L2 gates-run-once | R2, R3, R6; G6 into the registry | none |
| L3 specimen-check-removed | #824 per K2 | none. Shares `post-build-gate.md` with L2: serial. |
| L4 check16-reads-imports | #813 per K3, plus G7 | none |
| L5 inline-markdown-refuses-blocks | #814 per K4 | none |
| L6 csp-finds-inputs | #810 embeds (walk reference), fonts per K5, #825 per K6, G5 into the registry | N3 for the embed part. If A splits it, fonts and outputs hand off without N3. |
| L7 parity-owns-mockup-scope | #809 items 1 to 7, as-is port | N3 |
| L8 parity-after-review | item 8 per K7, G4 into the registry | L7; one-home-per-fact if K7 defers to it |
| L9 tailwind-guide-v4 | `@utility` kit file, compile test, K8 | N3 (the site fix is the reference). K8 O2 alone does not need it. |

No leaf waits on page-data-by-script or mini-blueprint-path. mini-blueprint-path has no map yet; K5 O1 removes its only tie to this chart (`font_delivery_path`). L2, L3, L6, L7 all edit `post-build-gate.md`: one order, not parallel.

## 8. Operator-only needs beyond the signposts

- None new for keys or grants.
- N3 should say whether the two `not-prose` component patches count as "the site's fix" for #811. B reads them as local and not ported.
- K5 O4 and K7 O2 change what a seed asked for (#810 treats the google pairs as a loss; #809 asks that a stale `_variant-code/` be "caught"). Under autopilot A may pick them, but each is worth one line to the operator.
