# Leaf draft review: slot B

Disagreements only. Reviewed 2026-10-23 against current `main`. Draft paths below are relative to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/6d3b0426-e564-460f-8c74-f1596179a183/scratchpad/leaves/`. Source paths are repository-relative.

## satellite-review-pinned-modules

**F1 — Resume behavior needs an observable criterion.** The design leaves the module-list carrier open and says the fingerprint must stay valid, but does not require invalidating completed reviews made under the old instruction contract. Updating the objective alone can leave every unit considered finished, preventing the corrected reviewer from running.

Evidence: `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts::requirementsFingerprint` hashes build records, dist, sitemap and the capture contract, not the reviewer objective or handed module tables. `prepareRenderedReview` resumes a matching stored request and filters dispatch through `unfinishedUnits`, omitting completed units. Inspected 2026-10-23.

Exact change: add a done-criterion: “A request completed before the pinned-module handoff contract is introduced does not reuse its completed outcomes under the new contract; unchanged requests created under the new contract still resume without redispatching completed units.” In the design, require the handed pinned-version/table contract to participate in existing request identity, leaving the carrier and smallest implementation to planning. This belongs to this leaf's prep ownership and needs no dependency.

## satellite-upgrade-seed-release

**F2 — Criterion 2 forbids valid migration and ordinary seed assignment.** It requires review/fixture sites and every site outside the upgrade-target intersection to retain file bytes. An explicitly upgraded review/fixture target must still have its renderer version migrated, and a legacy profileless target can legitimately gain a profile. An unbuilt seed render target can already release duplicates without upgrade intent. Protection from the new built-seed exception must not freeze those existing behaviors.

Evidence: `.claude/skills/dev-render-satellite/scripts/variant-assignment.ts::ensureNetworkAssignments` steps 2 and 5 migrate review/fixture assignments while preserving source and slots, and allocate missing profiles. Existing `protectedFlag` protects built/review/fixture holders while permitting unbuilt seeds to release. `satellite-upgrade-seed-release/satellite-upgrade-seed-release/brief.md`, What and criterion 2, currently make broader promises. Inspected 2026-10-23.

Exact change: replace criterion 2 with: “Review/fixture holders, built holders outside the selected upgrade targets, and untouched peers cannot lose a recorded pair or profile through duplicate release and win against releasable targets. Untouched peers retain file bytes. Existing target migration, missing-profile allocation and unbuilt seed release remain supported. Two protected conflicting holders still halt naming both sites and the recovery route.” Adjust What's “every other site” to the same scope. This preserves the locked built-seed exception rather than changing the pick.

**F3 — Capacity criterion names the pair error for profile exhaustion.** Criterion 3 says a too-small pool raises `VARIANT_SPREAD_EXHAUSTED`, although this leaf also owns profile release.

Evidence: `.claude/skills/dev-render-satellite/scripts/variant-assignment.ts::ensureNetworkAssignments` raises `VARIANT_SPREAD_EXHAUSTED` for pair capacity and `VARIANT_PROFILE_SPREAD_EXHAUSTED` for profile capacity. Inspected 2026-10-23.

Exact change: specify both outcomes in criterion 3: insufficient main/chrome capacity raises `VARIANT_SPREAD_EXHAUSTED`; insufficient eligible profile capacity raises `VARIANT_PROFILE_SPREAD_EXHAUSTED`; each happens before assignment writes. Keep the repeat-run requirement.

## satellite-pinned-favicons

**F4 — Criterion 2 must distinguish recordless sites from recorded sites.** “Below 1.7.0 gets no ... record or PNG” incorrectly prohibits the existing recorded-mark rebuild behavior. It also reads as promising successful photo-gate execution below its separate photo-support floor.

Evidence: `.claude/skills/dev-render-satellite/scripts/render-sites.ts::renderSiteRecorded` explicitly rebuilds a recorded favicon on any pinned renderer. `.claude/skills/dev-render-satellite/scripts/favicon-assign.ts::verifyFaviconRecord` and `commitFavicon` preserve/rebuild recorded marks without a renderer-version restriction. `.claude/skills/dev-render-satellite/scripts/photo-gate.ts::runPhotoGate` rejects versions below `PHOTO_MIN_VERSION = "1.2.0"` before favicon processing. Inspected 2026-10-23.

Exact change: replace criterion 2 with: “A site pinned below 1.7.0 with no existing favicon record receives no fresh favicon allocation or newly written record/PNG. Existing network-build verification and rebuilding of recorded marks remain unchanged. Photo gate retains its existing photo-renderer support floor.” This narrows the criterion to the locked eligibility change.

**F5 — A named consumer function does not exist.** The design names `render-sites.ts::renderSite` as the favicon consumer.

Evidence: `.claude/skills/dev-render-satellite/scripts/render-sites.ts` on `main` defines `renderSiteRecorded`, which calls `verifyFaviconRecord` and `commitFavicon`; no `renderSite` function exists there. Inspected 2026-10-23.

Exact change: replace that consumer reference with `render-sites.ts::renderSiteRecorded`.

## satellite-upgrade-recovery

none
