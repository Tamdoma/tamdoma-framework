# Review A — package-era-gates (check.review)

Base: `bacdbf1eb5` (origin/main). Reviewed head: `e84d4f3c7b`.
Verdict: **fix**.

## Verification evidence

- `akrogon run-check --name photo-gate-full2 -- bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts` → `check photo-gate-full2: 0 …/implementation/check-photo-gate-full2-1793271553447-2370148.log` — 27 pass / 0 fail, all four PEG criteria green (run by A at implement, cited from `implementation/report.md`; no rerun needed, diff unchanged since).
- `akrogon run-check --name cheap -- bun run framework:verify:cheap` → `check cheap: 0 …/implementation/check-cheap-1793271577380-2381535.log`.
- `akrogon verify` → `verify leaf e84d4f3c7b817383bd27bd8f9f41be0ac31e12aa: green`.
- `Test-Change:` trailers present on all three test-touching commits (`4801b1faa8`, `bc3d947983`, `e84d4f3c7b`); each matches its change.
- Implementation review of `photo-gate.ts`, `favicon-assign.ts`, `render-sites.ts` diffs: ordering preserved (`hasSitePackage` first, `SITE_PACKAGE_VERSION_UNSUPPORTED` still reachable for sub-floor packaged sites), `PACKAGE_MIN_RENDERER` imported not twinned, `planFavicons` exclusion covers both `faviconTargets` and the live-held scan with the same resolved-version contract (targets map → recorded `renderer_version` → `RENDERER_VERSION`), and the `render-sites` gate is at the loop top before `hasHomepageDesign`. Matches design Q3/3a and both Correction lines.
- Doc claim check (live surface): `SKILL.md` L141 (SITE_PACKAGE_MISSING scoped to network-build — true), `phases/photo-gate.md` lane rewrite (accurate), `kit/quickref.md` (accurate), `.claude/skills/AREA.md` pointer — all named paths exist (`site-design.ts`, `check-site-design.ts`, `site-package-render.ts`), and its SITE_PACKAGE_MISSING claim names the `render-sites.ts` gate, which still halts in `network-build` — true. `design-satellite-homepage/SKILL.md` and `rendered-review-verify.md` need no change (unaffected surfaces). No AREA.md files in the diff.

## Fix

**F1 — `subroutines/phases/run.md` retains two stale lane claims the diff makes false.**
- Source: the blueprint's real `network-build` route (`run-sites.ts`) over a package-era site — the exact scenario criterion 4's test exercises (package site carrying a legacy `homepage-design/` builds past it).
- Claims:
  - L33: "A site carrying `05-design-system/homepage-design/` renders its homepage from the saved design." False for a site whose resolved renderer is at/above `PACKAGE_MIN_RENDERER`: the diff skips the design pre-pass and the folder outright, so such a site renders from its package, not the design. On base the folder was validated for every carrier; the sentence was true then and is stale now.
  - L34: "`07-build/variant-assignment.json` exists for every affected site… regenerating byte-identical `05-design-system/tokens.yaml`." False for package-era sites without a package: the photo-gate lane skips the variant-assignment pre-pass and the prepare that writes tokens (proven by criterion-2's `expect(variantAssignmentPath).toBe(false)`), and `run-sites`'s own pre-pass skips ≥1.12 targets. (The claim was already false for package sites on base; this fix should scope it to pooled sites generally, covering both.)
- Consequence today: `run.md` is the phase doc the build-route agent reads; it states artifact guarantees (`variant-assignment.json`, `tokens.yaml` per site, homepage rendered from the legacy design) that no longer hold for the lane this leaf enables. An agent validating build inputs against the doc reports a false defect or writes a wrong repair.
- Criterion/gap: the leaf's own doc obligation (plan D4) covered `photo-gate.md`, `SKILL.md`, `quickref.md` but missed this page, which is the doc that describes the changed behavior for `run-sites`/`network-build`.

## Nits

**N1 — `restoreLivePeers` (test helper) deletes `current_state` instead of restoring the prior state.**
- Reproduction/concern: rows it writes are schema-invalid (`current_state` is a required site_ledger field); a later `updateNetworkLedger` after the restore would halt `LEDGER_SCHEMA_INVALID`. Today it runs once, in PEG-4's `finally`, as the file's last test, and the only schema-validating ledger writer in the file (`renderSites`/`appendPhaseLog`) runs before it — no consequence today.
- Deferred because: no live caller breaks on it now; promoting it needs a future test added after PEG-4 that writes the ledger, or an A-side fix that stores and restores the pre-archive states instead of deleting them.

**N2 — `readRecordedRendererVersion` in `favicon-assign.ts` swallows a malformed build record.**
- Concern: a corrupt `07-build/build-record.json` resolves to `RENDERER_VERSION` (package-era) rather than flagging; `readRecordedMark` beside it distinguishes `"corrupt"`. A malformed record on a pooled held site would silently release its held mark to reuse rather than surfacing.
- Deferred because: no realistic source for a corrupt record today (the file is written by the build, never hand-edited in any documented flow); the consequence (mark reuse) self-surfaced via `FAVICON_MARK_SHARED` audits if a duplicate ever materializes. A flag would be a one-line log/counter if it ever matters.

**N3 — `predictedSampleFiles` dead condition `entry.route === "/"`.**
- Concern: `route` is not a field of the mapped entries (they carry `slug`, `page_kind`, `file_path`); the check is dead code, `home` resolves via `slug === "index"`/`page_kind === "home"`. Harmless; a `undefined === "/"` always fails through.

**N4 — `SKILL.md` L79 table summary "prepare previews" no longer names the lane split.**
- Deferred because: it's a one-line index summary whose fuller text at L141 is correct; no false artifact claim.

## Operator actions

None.
