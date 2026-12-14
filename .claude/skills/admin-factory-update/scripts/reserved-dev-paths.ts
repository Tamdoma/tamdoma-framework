// Framework-reserved dev paths: the one definition of the paths a
// release never ships and the updater removes from a consumer's HEAD when
// the incoming release does not ship them, consumer additions and
// committed edits included. Directories match at a slash boundary and
// script paths match exactly. consumer-exclusions.ts imports its subsets
// back, release-build.ts spreads this list into RELEASE_DROPS, and
// run-factory-update.ts imports the list directly; this module imports
// nothing so the updater can run from its own scripts directory alone.

export const CONSUMER_EXCLUDED_FRAMEWORK_DIRS: readonly string[] = [
  ".claude/hooks/tests/fixtures",
  ".claude/workflow/scripts/fixtures",
  ".claude/workflow/scripts/recordings",
  ".claude/workspaces/seo/satellite-network/test/fixture-network",
  ".claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings",
  ".claude/skills/test-audit-technical-seo/kit/fixtures/recordings",
];

export const CONSUMER_EXCLUDED_RELS: readonly string[] = [
  ".claude/workflow/scripts/lib/satellite-trial.ts",
  ".claude/workflow/scripts/lib/satellite-trial-ledger.ts",
  ".claude/workflow/scripts/lib/satellite-trial-cases.ts",
  ".claude/workflow/scripts/trial-segment-guard.ts",
  ".claude/workflow/scripts/run-satellite-live-replay.ts",
  ".claude/workflow/scripts/check-satellite-live-replay.ts",
  ".claude/workflow/scripts/run-satellite-update-replay.ts",
  ".claude/workflow/scripts/run-satellite-cadence-capture.ts",
];

const RESERVED_DEV_FILES: readonly string[] = [
  ...CONSUMER_EXCLUDED_RELS,
  ".claude/workflow/scripts/capture-chain-evidence.ts",
  ".claude/workflow/scripts/record-fixture-weave.ts",
  ".claude/workflow/scripts/record-homepage-chain.ts",
  ".claude/workflow/scripts/record-satellite-write-stage.ts",
  ".claude/workflow/scripts/record-topic-ownership.ts",
];

const RESERVED_DEV_DIRS: readonly string[] = [
  ...CONSUMER_EXCLUDED_FRAMEWORK_DIRS,
  ".claude/scoreboard",
  ".claude/hooks/tests",
  ".claude/test-growth",
  ".claude/workflow/scripts/test",
  ".claude/workspaces/seo/satellite-network/test",
  ".claude/skills/_shared/libraries/ahrefs-client/test",
  ".claude/skills/admin-emdash-fleet/test",
  ".claude/skills/admin-factory-update/test",
  ".claude/skills/admin-satellite-discard/test",
  ".claude/skills/admin-satellite-network-decommission/test",
  ".claude/skills/arch-create-analytics-config/test",
  ".claude/skills/arch-create-wireframe/test",
  ".claude/skills/arch-define-entity/test",
  ".claude/skills/arch-differentiate-satellite-anatomy/test",
  ".claude/skills/arch-discover-providers/test",
  ".claude/skills/arch-plan-satellite-network/test",
  ".claude/skills/cast-draft-changelog/test",
  ".claude/skills/cast-satellite-status-report/test",
  ".claude/skills/design-bootstrap-image-slots/test",
  ".claude/skills/design-create-components/test",
  ".claude/skills/design-create-compositions/test",
  ".claude/skills/design-create-design-system/test",
  ".claude/skills/design-create-mockup/test",
  ".claude/skills/design-satellite-homepage/test",
  ".claude/skills/dev-build-astro/test",
  ".claude/skills/dev-build-emdash/test",
  ".claude/skills/dev-cf-domain-purchase/test",
  ".claude/skills/dev-cf-pages-deploy/test",
  ".claude/skills/dev-cf-workers-deploy/test",
  ".claude/skills/dev-cf-workers-setup/test",
  ".claude/skills/dev-index-urls/scripts/test",
  ".claude/skills/dev-lens-connector/test",
  ".claude/skills/dev-render-satellite/test",
  ".claude/skills/test-audit-backlink-portfolio/scripts/test",
  ".claude/skills/test-audit-backlink-portfolio/test",
  ".claude/skills/test-audit-design-impeccable/test",
  ".claude/skills/test-audit-journey-strategy/scripts/test",
  ".claude/skills/test-audit-live-site/test",
  ".claude/skills/test-audit-satellite-network/test",
  ".claude/skills/test-audit-technical-seo/test",
  ".claude/skills/test-verify/test",
  ".claude/skills/write-network-link-plan/test",
  ".claude/skills/write-satellite-content/test",
  ".claude/skills/write-satellite-publish-cadence/test",
  "integrations/tests",
];

export const RESERVED_DEV_PATHS: readonly string[] = [...RESERVED_DEV_DIRS, ...RESERVED_DEV_FILES];

export const isReservedDevPath = (p: string): boolean =>
  RESERVED_DEV_FILES.includes(p) || RESERVED_DEV_DIRS.some((dir: string): boolean => p === dir || p.startsWith(dir + "/"));
