# Map A: Stopsol intake #123-#175

Evidence base: framework HEAD 09f8b8047; Stopsol working tree (release dbfc9b7db, 112 locally modified framework files, `git diff` saved at scratchpad/stopsol-local.diff); five read-only verification passes with in-process classifier calls.

## Verdicts
- REAL at HEAD: 49 seeds.
- FIXED upstream: #160 (5f1a69f5e, a26da465a, 82c250dd6, c9486a427, 27497e82e, e9e8fa5df: component-build route, image-prop-wiring in data-extraction-finalize), #168 (b578a9b98, fcde509be, b3317688e: page-assembly-prep runs apply-config). Stale text left: local-business-website.md:1642.
- PARTIAL: #143 (601be7524 made offer inputs optional; `workspace` still required, offers.yaml path placeholder unresolved), #142 (Route fixed by e9e8fa5df; `## Summary`/`Coverage:` still missing), #164 (unmappable component finding is intended per component-coverage.md:65; repairs.json collision is cosmetic since checkGateRule binds by gate_handoff_id), #162 (full mirror real; the second copy came from Stopsol's own bundle), #151.
- Worse at HEAD: #137 (blepsis cutover deleted browser-core; `blepsis render_html --output <guarded>` BLOCK; no documented form can write evidence under .spec), #144 (`.candidate` staging file also unlaned).
- New regression found: e9e8fa5df set mockup `lens-client-review` to `route: site-review` (local-business-website.md:94), which never runs `connectors/publish`, so the blueprint cannot reach the mockup upload at all.

## Pitfall across all clusters
Stopsol's local patches target dbfc9b7db. HEAD moved batch-lane filter (batch-size-fit.ts:92), split content-extraction-finalize (Step 4.1 now finalize/coverage.md:72-78), cut whole-skill-default, and replaced browser-core with blepsis. Several patches are symptom fixes or conflict with HEAD (#143 route patch drops HEAD's 8-entry route; #160 scope section obsolete; #137 doc patch hits browser-policy block; #158 patches the old spot). Leaves are designed from HEAD, never by porting the Stopsol diff. Stopsol needs an operator step: discard local framework edits before the next update (admin-factory-update stops on local edits).

## Proposed charts (destination = observable outcome)

