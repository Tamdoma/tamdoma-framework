# Signposts notes — slot C

## 1. Grouping

- **Move #652 (`technical-seo-lane` -> `orchestrator-recovery`)**: `.claude/hooks/posttool/skill-completion.ts` (`evaluateAttempt`) and `.claude/hooks/infrastructure/verification-gates.ts` treat any string `inputs.manifest_path` as a batch unit manifest, so `.claude/skills/_shared/scripts/unit-outcomes.ts` (`withOutcomeLock`) writes `unit-outcomes.json*` into crawl folders (same class as #230). Keep hook/outcome bookkeeping with #680 and #684.
- **Move #673 (`test-hygiene` -> `orchestrator-recovery`)**: `.claude/hooks/infrastructure/handoff.ts` (`resolveRepoPath`, `parseHandoffFile`) dropping `/`-prefixed `handoff_path` records from attribution scans is production hook infrastructure, grouped into `test-hygiene` only because `/learn-issues` surfaced it beside #665–#672.
- **Move #676 (`technical-seo-lane` -> `astro-build-gates`, paired with #677)**: Both fail `website/technical-seo-fix` at `redirect-rebuild` (`dev-build-astro` scope `build-verify`). A hand-built Astro site (#676) lacks both the four required deliverables in `subroutines/phases/build-verify.md` and `build-origin.cjs`/`.page-map.json` (#677, `GATE_DIST_ROOT_FOREIGN_BUILD`). Fixing #676 alone leaves the site blocked on #677.
- **Move #654 (`astro-build-gates` -> `nav-schema-verifiers`)**: `.claude/skills/dev-build-astro/scripts/verify-href-gate.js` already walks `dist` HTML `<a href>` links under `fileUrl`/`readUrlPolicy` (`_shared/libraries/file-route`), which `verify-nav-closure.js` (#646/#662) and `verify-schema-conformance.js` (#655) need to share.
- **Move #681 (`technical-seo-lane` -> `astro-build-gates` or merge with `analytics-ad-consent`)**: Its entire code surface is `_shared/libraries/csp/scripts/write-policy.ts` (`renderHeaders`), `dev-build-astro/subroutines/phases/setup.md` (section `Pre-build CSP policy`), and `verify-csp-freshness.ts`.

## 2. Draft signposts questions

1. **Chart order — Re-order: (1) `test-hygiene` + `orchestrator-recovery`, (2) `satellite-run-defects` + `astro-build-gates` + `nav-schema-verifiers` + `technical-seo-lane`, (3) `skill-catalog-drift` + `emdash-env-docs` + `analytics-ad-consent`.**
   `satellite-run-defects` is an active client blocker: #631 (`network-plan.ts` `assignSiteAnchors`) parks a live 15-site network mid-cycle with no workaround. Landing `test-hygiene` (#633 `framework:verify:core` OOM flakes, #669 `./.claude/...` test-filter trap) first stabilizes the merge gate every chart runs through; `orchestrator-recovery` (#661, #678, #680, #684) unblocks `technical-seo-lane` walks.
2. **Fix depth — Fix the producing rule/contract so the whole class goes, bounded to deterministic contracts.**
   Case patches caused repeats here: #651 recurred because #458 matched `'src/data/analytics.public.json'` instead of excluding non-page paths under `_approved/`; #642 drifted because `verify-mockup-fidelity.js` copied 12 roles instead of importing `section-shape-contract.ts`; #657 (`pageshow` on `document`) also lives in `typed-header-template.astro` and `pattern-emdash-layout.astro`.
