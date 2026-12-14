/**
 * consumer-exclusions — the one exclusion list every consumer builder
 * shares (plan D4): committed paths a consumer must never materialize
 * (issues, learnings, fixtures, recordings, *.test.* and the replay/trial
 * machinery). Both builders pass CONSUMER_ARCHIVE_PATHSPECS verbatim to
 * their git archive call so the exclusion set cannot drift between them.
 * The framework fixture, recording and replay entries are defined once in
 * the updater's reserved-dev-paths module and imported back here;
 * issues and learnings stay local because they are not reserved dev
 * paths.
 */

import { CONSUMER_EXCLUDED_FRAMEWORK_DIRS, CONSUMER_EXCLUDED_RELS } from '../../../skills/admin-factory-update/scripts/reserved-dev-paths';

export const CONSUMER_EXCLUDED_DIRS: readonly string[] = [
  'issues',
  'learnings',
  ...CONSUMER_EXCLUDED_FRAMEWORK_DIRS,
];
export const CONSUMER_EXCLUDED_GLOBS: readonly string[] = ['**/*.test.*'];
export { CONSUMER_EXCLUDED_RELS };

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