### C1 phase-close (#124, #125, #128, #152, #159; plus 3-variant count in check-review-summary.ts:76, verify-variant-plan.ts:87,91)
Outcome: a phase closes when its declared result passes its checks, abandoned runs and partial-residue retries never block, and operator decisions (variant chosen, residue accepted) are recorded inputs.
Forks:
- F1.1 Close rule: (a) result + checks, dispatch records only as live-writer lock; (b) keep run-record rule, add operator release/accept controls; (c) narrow: residue-unit supersession only (#159) + release control for killed records.
  Breaks later: (a) provenance weakens; coverage today is file existence only (manifestMissingUnits), so result checks must read content; race with a still-running batch; tests phase-advance-replays r2/r3/r4/1070-1218 and design record issues/closed/phase-completion encode the current rule. (b) keeps bookkeeping drift and operator toil. (c) fixes the two seen traps, leaves #125's direct-mode work uncounted.
- F1.2 Where operator decisions live: workspace state.md frontmatter (durable; managed fields hook-state-checkpoint.ts:761-777) vs .hook-state.json (transient) vs new userprompt control next to CHECKPOINT OVERRIDE (userprompt-controls.ts:155).
- F1.3 Variant count: fixed 3 vs planner-declared N with "chosen" narrowing every later gate. Stopsol patch put `chosen` in summary.json written by the audit worker: a worker can drop failing variants. Chosen must be operator-written.
Practitioner Q: who may declare a variant dropped; does dropping delete files or only stop judging them.

### C2 phase-machinery-defects (#134, #130, #172, #164)
Independent point fixes, no fork for three:
- #134 hook-state-checkpoint.ts:640 `\s*` crosses newline; same unanchored shape at :638. Use upsertProgressionField (line 513).
- #130 deliverable-verification.ts:36-51 bullet parse; blocked verification skips commit with only a WARN (skill-completion.ts:399-400, 437-439). Fix both: parse path from bullet, and a blocked result becomes visible failure, never silent.
- #172 all 16 dev-build-astro gates bind `phases: ["development"]`; no blueprint has that phase (skill-completion.ts:556-559). Blocking gates are dead. High severity. Fork: bind to exact split names vs a phase-family match. Turning them on will surface #166/#170 false positives, so C9 verifier fixes must land with or before it (actual dependency).
- #164 fork: component findings need a component repair skill vs keep unmappable + operator path; per-gate repairs dir.

### C3 guard-blocks-sanctioned-work (#137, #146, #147, #131)
Root: spec-bash-write guarded mode is an executable allowlist (classify-spec-bash-mutation.ts:928-984), so reads and sanctioned tools are blocked.
Forks:
- F3.1 Which rules: O1 trust exact `bun run integration <name>` form (#146 upload/resolve), O2 per-argument read-only commands sort/uniq/cut/paste/tr/sed w/o -i (#147), O3 blepsis with its output path run through decideSpecPath (#137), O4 name deciding classifier in the block (#147). Pitfalls from LESSONS: special-cased command word skipping shared checks (2026-09-18), classify read sources vs destinations (2026-10-01), normalize before guard (2026-09-19). python/heredoc stays blocked.
- F3.2 Lens pull/resolve has no CLI for review-state.ts; add one under .claude/ vs move staging out of .spec (Stopsol moved staging to .temp/lens-publish).
- F3.3 #131 placeholder gate: use existing FRAMEWORK_OWNED_FAMILIES/specPathFamily (validate-spec-path.ts:50-56, 386) to exempt framework-owned files and drop the bare schema.md exemption; separately, should quoted/fenced text in logs count (browser policy has ```historical escapes).

### C4 consumer-repo-health (#132, #133)
- #132 fork: limit relay rule to files in the shipped release tree (fits update-ownership design.md:11,98 "nothing retired is deleted", ownership-model "no config list") vs release-carried removal list (reopens #45/#66) vs transition note. Doctor-lanna still red today.
- #133: in-process classifier for the 35 cases + 1-2 spawned cases, or explicit timeout. Latent on this machine (3.71 s vs 5 s).

### C5 batch-log-contract (#136, #142 + 6 more batch skills)
6 of 11 batch skills lack `## Summary`/`Coverage:` (design-variant-batch, dev-assemble-batch, dev-extract-batch, test-check-batch, test-meta-tag-batch, test-schema-batch) plus test-audit-design-impeccable SKILL and 3 phase subroutines. Root: validate-log-route gate (b6df82fc4) added, self-contained batch templates never updated, no injection of _shared logging contract into batch workers.
Fork: fix each template vs inject one shared log contract into every batch worker render (removes the class; stale-guidance lesson 2026-09-18).

### C6 mockup-asset-and-final (#123, #126, #127, #129, #145, #161, #162, #174.2, lens-client-review route regression)
Forks:
- F6.1 One source of truth for allowed asset extensions: 11 lists today (contracts.md:44, variant-planner.md:207, variant-builder.md:84, lens shared.ts:576, lens README:141, review-variants.mjs:46 blocklist rejects .ttf, static-http.mjs, media-asset-preparation.md:144, verify-variant-parity.ts:41, check-font-delivery.ts:35, Lens repo mockupPath.ts MOCKUP_CONTENT_TYPES = server authority, already serves .mp4/.webm). Option: derive from Lens MOCKUP_CONTENT_TYPES vs one framework constant vs patch each list.
- F6.2 Photo home: mockup `assets/photos/` bundled at finalize (Stopsol bundle-photos.ts) and drop "resolve under media_path" rule; vs serve repo root in review (hides publish omission). Bundle risks: raw replaceAll, %20 names, 10 MB originals vs Lens 10 MiB limit, source of #162 duplicates.
- F6.3 Direct single-mockup build route (#123): declared `variant-build` route vs reuse targeted.
- F6.4 Video: first-class asset end to end (mockup, Lens, media prep skips/routes to public/video, image-slot coverage collects video poster/source).
- Point: #126 parser skip non-JS script types; click-driven driver/terminal recognition is a design question (single-element toggle, parent-state selectors). #145 pairing accepts final.html. Lens-client-review route regression.
Dependency: "only judge chosen variant" gates (#127 check-review-summary 3-count, #145) consume C1's chosen-variant record.

### C7 batch-lane-and-components-split (#135, #158, #156, #138)
- #135 sync binds only column-0 units (batch-lane.ts:497-505). Point fix.
- #158 now in batch-size-fit.ts:92; fork: how a review unit records done (file existence cannot), so retry rounds carry only unfinished reviews without dropping halted ones.
- #156 context_paths in units + reads.create/review/repair. Point fix (Stopsol missed reads.repair).
- #138 adopt prep -> shape-extraction batch -> finalize split for design-components: fork yes/no; depends on #135, #136 (C5), #156-style reads.

### C8 composition-extraction-contract (#139, #140, #141, #151, #153, #154, #155, #157, #163, #165, #171)
Root: required-ness set by role/page_type at a stage that does not own the value; composition (the owner) is never told to produce it; shape detection private to extractor, so mismatches surface as build halts.
Forks (decisions):
- D1 eyebrow: optional / required-when-component-declares / keep required. Prior lock: closed/website-verify-gates/slot-and-hero-fields D3 required it on purpose (A91 bare heroes).
- D2 CTA position: present anywhere (reopens A70, closed/website-build-contracts/compositions-rules D3) / terminal unless page marks primary-purpose CTA / keep.
- D3 background: build re-alternates (matches original D5 intent; Stopsol patch put it under CUSTOM only, template branch missed) + component-owned background value for #171; Check 16 rewrite.
- D4 1:N: merged_sources (hidden second authority) / content_source ordered array / split component.
- D5 props-only sections: infer from props (drops writer copy on CTA/hero) / explicit "no content authority" marker.
- D6 shape strictness: shared exported detector + per-role accepts list, design-time gate in composition validator.
- D7 CTA owner and prop naming (component prop names vs contract names; `tagline` never satisfies `subheadline`).
- D8 image owner: who sets media_path; may variant:image stay empty.
- D9 family key: composition pages[] by slug vs unit_id.
Point fixes: #153 (+ compute-content-batch-assignments.md:86), #165 H2 lost (splitUnits :196-209), #163.1 hero by role, hero H1 drop, Check 16 substring test, bundled targeted route.

### C9 dev-build-phase-owners-and-verifiers (#143, #144, #173, #166, #167, #169, #170, #174.1; close #160, #168)
Point fixes: #144 lanes (incl .candidate), #173 leading slash in normalizeDeclaredOutputPath (subroutine-registry.ts:79-81), #166.1 schema spec reader (fork: fenced json vs tagged machine block; producer template has fragment blocks), #166.2 sitemap index mapping (must read trailingSlash/build.format), #170 both, #174.1 dist_root.
Forks: #169 JSON-LD owner (layouts in page-assembly-prep as single shared-graph writer); #167 archetype pages generated from project layout contract vs kit copy; #143 workspace input vs route split.
Dependency: C2 #172 turning gates on needs #166/#170 fixed first or together.

### C10 analytics-and-csp (#148, #149, #150, #175)
- #148 fork: collect consent/Clarity in info-gathering or a user-actor intake phase (precedent deployment-intake) + Step 0 merges supplied keys over derived goals; vs AskUserQuestion in fork (unverified from fork).
- #149 point: linkClick trigger when selector targets a[...].
- #150 fork: pinned library IDs in docs: entries vs reject mismatched resolution.
- #175: Botpoison/unpkg part already owned by open chart form-uploads fork botpoison-csp (INTAKE F7). New part: staging/review origins (lens.tamdoma.ai, *.pages.dev, *.workers.dev) ship to production; security-audit completeness oracle (security-audit.md:149-161) forces them. Fork: CSP assembled in deploy prep from all sources with review-only hint set. Merge into form-uploads or own chart.

## Dependencies (actual)
- C6 chosen-variant gating <- C1 F1.2/F1.3 record.
- C2 #172 enabling gates <- C9 #166/#170 verifier fixes.
- C7 #138 split <- #135 and C5 template contract.
- C10 #175 <- form-uploads botpoison-csp fork (merge or sequence).
Everything else independent.

## Off route candidates
- #160, #168: delivered upstream; close with commits.
- #162 second-copy half: caused by Stopsol's own bundle, folds into C6 F6.2.
- Stopsol local patch cleanup: operator step in the consumer repo, not a framework leaf.

## Order suggestion
C1 first (largest reshaping fork; C6 depends on it). C3 and C8 next (most blocking, independent). C2, C4, C5, C7, C9 are mostly point fixes with one small fork each. C10 joins form-uploads.
