# Blind Fork Notes: review-binding (Slot C)

## Q1. Home and writer of the per-page copy-review fact

### Pick
**Home:** Per-site `<site>/04-content/copy-review.json` mapping `slug -> { body_sha256, meta_description_sha256, attempt_id, log_path, reviewed_at }`, validated and read/written by **one shared executable module** `.claude/skills/_shared/libraries/satellite-copy-review.ts` (under `_shared/libraries/` so hooks, skills, and workspace scripts import it without depending on `.claude/workspaces/`).
- **One exported reader every side imports (lock 2a):** `staleCopyReviews(networkRoot, siteIds)` (returning one `{ site_id, slug, reason }` entry per keep-set page whose current copy lacks a matching entry in `<site>/04-content/copy-review.json`, with `dueCopyReviewUnits` / `assertCopyReviewsCurrent` as thin wrappers over it).
- **One exported writer:** `recordSatelliteCopyReview(networkRoot, scopePages, reviewMeta)` — validates each scoped page through `checkPageEvidence`, hashes its assembled `body` and `meta_description`, and atomically merges those slugs into `<site>/04-content/copy-review.json` (leaving unscoped slugs on that site untouched).

**Writer & trust boundary:** `.claude/hooks/posttool/skill-completion.ts` (`completeDispatchResult`, right beside `supersedeReviewedPages`) calls `recordSatelliteCopyReview` **only when `verdict.outcome === 'passed'`**, `skillName === 'write-review-copy'`, `<log_path stem>.before.json` has `lane === 'satellite'`, and an in-process `compareLane` check against that before record returns zero findings.
- **Why this answers `rework-route.md` Q3 ("self-written") and lock 2a ("hooks keep hard safety and spend guards only"):**
  - `write-review-copy` never writes `copy-review.json` itself (nor does `assemble-page.ts`, `finalize-network.ts`, or `write-satellite-batch`). Only the framework's post-verdict completion path writes it, *after* `checkContextDelivery`, `readLogFacts` (`DONE` + `coverage: complete`, no `HALT`), `recordEffortEvidence` (pinned `claude-opus-5-5` / `medium` verified), `evaluateSkillCompletion`, and `compareLane` all pass.
  - This directly falsifies `rework-route.md` Q3's *"proves what the binding proves"* under lock 3a: #868 proved `generation.body_sha256` (`body-binding.ts`) is stamped by `assemble-page.ts` during `write-satellite-batch` repairs, so it proves assembly consistency only, never that `write-review-copy` read the text.
  - Lock 2a boundary: `skill-completion.ts` holds zero domain logic — only a single pass-gated call to the shared library (the exact seam `supersedeReviewedPages` already occupies for website), blocking the pass (`SKILL_FAILURE`) if recording fails. Because `content-review` is a non-parallelizable execution phase that advances inside `skill-completion.ts` (`processProgression`), and verification gates run *before* `effortEligible`, `skill-completion.ts` is the only point where effort verification and log completion have already settled.
- **Failed, halted, residue, or effort-mismatched review:** `verdict.outcome` is `'blocked'`, so `recordSatelliteCopyReview` is never called and **nothing** is written to `copy-review.json`.
- **Unedited page in scope:** `check-review-edit.ts record satellite` records every page in the review's scope into `<log_path stem>.before.json`. On passing completion, `recordSatelliteCopyReview` iterates the pages recorded in `before.json`, so **both** edited pages (at their post-review hashes) and unedited pages (at their unchanged hashes) get stamped fresh in `copy-review.json`; pages outside `before.json` are left untouched.
- **Survival across repairs and update cycles:** `assemble-page.ts` and `write-satellite-batch` never touch `copy-review.json`. A repair changes `pages/<slug>.md`, so only the repaired page's hash stops matching `copy-review.json` while untouched pages stay fresh (lock 6a, 7a). A 0.4.0 update cycle shrinks `_content-manifest.yaml`, leaving `<site>/04-content/copy-review.json` intact for every retained page and unaffected site. `build-record.ts` hashes `pages/`, `weave-manifest.json`, `link-plan.json`, `dilutors.json`, `chrome.json`, and `home-display.json` — not `copy-review.json` — so stamping untouched pages never dirties `build-record.json`.
- **Swap-repaired pages (`briefs/repairs/`):** Export one shared `effectiveBriefPath(contentDir, slug)` (preferring `<site>/04-content/briefs/repairs/<slug>.json` when present, else `<site>/04-content/briefs/<slug>.json`), used by both `write-review-copy` (`lanes/satellite.md`) when invoking `assemble-page.ts` and `body-binding.ts` (`pageUpdate`). `prepare-briefs.ts` clears any stale `briefs/repairs/<slug>.json` whenever a non-resume prep writes a fresh `briefs/<slug>.json` for that slug. This lets a post-repair review reassemble swap-repaired bodies (which carry published Markdown with zero `[[BODY_LINK_HOST]]` sentinels) in swap-repair mode without hitting `no_natural_host`, keeps `briefs/<slug>.json` untouched so `unit-outcomes.json` `input_revision` never voids, and fixes `body-binding.ts`'s existing blind spot on repair briefs.

