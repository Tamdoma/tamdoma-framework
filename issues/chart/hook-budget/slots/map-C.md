# Opening map, slot C: 26 open framework reports (#434, #471-#495)

Checked against framework HEAD `4561e7959c` on main, 2026-10-29. Every seed is tier "unverified intake", agent view, dated about 2026-10-28/29 in run logs where dated at all. Most cite vendored consumer release `7427df845a` or renderer 1.12.1. Each verdict below comes from re-reading the cited code on HEAD, so the mechanism is source-verified even though the seed itself was unverified.

Headline: 21 still present, 2 partial (#476, #478), 1 fixed (#495), 1 unverified with no repo fix point (#434), 1 by-design rule the report disputes (#475). No report was already covered by a merged fix except #495 and the exact trigger of #478.

## 1. Per report

### #434 Forks share parent scratchpad, parent files deleted
- Source: framework itself, network cvva-pbn-2026-q4, seen once.
- Mechanism: 5 `design-satellite-homepage` context-fork dispatches wrote into the parent session scratchpad. The parent's `o10/` folder vanished. No removal command was captured and fork transcripts were not inspected.
- Verdict: NOT REPRODUCIBLE-UNVERIFIED. Skill and subroutines on HEAD contain no scratch cleanup or `rm -rf` instruction. Scratchpad sharing and deletion sit in the Claude Code harness, not repo code. No merged fix, no fix point found.

### #471 Renderer hard-codes the phone menu toggle "Menu"
- Source: see-beyond-beauty network sbb-scarsdale-ny-2026-q4, renderer 1.12.1, operator review.
- Mechanism: `packageMenuHtml` emits a literal `Menu` label and base CSS paints one hamburger glyph on every site. `chrome.json` `menu_label` is parsed and never consumed.
- Verdict: STILL PRESENT in current renderer 1.13.0, `render.js:22363` literal, `:22103` glyph CSS, `menu_label` parsed at `:16110` and unused. No fix commit.

### #472 Section-background photo hidden behind `.bg-surface-card`
- Source: same network and renderer as #471.
- Mechanism: renderer wraps section photos in `<div class="bg-surface-card">` and its generated CSS gives that wrapper an opaque background. The site-design package contract never names the wrapper, so a package that does not style it shows a white box and no photo. `check-site-design` renders package pages with `photos: []` (`site-package-render.ts:797`), so the save check cannot see the defect.
- Verdict: STILL PRESENT. Identical wrapper at `1.13.0/render.js:22283`. Contract still silent. No fix commit.

### #473 Contact page unreachable, nothing checks contact is linked
- Source: same network as #471.
- Mechanism: `design-prep.ts:700` migrates `nav_routes` to section roots only. Contact is by contract never a root. `verify-network.ts:818-834` refuses unreachable roots only, so a built contact page with no inbound link passes.
- Verdict: STILL PRESENT, both files unchanged in this respect. No fix commit.

### #474 Every contact page names "the Formspark form service"
- Source: same network, 5 of 5 sites.
- Mechanism: every contact brief carries the same `contact_form_fact` (`prepare-briefs.ts:964`). Writers converge on one privacy sentence and name the vendor. No rule anywhere forbids naming the form provider in visitor copy.
- Verdict: STILL PRESENT as an absent rule. The exact channel that carried the name to the writer (brief, `contact-form.json`, prior knowledge) is still unlocated, same as the seed states.

### #475 Every site labels its about page "About"
- Source: same network.
- Mechanism: the chrome repeat rule bans repeated strings of 4 or more words across site pairs and exempts short conventional labels. Every writer picks "About". Enforced as written at `dedupe-chrome.ts:21`.
- Verdict: BY-DESIGN-QUESTIONABLE. The exemption was deliberate. The dispute is whether identical short nav labels count as a network fingerprint. This is a real fork, D6 below.

### #476 pretool-skill times out re-parsing a 132 MB transcript
- Source: see-beyond-beauty, release `7427df845a`, with a CPU profile. Strongest evidence in the set.
- Mechanism: `reconcileDeniedDispatchesInState` calls `denialKindsForTranscript` (`hook-state-tracking.ts:153`), which streams and JSON-parses transcript lines until the wanted tool_use_ids resolve. Cost grows with transcript size. `settings.json` gives the hook 8 seconds with block on failure, so every Skill dispatch in a long session is refused.
- Verdict: PARTIAL. `d9c0af17d9` (2026-10-21) merged one-pass-per-transcript with early exit, but unresolved ids still scan to end of file and every line still parses. Worse, `808046af4b` (2026-10-28) added a second transcript scan in `claimSlotDispatch` for slot liveness. HEAD is likely slower than the reported release. Timeout unchanged.

### #477 Template part names survive as headings
- Source: dr-v-wellness network, release `7427df845a`.
- Mechanism: `PART_LABELS` stores labels with the article, for example `the short answer`. `normalizeLabel` (`assemble-page.ts:246`) keeps "the", so the forbidden-heading check at `:394` matches "The short answer" and never the "Short answer" writers actually emit. `assertMethodologyNote` separately rewards a heading containing "methodology" plus a part label.
- Verdict: STILL PRESENT verbatim. The check itself was the fix for an earlier report (#408 family) and shipped with this gap.

### #478 Sitemap titles hyphenless slug "contactus" as "Contactus"
- Source: sun-aesthetic network.
- Mechanism: the `display_title` fallback ends at `titleize(rawSlug)` (`generate-sitemap.ts:672`). `titleize` splits only on `-`, so a real-world compound slug becomes one fake word and flows into schema name, brief title and h1.
- Verdict: PARTIAL. `16b609369e` (2026-10-26) removed the contact slug pool, so the exact reported case is fixed. `titleize` and the fallback are unchanged for every other pool-drawn page kind. Any hyphenless compound slug still in a pool produces the same class.

### #479 pretool-skill takes about 10 s in a long session
- Source: cvva-pbn-2026-q4, transcript 48 MB, hook state 10.6 MB, 1024 subagent transcripts.
- Mechanism: same hook as #476, wider profile. Per dispatch the hook re-reads the whole transcript (`readFileSync` at `hook-state-tracking.ts:239`), the whole `.hook-state.json`, rebuilds the skill registry from all `SKILL.md` files (the cache is per-process and each hook call is a fresh bun process), and hashes every dirty file under declared outputs (`step-baseline.ts:274`).
- Verdict: STILL PRESENT. All four costs unchanged on HEAD. Timeout still 8 at `settings.json:119`. #476 and #479 are two reports of one defect family, not two defects.

### #480 Photo-gate halts SITE_PACKAGE_MISSING on fresh 1.12.1 sites
- Source: dr-v-wellness, phase network-photo-gate.
- Mechanism: blueprint `satellite-network-v2.md` runs network-photo-gate before network-homepage-design. Since renderer 1.12.0, prepare requires a site-design package, which only homepage-design creates. `photo-gate.ts` runs its per-site prepare loop before the reply branch, so even a skip reply hits the halt via `site-dist.ts:690`.
- Verdict: STILL PRESENT. Phase order unchanged. The homepage-design skill already contains its own photo-gate detour, so the standalone pre-design phase is a leftover of the 1.12 package cutover.

### #481 Website photo intake emits one 1920 px WebP, no smaller width
- Source: klobuk-website, release `7427df8`.
- Mechanism: `photo-intake-optimizer.ts` produces one `resize({width:1920}).webp({quality:80})` output and one `output_path` per source. Nothing downstream can pick a smaller candidate. First weight measurement is the Lighthouse floor at page-assembly-finalize.
- Verdict: STILL PRESENT on the website lane. The satellite lane already solved this in `f2c4863b75` (srcset widths 640 and 1024 in `site-dist.ts`). The framework now carries two photo pipelines and only one has derivatives.

### #482 verify-lighthouse-floor serves dist uncompressed, ignores load
- Source: klobuk-website.
- Mechanism: the gate serves dist through `static-http.mjs`, which never negotiates content-encoding, so text assets count at raw size while the deploy target compresses. The gate also runs with no machine-load check, so ambient load lands in the score. Same build scored 52, 71 and 81 in the gate against 85 on a brotli loopback server on a quiet machine.
- Verdict: STILL PRESENT. No content-encoding path in `static-http.mjs`, no load guard in `verify-lighthouse-floor.js`. Last change 2026-10-24, before the report.

### #483 Composition checks 16, 17, 18 key on file names
- Source: klobuk-website, 18 or more false findings.
- Mechanism: `composition-checks.js` matches pages by `relPage === slug`, and `verify-composition-coverage.js:206` uses the `.astro` basename as page identity. Neither reads the composition's own page, variant or template-route fields, so pages under `src/pages/gljive/<slug>.astro` or `[hub]/[slug].astro` fail.
- Verdict: STILL PRESENT. File-name matching identical on HEAD. Same pattern as earlier reports #453 and #248 against sibling checks.

### #484 navigation-spec-v1 has no action-link shape
- Source: klobuk-website.
- Mechanism: every nav entry is modeled as a route. `invalidLink` in `lib/navigation/index.js` requires `href` to be a string, so a footer consent-reopen entry `{href: null, action: "consent-open"}` fails spec validation before nav-closure classification even runs.
- Verdict: STILL PRESENT, sharper than the seed. No action branch anywhere in the nav library.

### #485 verify-script-execution contradicts the consent rule
- Source: klobuk-website.
- Mechanism: `verify-script-execution.js` navigates, sleeps, then polls for `window.gtag` and the gtag request on first load with no consent step. The analytics-config rule says nothing may load before consent, and sibling gate `verify-consent-lifecycle` requires exactly that first-load state. A consent-correct site fails one gate or the other.
- Verdict: STILL PRESENT. Zero occurrences of "consent" in the file on HEAD.

### #486 Hard-break from a refused dispatch blocks phase close forever
- Source: metro-pain-centers, release `7427df845`, phase content-verify.
- Mechanism: `handoff-schema.ts:62-68` records a contract-input hard-break on every Skill refusal, including `skill-not-allowed-in-phase`, keyed to the handoff's phase. `hardBreakReplaced` (`residue-triage.ts:654`) clears a break only when the same dispatch completes or a later completed dispatch has the same skill, phase and blueprint. A phase-illegal skill can never do either. Hard-breaks are never acceptable, so no disposition path exists. The operator cleared it by hand-editing hook state.
- Verdict: STILL PRESENT verbatim. Later commits refined identity matching and kept the replacement condition.

### #487 JSON-LD ships unresolved content-weaver `$ref` markers
- Source: sun-aesthetic-clinic, almost every page, network-build audit passed.
- Mechanism: `arch-discover-page-schema/process.md:24` preserves `{"$ref":"content-weaver:<slot>"}` into schema payloads, and its Downstream Contracts section assigns resolution to write-satellite-content and slot validation to the network audit. No code does either job. The renderer serializes the payload verbatim into JSON-LD. Fixture seeds on HEAD carry the same `$ref`s, and an orphan git blob holds a substitution snippet, which suggests a resolver existed in an earlier iteration and was lost.
- Verdict: STILL PRESENT. Resolution lives in agent-read prose only. No boundary check exists anywhere on the producer-to-renderer path.

### #488 Verification gates run inside the 8 s SubagentStop budget
- Source: klobuk-website.
- Mechanism: forked dispatch completion runs through `subagentstop-skill.ts`, registered at `settings.json:223` with `timeout: 8`. Completion calls `runVerificationGates` inline (`skill-completion.ts:335`), spawning gates whose declared timeouts run to 60, 110 and 300 seconds. The harness kills the hook, the gates leave no run record, and residue then refuses acceptance.
- Verdict: STILL PRESENT. One fixed hook budget bounds a variable skill-declared workload whose sum exceeds 900 seconds. No reasonable timeout value fixes this.

### #489 Legacy homepage-design folder halts 1.12.x builds
- Source: framework, release `7427df845`.
- Mechanism: `render-sites.ts:598` runs the homepage-design binding check whenever the folder exists. Renderer 1.12.0 and later build only from `site-design/` and never read that folder, yet stale legacy bindings are checked against current copy and halt the build.
- Verdict: STILL PRESENT. Folder presence is used as a capability test. No `PACKAGE_MIN_RENDERER` upper bound. Straight one-clause fix available.

### #490 Text contrast scored against DOM ancestors, not paint order
- Source: klobuk-website, 203 false fails against a measured 16.29:1.
- Mechanism: the contrast collector walks `parentElement` chain and composites ancestor backgrounds. An `position:absolute` header paints over a dark hero, but its DOM ancestors are body and html, so light header text scores about 1:1 against the light page background.
- Verdict: STILL PRESENT. Collector still walks ancestors with no positioning or stacking branch. Later commits fixed unrelated base and opacity bugs in the same file.

### #491 BUILD_ORIGIN_ROUTES_MISSING on homepage route `""`
- Source: klobuk-website.
- Mechanism: the kit writer `pattern-build-origin.cjs:93` records `pages.map(p => p.pathname)` verbatim, and Astro reports the root pathname as `""`. The reader `site-capture.ts:134` throws on an empty entry before its own normalization, which would have produced `/`.
- Verdict: STILL PRESENT. Producer and consumer in the same repo disagree on the spelling of the root route. Reader-side normalization is the removing fix because it also covers already-written dist records.

### #492 Repair rebuild voids every accepted checker complaint
- Source: klobuk-website.
- Mechanism: acceptance binds to the dist build identity and tree hash (`residue-triage.ts:385`) and to manifest sha. The render-verify repair lane must rebuild, so every earlier phase acceptance goes void, `verification-gate-failure.ts` then blocks all Skill dispatch, and `recheck-completion.ts:578` refuses the passed attempt on the now-closed phase. No supported re-bind path exists.
- Verdict: STILL PRESENT. An earlier chart, accepted-residue-phase, fixed one cross-phase freshness case inside `residueDisposition`. This report is the next case of the same binding model, which shows per-case patching of that function is not converging.

### #493 development-render-verify cannot close after a shared-component repair
- Source: klobuk-website, blueprint national-brand-website.
- Mechanism: the phase is both `parallelizable` and `repairs_with`. `checkManifestRule` (`advance-phase.ts:455`) requires a generation (non-repair) record naming the manifest, which `test-verify` never produces. Coverage then marks all 18 units unfinished because a shared-component repair changed their recorded input revisions (`unit-outcomes.ts:677`). Only a full re-run of every page-assembly batch restores close.
- Verdict: STILL PRESENT. Two close contracts written for two different skills are combined on one phase, and repair records are excluded from the manifest rule by construction.

### #494 Renderer byte-identity test fails under test ordering
- Source: framework, branch contact-form-profiles, reproduced identically on retry and on merge-base.
- Mechanism: `renderer-pair-release.test.ts:436` spawns `git hash-object` without a `cwd`. Earlier test files in the same bun invocation chdir into a tmpdir and delete it, so git runs in a stale or deleted directory and all roughly 707 renderer files count as changed. Run alone, and via the package script, the test passes.
- Verdict: STILL PRESENT. The sibling `ls-files` spawn two sections earlier sets `cwd: SKILL_DIR`. One-line fix.

### #495 Capture-settle tests fail intermittently in full merge verify
- Source: framework, observed 2026-10-28/29.
- Mechanism: settle was judged by a single-point quiet check. Under merge-level load, a CDP request event on a different emitter could arrive after the check.
- Verdict: FIXED. `8f093c9246` on HEAD makes settle hold a 100 ms real quiet window across consecutive page tasks and names these tests. Because the failure is intermittent under load, non-recurrence cannot be proven without a loaded verify run. Record only, with recurrence watching.

## 2. System view: groups by shared cause

### G1. Checkers re-derive identity from convention instead of reading what the producer declared
Reports: #472, #473, #483, #484, #487, #489, #490, #491, and #485 in part.

Inputs already exist and are correct: composition `page` and `variant` fields, nav entries that want to name an action, the consent mode the analytics config emits, the renderer version that decides which design folder is live, Astro `pathname` values, schema payloads containing visible `$ref` markers, photos in `photos.json`. Outputs are false findings, false halts, and shipped defects the gate never saw, because each checker instead recomputes the fact from a file name, an href shape, folder presence, DOM ancestry, or a render with photos removed.

Loop: a new legitimate artifact shape appears (dynamic routes, an action link, an empty-string root, an overlay header). The convention-keyed checker breaks. A per-shape patch lands in that one checker. History shows this directly: #248 and #453 named the same file-name pattern in sibling checks, and #483 is the next sibling. Each patch leaves every other checker holding its own copy of the derivation, so the class keeps producing reports.

Redundant part to remove: the derivations themselves. Where the producer declares the field, the checker reads the field and the filename, href and ancestry logic is deleted, not extended. Where the checker must see shipped output (#472 photos, #487 markers), it renders or scans the emitted artifact instead of a reduced stand-in. Standing design already requires writer and checker to share one rule definition. These reports are that rule being broken in eight places.

### G2. Validity bound to artifact bytes in a blueprint whose own repair lane rewrites those bytes
Reports: #486, #492, #493. All three blocked a real run and were cleared by hand edit, full re-run, or not at all.

Inputs: accepted complaints bound to dist tree hash and manifest sha, unit outcomes bound to input revisions, hard-breaks keyed to a dispatch that must be replaced by an identical later dispatch. Outputs: after any prescribed repair, every acceptance voids, every unit reads unfinished, and a refusal that ran nothing blocks close permanently. Closed phases cannot rerun, so the state has no exit.

Loop: the blueprint prescribes a repair. The repair rewrites the bound artifact. The binding model reads that as staleness. The only recovery is a full re-run or a hand edit of state. The next repair repeats it. A second loop sits in the code: accepted-residue-phase charted one freshness case into `residueDisposition`, and #492 arrived as the next case, with #486 and #493 in the same family. Per-case conditions keep stacking in residue-triage because the model underneath them assumes accepted artifacts stay frozen.

Redundant part to remove: whole-artifact binding where a repair record already names what changed. One re-bind rule replaces the per-case conditions: a change made by a phase's own `repairs_with` record carries acceptances forward and marks the repaired units current, subject to the repair lane's own verify rerun. Separately, a refusal that ran nothing should never create a phase-bound break at the recording site. Both are deletions of conditions, and together they remove the class rather than adding a ninth freshness case.

### G3. Hook cost grows with session history; the budget is fixed
Reports: #476, #479, #488.

Inputs to admission: the full transcript, a `.hook-state.json` that grows without bound until lifecycle prune, every `SKILL.md`, and every dirty file under declared outputs. Output: at roughly 100 MB of transcript, every Skill dispatch in the session is refused and blueprint progress stops. #488 is the same shape from the other side: an 8 second budget around a workload that is skill-declared and can exceed 900 seconds.

Loop: the longer and more successful a session is, the slower admission gets, until the tool that tracks the work blocks the work. The workaround, start a new session, resets the growth, so the root cause survives every incident. Meanwhile each new liveness feature adds one more scan of the same transcript, as `808046af4b` did five days before this batch. Nothing in the hook can tell "done" from "slow", so timeout with block-on-failure turns a performance number into a total stop.

Redundant part to remove: re-deriving event truth from the transcript at admission time. Denial kinds and slot terminal states are known at the moment the event happens. Record them in hook state then, and the transcript scans delete outright. For #488, move gate execution out of the hook entirely so the budget pays only for bookkeeping. Raising any timeout is the stacking option and loses to both.

### G4. One authored string replicated to every site becomes a network fingerprint
Reports: #471, #474, #475, #477, #478.

Inputs: one renderer literal, one brief fact copied into every contact brief, one exempt label class, template part names used as writer guidance, pool slugs copied from real sites. Outputs: five supposedly independent sites sharing a menu label and glyph, about labels, a vendor-naming sentence, template headings, and title patterns. The product's whole value is that these sites must not read as one network, and the only sensor that caught four of these five was an operator eyeballing finished sites.

Loop: the check defines what is acceptable (4-plus words, labels beginning with "The", slug shape). Writers and renderers converge on the exempt form because it is the path of least effort. The check passes. Sameness ships. The satellite chart history shows this renewing itself: satellite-sameness, satellite-identity-spread, satellite-copy-variety, satellite-name-checks and satellite-page-titles are earlier charts on the same cause, each fixing the strings then visible.

Redundant part to remove: the exemptions that define the safe harbor, plus renderer ownership of strings the package already owns everywhere else. Compare emitted chrome and headings across the network as rendered output, with one shared definition used by writer instruction and checker. Fixing individual strings again would repeat the last five charts.

### G5. The 1.12 package cutover left renderer and package seams unowned
Reports: #471, #472, #480, #489, and the frozen-copy half of #487.

Inputs: a renderer that since 1.12.0 builds from a site-design package, blueprints and gates written before that requirement, legacy design folders from the earlier contract, and 35 frozen renderer versions of roughly 700 files each. Outputs: markup injected by the renderer that no contract names, a phase ordered before the thing it needs, and halts over folders nothing reads.

Loop: because each renderer fix requires freezing a new full version and re-recording expectations across versions, small renderer defects wait. Consumers pin a version per site, so a framework fix does not reach live networks either. Reports then re-arrive per consumer network on old pins, and each one looks new. Seeds #471 to #475 are exactly that: one operator review of one network on 1.12.1, with every defect still live in 1.13.0.

Redundant parts to remove: the standalone pre-design photo-gate phase (the design skill already runs the same gate as a detour), the legacy homepage-design binding check for package-era renderers, and `PACKAGE_MIN_RENDERER` copied in three files (`site-dist.ts:58`, `render-sites.ts:84`, `variant-assignment.ts:597`). Batch all renderer-touching fixes into one freeze so the version cost is paid once for this batch.

### G6. Weight and performance are first measured at the last gate, through a distorted sensor
Reports: #481, #482.

Inputs: a single-derivative photo pipeline on the website lane and a loopback server that serves uncompressed bytes on a machine of unknown load. Outputs: a 427 KB hero discovered only at finalize, and one build scoring 52 to 85 depending on serving and load, which no one can act on.

Loop: no cheap deterministic signal exists early, so the expensive noisy gate is the first measurement. Noise produces retries and fix rounds, which cost the time the gate was meant to save, which teaches operators to distrust the number. The satellite lane already broke this loop with set derivative widths, and the website lane, a second copy of the pipeline, never received them. Two producers for one job is the redundancy.

Removal: one derivative policy shared by both lanes, a byte budget checked at intake where it is deterministic, and a local server that serves the way the deploy target serves. A load reading that refuses to score on a busy machine is honest sensor behavior, not a weaker gate.

### G7. Tests timed and located by ambient state
Reports: #494, #495 (fixed).

Inputs: process cwd inherited from whichever test ran before, and wall-clock quiet judged at a single point under parallel load. Outputs: failures that exist only in the composition the merge verify runs, never in the file a leaf runs alone, so they surface at the most expensive point and force retries. #495's landed fix, holding quiet over a real window instead of sampling it once, is the right shape. #494 remains: state the cwd on the spawn, matching the sibling call two sections up, and the ambient dependency deletes.

### Reports outside the groups
#434 stands alone: a harness-level scratchpad deletion with no captured command and no repo code path. It shares a theme with G3 only in that parallel work and shared mutable locations are involved, which is too weak to chart on.

## 3. Material forks

### D1. How admission stops scaling with the transcript (#476, #479)
- O1: record denial kind and slot terminal state in hook state at event time. Delete both transcript scans. Bound the state read and registry build by a cache keyed on the skills directory.
- O2: keep the scans, substring-filter lines for the wanted tool_use_id before JSON.parse.
- O3: raise the timeout.
- Pick: O1. It removes the growth term instead of making it cheaper. O2 is acceptable inside the same leaf only as the read path for records written before O1.
- O1 can break: in-flight consumer sessions hold state records without the new field, and crash recovery that currently rebuilds truth from the transcript loses that source. The leaf must state what an old record means. O2 invites the next scan addition. O3 invites the same incident at a larger transcript.

### D2. Where verification gates run (#488)
- O1: detach gate execution from SubagentStop into the existing completion-notice and recheck path. The hook records "gates pending" and returns.
- O2: per-skill hook timeout registration sized to declared gate timeouts.
- Pick: O1. The workload is unbounded by design, so no budget is correct.
- O1 can break: the dispatcher loses its synchronous gate-failure signal, and phase advance must consume an asynchronous record. The new sensor must distinguish pending, failed and passed, or a killed gate reads as success. O2 needs harness support that may not exist and keeps 900 seconds of work inside a stop hook.

### D3. What a repair does to earlier validity (#492, #493, with #486 at the recording site)
- O1: a `repairs_with` completion record re-binds the acceptances and unit outcomes it legitimately changed, at repair close, after the repair lane's verify rerun passes.
- O2: drop build and manifest identity from checker bindings for repair-capable blueprints.
- O3: exempt gate-handoff closes from manifest coverage only (the #493 half), leaving #492 as is.
- Pick: O1, plus deleting the hard-break record for `skill-not-allowed-in-phase` in #486. One model covers all three reports: validity follows named repair records, and nothing that ran nothing blocks anything.
- O1 can break: a repair that reintroduces an accepted defect could carry a stale acceptance forward. That risk is only acceptable if the repair close requires the affected checks to rerun, and the leaf needs a deliberate-break test proving a reintroduced defect still fails. O2 invites genuinely stale findings to pass silently. O3 leaves the bigger half in place.

### D4. Who owns the section-photo wrapper (#472)
- O1: the renderer ships a default for `.bg-surface-card` that lets the photo show, and a package may override it. The save check renders pages with a real photo fixture so the seam is visible.
- O2: the site-design contract names the wrapper and the save check refuses packages without a rule for it.
- Pick: O1. It fixes already-saved packages and removes the invisible-photo outcome. O2 makes every saved package fail a new rule and still allows a rule that hides the photo.
- O1 can break: design variety narrows if the default is visually opinionated. Keep the default minimal: photo visible, text legible, nothing more.

### D5. Photo-gate phase order (#480)
- O1: move network-photo-gate after network-homepage-design in the blueprint, and skip the prepare loop when the reply is skip.
- O2: keep the order, make prepare conditional on reply kind only.
- Pick: O1. The design skill already runs this gate as a detour, which is evidence the post-design position is the intended end state.
- O1 can break: preview folder timing for placements flows and favicon allocation that rides the same prepare pass. In-flight networks at the old position need a stated path.

### D6. Identical short chrome labels (#475, with #474)
- O1: extend the cross-site collision check to `nav_labels` and `menu_label` values regardless of word count, with an explicit small allowlist if the operator wants one (Home is the only plausible entry). Add "never name the form provider" to the contact page kind.
- O2: keep the under-4-words exemption as conventional usability.
- Pick: O1 under autopilot, on the product's own goal: these sites exist to not read as one network, and five identical "About" labels alongside an identical menu and an identical vendor sentence is a fingerprint regardless of each item being conventional alone.
- O1 can break: writers must vary labels readers expect to be standard, and existing networks gain collisions at their next rebuild. Name that scope in the leaf rather than discovering it in a consumer run.

### D7. Script-execution gate on consent-gated sites (#485)
- O1: read the analytics consent mode, grant consent in the page, then poll. The gate then proves the real post-consent path.
- O2: skip provider checks when consent-gated and let verify-consent-lifecycle own the area.
- Pick: O1. O2 deletes coverage of whether analytics ever loads.
- O1 can break: a synthetic grant could pass while the real banner interaction is broken. Consent-lifecycle already covers the banner, so the pair stays sound.

### D8. Which field names a page and a nav entry (#483, #484)
- O1: artifact fields are authoritative. Composition checks resolve through the composition page, variant and template fields. `navigation-spec-v1` gains an action entry shape with `href` absent, and closure checks skip action entries.
- O2: tighten and enforce the file-name and href-only conventions instead.
- Pick: O1. The fields exist because dynamic routes and action entries are real. Convention enforcement would outlaw shapes the product already ships.
- O1 can break: every consumer of the nav spec must tolerate the new entry shape, and compositions missing the fields need a clear refusal rather than a silent fallback to file names.

### D9. Where content-weaver `$ref`s resolve (#487)
- O1: an executable resolver in write-satellite-content finalize, with the network audit scanning emitted schema payloads for any surviving marker, both sharing one marker definition.
- O2: audit scan only. Resolution stays in agent prose.
- Pick: O1. The prose contract is precisely what failed, and a scan alone converts a silent defect into a halt with no owner able to clear it.
- O1 can break: a slot with no matching content must halt by name rather than emit empty text. State that behavior in the leaf.

### D10. What the Lighthouse gate models (#482)
- O1: `static-http.mjs` negotiates compression for text types as the deploy target does, and the gate reads machine load and refuses to score above a stated threshold instead of emitting a number.
- O2: keep raw serving as a deliberate worst case.
- Pick: O1. A worst case nobody deploys to measures the server, not the site, and the 52 to 85 spread proves the current number carries no signal.
- O1 can break: other `static-http` consumers asserting exact served bytes or transfer sizes. Those assertions were measuring the distortion and should be named in the leaf.

### D11. Overlay text contrast (#490)
- O1: when an element sits in a positioned stacking context with no opaque ancestor background, report unresolved rather than a false fail, and sample what paints under the element's rect where that is cheap.
- O2: full paint-order resolution for every element.
- Pick: O1. 203 false fails destroy the gate's credibility today; unresolved is honest.
- O1 can break: genuine overlay contrast defects become advisory until sampled. That is a smaller loss than a gate operators learn to ignore.

### D12. Hyphenless pool slugs (#478 residual)
- O1: reject slugs that are not single words or hyphenated word sequences at pool build, where slug shape is already validated.
- O2: teach `titleize` word boundaries, or add a pre-render title sanity check.
- Pick: O1. It removes the input class at the boundary that copies real-world slugs. O2 guesses at word boundaries forever.
- O1 can break: pools holding legitimate hyphenless brand slugs get rejected and need an explicit title instead of a derived one.

## 4. Pitfalls

- R1: every renderer fix carries a freeze of roughly 700 files plus re-recording expectations across versions. Splitting #471 and #472 into separate release leaves pays that twice. One freeze leaf removes it.
- R2: consumers pin renderer versions per site, so a framework fix does not repair any live network. Leaves that close these seeds must name the existing operator-run upgrade path as the delivery route and must not claim consumer sites are fixed.
- R3: raising the 8 second hook timeouts will be proposed for #476, #479 and #488 because it is the smallest diff. It converts none of them and guarantees recurrence at larger scale. Remove or move the work.
- R4: D3's re-bind can silently accept a real regression a repair introduced. Only a rerun requirement plus a deliberate-break test removes this risk. Without that test the leaf is not done.
- R5: #474's input channel is unlocated. A leaf that only adds a "do not name the provider" sentence to writer guidance may miss a structured input that will re-teach the name. The leaf should first trace one real contact brief's full input set.
- R6: new or widened checks (#473, #475, #478, #487) will fail existing saved packages, pools and networks at their next run. Each leaf must state whether it binds at save, at audit, or only for new builds, before implementation.
- R7: seeds cite vendored copies with line numbers from `7427df845a`, about 500 commits behind HEAD. Plans written from seed line numbers will drift. Use the HEAD locations in this map.
- R8: #494 and #495 cannot be proven by running the file alone. Proof must run the failing composition: the named multi-file invocation for #494, and for #495 a loaded verify run or an explicit statement that recurrence stays unproven.
- R9: the hero component named in #481 is consumer kit output, not framework source. The framework leaf ends at derivatives and the srcset data the kit consumes. Consumer regeneration is separate work and should not be charted here.
- R10: D1 changes what hook state must contain. Sessions and consumer installs mid-flight hold the old shape. The reader's behavior on a record without the new field is a design decision, not an implementation detail.

## 5. Proposed split

Six charts, one per destination outcome. Only two ordering constraints are real, both noted.

### C1. Hook work bounded (G3)
Destination: no hook performs work that grows with session history or runs skill-declared workloads inline, so long sessions keep dispatching.
- L1: record denial and slot outcomes at event time, delete transcript scans, bound state and registry work (#476, #479, D1).
- L2: detach verification gates from SubagentStop (#488, D2).
- L1 and L2 touch different hooks and can run in parallel.

### C2. Repair lane keeps validity (G2)
Destination: a blueprint's own prescribed repair never voids the proof it was meant to restore, and a refused dispatch that ran nothing never blocks a phase.
- L1: stop recording a phase-bound hard-break for phase-illegal skill refusals (#486). Independent, smallest, can land first.
- L2: repair records re-bind acceptances at repair close with affected checks rerun (#492, D3), including the deliberate-break proof.
- L3: repair records mark repaired units current and satisfy manifest coverage for `parallelizable` plus `repairs_with` closes (#493, D3).
- Order: L3's design depends on L2's re-bind model. Code areas differ, so this is a design dependency, not a code dependency.

### C3. Satellite renderer seams (G5, with G7's #494)
Destination: a fresh network on the next renderer builds with package-owned chrome, visible section photos, and no halts from pre-cutover artifacts or phase order.
- L1: one renderer freeze: `menu_label` consumed, menu glyph moves to package CSS, `.bg-surface-card` ships a visible-photo default (#471, #472 renderer half, D4). Include the `cwd` fix in `renderer-pair-release.test.ts` (#494), since this leaf already edits that file for the new version, and prove it with the multi-file invocation from R8.
- L2: site-design contract names the wrapper and the save check renders with a photo fixture (#472 contract half, D4). Depends on L1's final markup.
- L3: skip the legacy homepage-design binding check at renderer 1.12.0 and above (#489). Independent.
- L4: blueprint photo-gate order and skip-reply prepare (#480, D5). Independent.

### C4. Satellite emitted-output checks (G4, plus #473 and #487 from G1)
Destination: satellite checks judge the network as rendered, so cross-site sameness, template headings, invented titles, unlinked contact pages and unresolved schema markers are caught before an operator sees the sites.
- L1: part-label normalization strips the article, and the methodology-note requirement stops rewarding label headings (#477).
- L2: cross-site chrome label collisions regardless of length, plus trace the contact brief inputs and ban provider naming (#475, #474, D6, R5).
- L3: pool-build slug word rule (#478 residual, D12).
- L4: contact reachability in verify-network (#473).
- L5: executable `$ref` resolver and audit marker scan sharing one definition (#487, D9).
- All five are independent.

### C5. Website gates read declared fields (G1)
Destination: dev-build-astro gates resolve pages, nav entries, consent state, paint and routes from what producers declared and browsers paint, not from naming conventions.
- L1: composition checks 16, 17, 18 and coverage resolve through composition fields (#483, D8).
- L2: navigation-spec action entries and closure handling (#484, D8).
- L3: script-execution grants consent per analytics config before polling (#485, D7).
- L4: contrast reports unresolved, or samples paint order, for out-of-flow elements (#490, D11).
- L5: build-origin reader normalizes the empty root route (#491). Smallest leaf in the batch.
- All five are independent.

### C6. Image weight measured early and honestly (G6)
Destination: photo weight is bounded deterministically at intake, and the Lighthouse floor measures deployed-like serving on a machine quiet enough to trust.
- L1: width derivatives and srcset data for the website photo pool, reusing the satellite lane policy, plus an intake byte budget (#481, R9).
- L2: compression in `static-http.mjs` and a load guard in verify-lighthouse-floor (#482, D10).
- Independent of each other.

### Record only, no leaf
- #434: unverified, seen once, no captured command, no repo code path. Revisit only if fork transcripts from a recurrence show a removal command. Charting a fix now would codify a guess.
- #495: fixed by `8f093c9246` already on HEAD. The remaining honest state is "recurrence unproven under load", which merge verify either confirms over time or refutes with a new report. No fix is justified.
- #478 exact reported case: fixed by `16b609369e` removing the contact slug pool. Recorded here so the door does not re-chart it. Only the residual class is charted, as C4 L3.

### Sequencing note
C1 and C2 unblock runs that currently stop dead, and both were hit by three separate consumer repos in this batch. C3 and C4 need an operator-run renderer upgrade per live network before any consumer sees value (R2). C5 and C6 are all independent small leaves. Nothing else orders the work.