3. **Unprovable gates — Repair deterministic artifact/contract checks; remove source-regex intent guesses and brownfield mismatches.**
   Following `architecture-source-checks` (`aef9445676`), repair `verify-href-gate.js` (#654), `verify-schema-conformance.js` (#655/#660), `verify-nav-closure.js` (#646/#662), Check 23 + kit layouts (#657), `verify-mockup-fidelity.js` (#642), and Check 19 `@import ... layer()` (#647). Skip page-file Checks 16/18 in `pre-page-gate` (#647) and drop greenfield design-chain gates on brownfield rebuilds (#676/#677).
4. **Doc drift — Check in `framework:verify:cheap` (`contracts:verify` / `validators:verify-secret-env-index`) where a machine contract exists; text-only for prose.**
   Add checks for #663 (`decideSpecPath` on template patterns), #664 (filesystem satellite skill list), #666 (`variants[].when` vs declared inputs in `validate-handoff-schema.ts`), #667 (`SKILL.md` catalog key-inputs vs subroutine manifests), #636 (template placeholder rule), and #637 (`EMDASH_ADMIN_PASSKEY` in `secret-env`). Fix prose only for #638, #639, and #653.
5. **Leaf size — One leaf per shared mechanism with independently checkable outcomes.**
   43 leaves multiply 20-minute `framework:verify` runs and collide in `verify-nav-closure.js` (#646+#662), `verify-schema-conformance.js` (#655+#660), `emdash-env.template` (#636+#639), and `build-verify` (#676+#677). Keep unrelated mechanisms separate (#631 vs #632 vs #634).
6. **Client data — Not a signposts fork (hard safety invariant: read-only on client repos, zero live writes/deploys).**
   Also require scrubbed synthetic domains in committed `framework` fixtures.

## 3. Missed signposts questions

1. **Brownfield and non-blueprint site policy** (`astro-build-gates` #677, `technical-seo-lane` #675/#676, `nav-schema-verifiers` #646, `orchestrator-recovery` #684):
   - *Options*: (a) Require full greenfield deliverables/retrofits; (b) Capability-scoped brownfield gates plus non-destructive merge/archival of existing state; (c) Mutate consumer project files in `framework:update`.
   - *Pick*: **(b)**. Check `dist` HTML link closure without `_navigation-spec.json` (#646); verify brownfield rebuilds without design-chain inputs or pre-existing `build-origin.cjs` (#676/#677); preserve existing `public/_redirects` rules in `emit-map.ts` (#675); archive legacy unrecorded `.spec/shared/` packs to a dated sibling on promotion (#684).
2. **Consumer skill verification vs. framework self-tests** (`test-hygiene` #633/#670, `satellite-run-defects` #634, `astro-build-gates`, `technical-seo-lane`, `skill-catalog-drift`):
   - *Options*: (a) Keep `bun run framework:verify` inside consumer skill `Verification` sections and only cap parallelism; (b) Restrict consumer runs to `run-verification-gates.ts`, strip replay tests in `createReplayConsumer`, and bound `framework:verify:core` concurrency for framework merges.
   - *Pick*: **(b)**. Remove framework self-test commands from `write-satellite-content/SKILL.md` (section `Verification`) and the five migration notes (`dev-build-astro`, `design-create-components`, `design-create-mockup`, `test-audit-technical-seo`, `meta-create-skill`).
3. **Main-session write and walk-recovery authority** (`orchestrator-recovery` #661/#678/#680/#684, `technical-seo-lane` #661, `emdash-env-docs` `dev-build-emdash`, `satellite-run-defects` #634):
   - *Options*: (a) Force `context: fork` on every writer and manual operator recovery; (b) Honor open output windows and `skill: manual` deliverables for `caller=main` in `validate-orchestrator-work.ts`, advance non-parallel phases in `record-residue-acceptance.ts`, and add a checked `rewind-phase` CLI preserving `selected_extension_ids`.
   - *Pick*: **(b)**.

## 4. Cross-chart pitfalls

- **#647 partial landing at `HEAD`**: `aef9445676` already deleted Checks 10, 12, and 13 from `verify-astro-architecture.js`, and Check 8 (`checkNestedParagraphSetHtml` in `rendering-checks.js`) already allows `mdInline`. Scope #647 to Checks 16, 18, 19 and pre-page `.page-bindings.json`.
- **Live `akrogon` overlap**: `satellite-proxies` (`satellite-research-counts` in `merge`, `satellite-spread-copy` in `plan.synthesis`) is running; order `satellite-run-defects` (#632 must mint renderer `1.17.4` since `1.17.3` is frozen) and `skill-catalog-drift` (#664 `test-satellite-network-blueprint.ts`) after it lands.
- **Shared files**: `batch-lane.ts` / `unit-outcomes.ts` / `skill-completion.ts` (#634, #649, #652, #680); `dev-build-astro/SKILL.md` and `verification-gates.json` (#646, #647, #654, #655, #662, #666, #676, #677); `pageshow` across Astro and EmDash kits/fixtures (#657); `arch-create-analytics-config` and `write-policy.ts` (#648, #667, #681).

## 5. Needs

- **Initial paid-recording bounds**: Leaves refreshing `recording-replay` captures need a non-zero initial bound at handoff so the standing doubling grant applies; script/fixture leaves need none.
- **Conditional keys/spend**: None if #679 uses scrubbed PSI v5 JSON fixtures and #632 bounds hero slot width + `sizes` in renderer `1.17.4` (`photo-generate.ts` uses `gpt-image-2.5-flare-2026-09-08`, max `1536x1024`). Live PSI capture needs `PAGESPEED_API_KEY`; wider photo generation/upscaling needs `OPENAI_API_KEY`/upscaler credentials and spend approval.
- **Operator `/learn-issues` & dirty tree**: Retiring `learnings/LESSONS.md` rows for #663–#673 post-merge is operator-owned; `learnings/history/2026-10-08-gate-activation-packaging-checklist-drift.md` is currently modified in the working tree.