### Cost
- Adds one small per-site JSON artifact (`04-content/copy-review.json`) and one hook-side pass-gated call in `skill-completion.ts` (matching website's `supersedeReviewedPages`).
- Synthetic fixtures that invoke `renderSites` / `assertReviewedBuilds` / `verify-network.ts` must seed `copy-review.json` (just as `session-bodies.ts` `rebuildSessionBodies` seeds `bodies/`).
- Like `site-review.json`, the record proves a verified `write-review-copy` session cleared that scope at its pinned tier, not that the LLM attended to every sentence.

### Rejected Options
- **`evidence/<slug>.json` field (`copy_review`):** `evidence/<slug>.json` is a writer/repair-owned draft rewritten by `write-satellite-batch` and validated under `additionalProperties: false` (`page-evidence.schema.json`) by `assemble-page.ts`, `finalize-network.ts`, `page-evidence.ts`, and `verify-network.ts`. Mixing two separate ownership lifecycles into one file invites repair workers overwriting or preserving stale stamps, and if written in-session before assembly it becomes self-written and survives `EFFORT_MISMATCH`/`HALT`.
- **`unit-outcomes.json`:** Request-scoped to `_content-manifest.yaml`; on 0.4.0 update cycles `prepare-briefs.ts` shrinks `_content-manifest.yaml` to open-cycle ideas, `liveRequestIds` marks prior requests non-live, and unaffected sites are absent altogether. Cannot answer build/approve-time freshness for retained pages.
- **Network-level `00-network/copy-review.json`:** Couples independent sites into one file, misaligned with per-site `04-content/weave-manifest.json`, `08-review/site-review.json`, `body-binding.ts` per-site iteration, and `pruneSiteContent`.
- **Worker-invoked CLI / `check-review-edit.ts check` / verification gate as writer:** `check-review-edit.ts check` is read-only (`writer-outcomes.md`), and both in-session scripts and `verification-gates.json` execute *before* `skill-completion.ts` checks `effortEligible` (`EFFORT_MISMATCH`) and terminal log failures (`LOG_RESIDUE`/`HALT`), allowing failed or effort-mismatched runs to stamp pages.

### Evidence
- **better-than-training · `.claude/hooks/posttool/skill-completion.ts` (`completeDispatchResult`, `supersedeReviewedPages`) · 2026-11-24:** Verification gates run before `effortEligible`; `supersedeReviewedPages` runs only after `verdict.outcome === 'passed'` and blocks the pass on error.
- **better-than-training · `.claude/skills/_shared/libraries/build-record.ts` (`currentBuildInputHashes`, `currentBuildInputHashesSync`) · 2026-11-24:** Build inputs hash `04-content/pages`, `weave-manifest.json`, `link-plan.json`, `dilutors.json`, `chrome.json`, and `home-display.json` — not `04-content/copy-review.json`.
- **better-than-training · `.claude/workspaces/seo/satellite-network/lib/body-binding.ts` (`pageUpdate`, `checkPage`, `staleBodyBindings`) and `.claude/skills/write-satellite-content/scripts/verify-network.ts` (`repairBrief`, `specRel`) · 2026-11-24:** `verify-network.ts` writes swap-projected `update.ideas` to `briefs/repairs/<slug>.json`, while `body-binding.ts` (`pageUpdate`) reads only `briefs/<slug>.json` and `lanes/satellite.md` reassembles against the prep brief.
- **better-than-training · `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (`planRun`, `resolveSiteIdeas`, `pruneTargets`) and `.claude/skills/_shared/scripts/unit-outcomes.ts` (`liveRequestIds`) · 2026-11-24:** Update cycles replace `_content-manifest.yaml` with open-cycle units only and `liveRequestIds` voids prior requests; `pruneTargets` already prunes `briefs/repairs/` per slug.
- **better-than-training · `.claude/skills/_shared/scripts/gate-repairs.ts` (`gateReceiptDirs` comment) · 2026-11-24:** Documents that `.claude/skills` + `.claude/hooks` can run in copies without `.claude/workspaces/`, favoring `_shared/libraries/` for shared hook+skill modules.
- **better-than-training · `issues/chart/satellite-gate-rework/forks/rework-route.md` (Q3) and `INTAKE.md` (#868) · 2026-11-24:** #868 falsifies Q3's *"proves what the binding proves"* because `content-verify` repairs call `assemble-page.ts`, leaving `generation.body_sha256` valid on 118 unreviewed bodies.

### Pitfalls and Removals
1. **Worker skips `check-review-edit.ts check` or edits a page after `check`:** *Removal:* `skill-completion.ts` re-runs `compareLane` (imported from `check-review-edit.ts`) and `checkPageEvidence` on the scoped pages inside `recordSatelliteCopyReview` before stamping, blocking the pass on any finding.
2. **Stale `briefs/repairs/<slug>.json` surviving into a later update cycle:** *Removal:* `prepare-briefs.ts` deletes `briefs/repairs/<slug>.json` for any slug whose `briefs/<slug>.json` is rewritten on a non-resume prep (and `pruneSiteContent` already removes dropped slugs).
3. **Partial writes corrupting `copy-review.json`:** *Removal:* Write per-site `<site>/04-content/copy-review.json` via temp file + atomic `renameSync` (same pattern as `assemble-page.ts` / `finalize-network.ts`), merging only the slugs present in `before.json`.
4. **Dangling slugs left in `copy-review.json` after a replan drops a page:** *Removal:* `staleCopyReviews` iterates only the site's current `weave-manifest.json` pages (ignoring extra keys in `copy-review.json`), and `recordSatelliteCopyReview` may prune slugs absent from `weave-manifest.json`.

### Questions Not Asked
- Should `write-satellite-content` `finalize-network.ts` stay untouched (never touching `copy-review.json`) so `copy-review.json` has strictly one writer (`recordSatelliteCopyReview`)? (Assumed yes.)

---

## Q2. What text the copy-review fact covers

### Pick
**Assembled page `body_sha256` AND `meta_description_sha256`** — both extracted from `<site>/04-content/pages/<slug>.md` via `parseMarkdownDocument` (already read in one call). Exclude frontmatter `title` (immutable; enforced by `check-review-edit.ts` `title_changed`), exclude frontmatter provenance keys (`_weave_run_id`, `_weaver_seed`), and exclude site-level non-page copy (`chrome.json`, `home-display.json`). Add one explicit line in `lanes/satellite.md` confirming the reviewer checks each page's `meta_description` in `evidence/<slug>.json` alongside its body.

### Reason
- In `.claude/skills/dev-render-satellite/scripts/site-dist.ts`, the only reviewer-editable per-page copy that reaches rendered HTML is `page.body` and `page.fm.meta_description` (rendered into `<meta name="description">`).
- `verify-network.ts` emits `meta_description_repeat` and `meta_description_missing_or_invalid` repairs (`repair-review.md`) that rewrite `meta_description` in `evidence/<slug>.json` and reassemble `pages/<slug>.md` *without* changing `body_sha256`. Covering both `body_sha256` and `meta_description_sha256` closes that loophole at essentially zero cost (zero extra file reads; `parseMarkdownDocument` already returns both `frontmatter.meta_description` and `body`) while keeping `body_sha256` directly comparable to `generation.body_sha256`.
- `chrome.json` and `home-display.json` are site-level artifacts governed by `chrome-copy-instruction.md` / `display-copy-rule.md` and their own blocking gates (`chrome-copy-complete`, `home-display-complete`), never reviewed by `write-review-copy` route `satellite`, and outside lock 7a's page unit.

### Cost
- `lanes/satellite.md` adds `meta_description` to the reviewer's per-page check; a `meta_description`-only verify repair now makes that single page due for scoped copy review.

### Rejected Options
- **`body_sha256` only:** Leaves `meta_description` rewrites from `content-verify` (`meta_description_repeat`, `meta_description_missing_or_invalid`) shipping to rendered HTML unreviewed despite costing nothing extra to hash alongside `body`.
- **Whole `pages/<slug>.md` file hash:** Couples review freshness to non-copy frontmatter provenance (`_weave_run_id`, YAML formatting), causing false staleness when nothing the reader sees changed.
- **Including `chrome.json` and `home-display.json`:** `write-review-copy` route `satellite` has no brief, rules, or edits for `chrome.json` or `home-display.json`, and mixing site-level files into the per-page content unit breaks lock 7a.

### Evidence
- **better-than-training · `.claude/skills/dev-render-satellite/scripts/site-dist.ts` (`loadSiteInputs`, page render call) · 2026-11-24:** Confirms each page renders `page.body`, `page.fm.title`, and `page.fm.meta_description`; `chrome.json` and `home-display.json` are separate site-level sidecars with their own parsers (`parseChromeJson`, `parseHomeDisplay`).
- **better-than-training · `.claude/skills/write-satellite-content/subroutines/targeted/repair-review.md` and `.claude/skills/write-satellite-content/subroutines/phases/verify.md` (`### 2. Judge`) · 2026-11-24:** Confirms `content-verify` emits `meta_description_repeat` and `meta_description_missing_or_invalid` repairs that rewrite `meta_description`.
- **better-than-training · `.claude/skills/write-review-copy/scripts/check-review-edit.ts` (`satellitePage`, `comparePage`) · 2026-11-24:** Already locks `frontmatter.title` immutable via `title_changed`.
- **better-than-training · `.claude/skills/write-satellite-content/verification-gates.json` · 2026-11-24:** `chrome-copy-complete` and `home-display-complete` own site-level chrome and display copy separately.

### Pitfalls and Removals
1. **`meta_description` omitted or non-string in malformed frontmatter:** *Removal:* `staleCopyReviews` checks `typeof doc.frontmatter.meta_description === 'string' && doc.frontmatter.meta_description.length > 0` and reports the page stale/unverifiable rather than hashing `''`.
2. **Reviewer edits `meta_description` in `evidence/<slug>.json` and forgets to re-run `assemble-page.ts`:** *Removal:* `checkPageEvidence` / `assemble-page.ts` keeps `pages/<slug>.md` frontmatter synchronized, and `lanes/satellite.md` already instructs assembling after every evidence edit; `recordSatelliteCopyReview` hashes from assembled `pages/<slug>.md`, so an un-assembled `evidence/` edit is not stamped.

### Questions Not Asked
- Should `check-review-edit.ts check satellite` verify that `evidence/<slug>.json`'s `meta_description` equals `pages/<slug>.md` frontmatter `meta_description` so a forgotten reassembly after a `meta_description`-only edit is caught immediately inside Step 6? (Low cost, high safety.)

---

## Q3. How a scoped satellite review picks its pages

### Pick
**Computed due set by default (when `inputs.unit_ids` is omitted), with optional explicit `inputs.unit_ids` / `check-review-edit.ts --units` as an override.**
- When `inputs.unit_ids` is omitted: `check-review-edit.ts record satellite <network_root> <before.json>` computes the due set via the shared `staleCopyReviews` function over affected sites, records only those due `site/slug` pages into `before.json`, and prints/lists them for Step 4.
  - Initial pass (no `copy-review.json`): due set is all 249 pages.
  - Post-verify repair pass (#868): due set is automatically only the 118 repaired pages (then 3 on the next pass).
  - Post-targeted-rewrite pass (#872): due set is automatically only the 4 rewritten pages.
- When `inputs.unit_ids` is supplied (and `--units <site/slug>,...` passed to `check-review-edit.ts`): resolves those exact `site/slug` ids against `<network_root>/<site>/04-content/pages/<slug>.md` and `bodies/<slug>.body.md` (failing closed if any file is absent — **not** requiring `_content-manifest.yaml` membership, so rework re-entry on retained sites works!). This supports operator-forced re-review of already-fresh pages (e.g., `--at content-review` from `network-human-gate` to fix a spotted defect before any edit has been made).
- Whatever scope was selected is frozen into `<log_path stem>.before.json`; Step 6 (`check-review-edit.ts check`) and `skill-completion.ts` (`recordSatelliteCopyReview`) both read their scope strictly from `before.json`.

### Reason
- Pure auto-due breaks operator rework from `network-human-gate` (`runbook.md` `## Rework`: enter at `--at content-review` to fix a defect on an already-reviewed page whose hash is still fresh -> due set would be empty!).
- Pure explicit `unit_ids` forces every caller (`verify-network.ts`, orchestrator, targeted rewrite runbook) to construct and pass large `unit_ids` arrays (118 ids in #868) with risk of drift or omission, when `staleCopyReviews` already knows the exact due set.
- Combining due-by-default with optional explicit `unit_ids` makes normal walks, repair loops, and targeted rewrites zero-plumbing (lock 6a + 7a by construction) while keeping operator-driven rework and `lanes/website.md` parity intact.

### Cost
- `write-review-copy/SKILL.md` (`unit_ids` description), `lanes/satellite.md`, and `check-review-edit.ts` (`--units` guard + satellite selection) all update to support satellite scoping and empty due sets.

### Rejected Options
- **Explicit `unit_ids` only:** Error-prone manual list construction for 118-page repair waves; omitting `unit_ids` on a re-review would re-review all 249 pages instead of only the rewritten ones, violating lock 6a's intent.
- **Computed due set only (no `unit_ids` override):** Cannot re-review an already-fresh page during `--at content-review` rework from `network-human-gate`.

### Evidence
- **better-than-training · `.claude/skills/write-review-copy/scripts/check-review-edit.ts` (`resolveSelection`, CLI `--units` guard, `scan`) · 2026-11-24:** Currently throws `--units is only defined for the website lane`, resolves `--units` only through `manifest.yaml`, and `scan` throws `no files match` on an empty list.
- **better-than-training · `.claude/skills/write-review-copy/SKILL.md` (frontmatter `inputs.unit_ids`) and `.claude/skills/write-review-copy/subroutines/lanes/website.md` (`## Process` step 1) · 2026-11-24:** `inputs.unit_ids` already exists on `write-review-copy` for `website`, and `check-review-edit.ts` already supports `--units` there.
- **better-than-training · `.claude/workspaces/seo/satellite-network/runbook.md` (`## Rework`) · 2026-11-24:** Documents `--at content-review` as the rework entry for copy/body/claim defects found at `network-human-gate` (where pages already have fresh review bindings).

### Pitfalls and Removals
1. **Empty due set crashing `check-review-edit.ts` `scan()` (`no files match`):** *Removal:* When auto-due resolves to 0 pages, `check-review-edit.ts record satellite` writes `{ lane: 'satellite', pages: {} }` and exits 0 (printing `NO_PAGES_DUE`); `check` exits 0 on empty `pages`; `recordSatelliteCopyReview` is a clean no-op.
2. **Satellite `--units` failing on retained/rework pages absent from `_content-manifest.yaml`:** *Removal:* Resolve satellite `--units <site/slug>` directly to `<network_root>/<site>/04-content/{bodies,pages,evidence}/<slug>` (verifying presence in `<site>/04-content/weave-manifest.json` and on disk), never requiring `_content-manifest.yaml` membership.
3. **Worker edits an unscoped page anyway during a scoped review:** *Removal:* `recordSatelliteCopyReview` stamps ONLY the pages listed in `before.json`; any accidental edit to an unscoped page changes its disk hash without updating `copy-review.json`, so `staleCopyReviews` immediately catches it as due!
4. **Handoff/before mismatch when `unit_ids` is set on the handoff but omitted on the CLI:** *Removal:* In `skill-completion.ts`, if `handoff.inputs.unit_ids` is non-empty, verify every declared `unit_id` is present in `before.json` (blocking the pass if the worker recorded a narrower set than the handoff requested).

### Questions Not Asked
- Should `write-review-copy` route `satellite` on an auto-due run read `affectedSites(ledger, config)` (same site set as `finalize-network.ts` and `verify-network.ts`) rather than scanning every `*/04-content` directory under `network_root`, so read-only peers in a 0.4.0 update cycle are never pulled into the review? (Yes — `check-review-edit.ts` should accept affected sites or derive them via `network-paths` / `affectedSites` when `ledger.json` exists, falling back to `*/04-content` in unit fixtures without a ledger.)

---

## Q4. Which walks the rule applies to under lock 8a (new walks only, no migration code)

### Pick
**Unconditional enforcement with zero migration code and zero legacy bypass — applied to the exact `siteIds` scope each caller already checks** (`affectedSites(ledger, config)` in `content-verify` and `renderSites`, and `checkedSites` in `assertReviewedBuilds` / `admin-satellite-reject`), identical to how `body-binding.ts` (`assertBodyBindings`) already operates. Missing `copy-review.json` fails closed (every page in `weave-manifest.json` reads due/unreviewed, naming `content-review`).

### Reason
- Lock 8a (*"new walks only, no migration code"*) means **no** backfill scripts, **no** ledger-version or timestamp cutoffs, and **no** fail-open "skip when `copy-review.json` is absent" shim.
- Any walk that skips when `copy-review.json` is absent becomes **fail-open** on fresh walks too (a skipped `content-review` or direct `--at network-build` entry would silently pass!).
- Matching `body-binding.ts` (`assertBodyBindings`) gives one uniform rule: every new walk passes `content-review`, populates `copy-review.json` for every affected site, and sails through `content-verify`, `network-build`, and `admin-satellite-approve`; `0.3.0` ledgers are already refused by `approveSatelliteGate`; and a pre-change network that ever re-enters before build gets a clear fail-closed message naming `content-review` rather than silent bypass.
- Repo synthetic fixtures (`run-fixture-network.ts`, `homepage-chain`, `body-binding.test.ts`, `satellite-review-spine.test.ts`) are test fixtures, not migration code, and seed `copy-review.json` in their fixture/setup helpers (parallel to `session-bodies.ts` `rebuildSessionBodies`).

### Cost
- Existing synthetic test fixtures that call `renderSites`, `assertReviewedBuilds`, or `verify-network.ts` without running `write-review-copy` must be updated to seed valid `copy-review.json` records.
- If a pre-change deployed 0.4.0 network later opens a 1-site update cycle, `assertReviewedBuilds` (which checks all `config.sites`) will flag unaffected pre-change sites lacking `copy-review.json` until they pass one `content-review` — accepted as the honest cost of lock 8a (no migration code, no fail-open bypass).

### Rejected Options
- **Enforce only when `copy-review.json` already exists:** Fail-open! Any fresh walk that skips `content-review` or fails before creating `copy-review.json` silently bypasses the gate.
- **Gate on a new ledger schema version (`0.5.0`) or cutoff timestamp / renderer floor:** Dual-mode compatibility / migration machinery forbidden by lock 8a, adding permanent branching for legacy walks.

### Evidence
- **better-than-training · `.claude/workspaces/seo/satellite-network/lib/body-binding.ts` (`staleBodyBindings`, `assertBodyBindings`) and `.claude/workspaces/seo/satellite-network/lib/session-bodies.ts` (`rebuildSessionBodies`) · 2026-11-24:** Precedent from `satellite-gate-rework`: `assertBodyBindings` enforces unconditionally with zero migration code and fails closed on missing files, while synthetic fixtures seed staging via `rebuildSessionBodies`.
- **better-than-training · `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (`renderSites`) and `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` (`assertReviewedBuilds`, `approveSatelliteGate`) · 2026-11-24:** `renderSites` checks `targets` (`siteIds ?? affectedSites`), `assertReviewedBuilds` checks `checkedSites` (`config.sites` or `onlySiteIds`), and `approveSatelliteGate` already refuses `0.3.0` ledgers.
- **better-than-training · `issues/chart/satellite-batch-state/forks/signposts.md` (`## Taken`, lock 2a carrying 8a) · 2026-11-24:** Locks *"new walks only, no migration code"*.

### Pitfalls and Removals
1. **Committed fixture tests failing once `copy-review.json` is enforced unconditionally:** *Removal:* Add one test/fixture seeding helper in `satellite-copy-review.ts` (or beside `session-bodies.ts`) used only by synthetic fixture runners, never by production code paths.
2. **Unaffected pre-change sites on a 0.4.0 update cycle surprising an operator:** *Removal:* Have `staleCopyReviews` emit an actionable error listing exact `site/slug` pairs and reason (`review_record_missing` vs `body_changed` vs `meta_description_changed`) with `rebind=content-review`.

### Questions Not Asked
- Should `assertReviewedBuilds` on a 0.4.0 update cycle check `copy-review.json` on all `checkedSites` (matching `assertBodyBindings`) even if unaffected sites predate this change, or is that explicitly accepted under lock 8a? (Picked matching `assertBodyBindings` for one uniform contract.)

---

## Cheapest Proofs of Each Done-Criterion

All proofs are deterministic `bun test` suites in temp project roots (zero model calls, zero browser/network, zero `akrogon run-check`, sub-second):

1. **Passing vs non-passing review recording (Q1 + Q2):** Seed a synthetic 2-site network (4 assembled pages: `edited`, `unedited`, `repaired`, `unscoped`), run real `check-review-edit.ts record satellite` over `{edited, unedited, repaired}`, edit `edited` and reassemble with real `assemble-page.ts`, then drive real `completeDispatchResult`:
   - `FAILED`, `LOG_RESIDUE`, `HALT`, `EFFORT_MISMATCH`, and a structural break (`link_targets_changed`) each block and write **nothing** to `copy-review.json` (`staleCopyReviews` still reports all pages due).
   - A passing completion writes `<site>/04-content/copy-review.json` for `edited` (post-review hashes) and `unedited` (unchanged hashes) so `staleCopyReviews` returns `[]` for them, while leaving `unscoped` untouched.
2. **Post-review staleness and update-cycle survival (Q1 + Q2):**
   - Rewrite `repaired`'s body through real `assemble-page.ts` -> `staleCopyReviews` reports ONLY `repaired` (`body_changed`); `edited` and `unedited` remain fresh even after replacing `_content-manifest.yaml` with a 1-unit update-cycle manifest.
   - Change `unedited`'s `meta_description` in `evidence/` and reassemble with identical body -> `staleCopyReviews` reports `unedited` (`meta_description_changed`).
3. **Scoped satellite selection: auto-due, explicit `--units`, and empty due set (Q3):**
   - With 2 of 4 pages due, real `check-review-edit.ts record satellite` records only those 2 pages; with `--units site-1/unedited` (already fresh, and absent from `_content-manifest.yaml`), it records `site-1/unedited`; with 0 pages due, it exits 0 with `pages: {}` without throwing.
   - Passing a handoff whose `inputs.unit_ids` names a unit missing from `before.json` blocks completion and writes nothing.
4. **Swap-repaired page reassembly (Q1):**
   - Seed a page with an applied `dilutor_refresh` in `briefs/repairs/<slug>.json` (absent from `briefs/<slug>.json`) and a published body with 0 `[[BODY_LINK_HOST]]` sentinels: verify `effectiveBriefPath` selects `briefs/repairs/<slug>.json`, real `assemble-page.ts` exits 0 (`ASSEMBLY_OK`), `check-review-edit.ts check satellite` exits 0, and `body-binding.ts` `assertBodyBindings` passes.
5. **Fail-closed on missing record (Q4):**
   - Seed a fresh assembled network with no `copy-review.json`: `staleCopyReviews` reports every page `review_record_missing` (never fail-open).
