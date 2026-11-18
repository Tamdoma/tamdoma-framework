/**
 * consumer-exclusions — the one exclusion list every consumer builder
 * shares (plan D4): committed paths a consumer must never materialize
 * (issues, learnings, fixtures, recordings, *.test.* and the replay/trial
 * machinery). Both builders pass CONSUMER_ARCHIVE_PATHSPECS verbatim to
 * their git archive call so the exclusion set cannot drift between them.
 */

export const CONSUMER_EXCLUDED_DIRS: readonly string[] = [
  'issues',
  'learnings',
  '.claude/hooks/tests/fixtures',
  '.claude/workflow/scripts/fixtures',
  '.claude/workflow/scripts/recordings',
  '.claude/workspaces/seo/satellite-network/test/fixture-network',
  '.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings',
  '.claude/skills/test-audit-technical-seo/kit/fixtures/recordings',
];
export const CONSUMER_EXCLUDED_GLOBS: readonly string[] = ['**/*.test.*'];
export const CONSUMER_EXCLUDED_RELS: readonly string[] = [
  '.claude/workflow/scripts/lib/satellite-trial.ts',
  '.claude/workflow/scripts/lib/satellite-trial-ledger.ts',
  '.claude/workflow/scripts/lib/satellite-trial-cases.ts',
  '.claude/workflow/scripts/trial-segment-guard.ts',
  '.claude/workflow/scripts/run-satellite-live-replay.ts',
  '.claude/workflow/scripts/check-satellite-live-replay.ts',
  '.claude/workflow/scripts/run-satellite-update-replay.ts',
  '.claude/workflow/scripts/run-satellite-cadence-capture.ts',
];

// git archive pathspecs: the whole tree minus every excluded entry.
// ':(exclude)' matches the dir prefix; ':(exclude,glob)' matches the glob or
// the exact rel path. No leading slash — the prefix-free relative form.
export const CONSUMER_ARCHIVE_PATHSPECS: readonly string[] = [
  '--',
  '.',
  ...CONSUMER_EXCLUDED_DIRS.map((d) => ':(exclude)' + d),
  ...CONSUMER_EXCLUDED_GLOBS.map((g) => ':(exclude,glob)' + g),
  ...CONSUMER_EXCLUDED_RELS.map((r) => ':(exclude,glob)' + r),
];
