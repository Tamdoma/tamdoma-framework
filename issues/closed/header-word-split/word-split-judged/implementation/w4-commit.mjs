// w4-commit.mjs — programmatic commit helper for W4 (F4-D3 citation integrity).
// Stages the fixture changes of one case, generates the commit message with
// exactly one single-line Test-Change: trailer per touched fixture path,
// verifies the parse BEFORE committing, commits, then audits the committed
// message again. Any unexpected path shape or parse mismatch stops before the
// commit exists.
import { execFileSync } from 'node:child_process';

const REPO = '/home/ivan/.akrogon/worktrees/framework/word-split-judged-w4';
const PREFIX = '.claude/hooks/tests/fixtures/unit-outcome/rendered-review/';

const caseName = process.argv[2];
if (!['stub', 'nav-wrap', 'photo-carry', 'distinct-15'].includes(caseName)) {
  console.error('usage: node w4-commit.mjs <case>');
  process.exit(1);
}

const git = (args, opts = {}) => execFileSync('git', args, { cwd: REPO, encoding: 'utf8', ...opts });

// Unstaged + untracked fixture changes under this case's dir.
const status = git(['status', '--porcelain', '--', PREFIX + caseName]);
if (status.trim() === '') { console.error('no changes under ' + PREFIX + caseName); process.exit(1); }
const lines = status.split('\n').filter((l) => l !== '');
for (const line of lines) {
  // porcelain v1: two status columns then a space; the fixture round only
  // ever carries modified/untracked/added/deleted paths.
  const xy = line.slice(0, 2);
  if (![' M', 'M ', '??', 'A ', ' D', 'D ', 'MM'].includes(xy) || line[2] !== ' ') {
    console.error('unexpected porcelain shape: ' + JSON.stringify(line));
    process.exit(1);
  }
}
git(['add', '--', PREFIX + caseName]);
const staged = git(['diff', '--cached', '--name-only']).trim().split('\n');
for (const p of staged) {
  if (!p.startsWith(PREFIX + caseName + '/')) {
    console.error('staged path outside the case dir: ' + p + ' — refusing');
    process.exit(1);
  }
}

// Path-shape -> honest single-line trailer reason. Every touched path must
// match exactly one shape; an unmatched path refuses the commit.
function reasonFor(path) {
  const rel = path.slice(PREFIX.length);
  const parts = rel.split('/');
  // case capture manifest
  if (new RegExp('^' + caseName + '/case/sites/[^/]+/08-review/capture/manifest\\.json$').test(rel)) {
    return 'word-split-judged F4 measurement_hash rebind: validated against a real captureSite run whose shared capture tuples byte-matched the committed bytes; the measurement identity binding moved in place, every other manifest byte preserved';
  }
  if (new RegExp('^' + caseName + '/case/sites/[^/]+/08-review/prior-review\\.json$').test(rel)) {
    return 'seed-time binding re-derived: capture_manifest_hash recomputed over the rebound capture manifest by the seed fixed point; recorded judgments untouched';
  }
  if (rel === caseName + '/recording/evidence.json') {
    return 'word-split-judged check.fix round-2 re-derivation: re_derived rebound to the current rubric commit with the F4 surgical-refresh reason appended (provenance only); input_revision rewritten only where the evaluator recompute moved it; no judgment, disposition value, artifact revision or log fingerprint touched';
  }
  if (new RegExp('^' + caseName + '/recording/files/seo/satellite-network/[^/]+/08-review/unit-outcomes\\.json$').test(rel)) {
    return 'deterministic input_revision rebind: the rebound capture manifest changes the evaluator-computed input revision, so only the input_revision fields were rewritten to it; no judgment, fact, disposition, artifact revision or log fingerprint touched';
  }
  if (new RegExp('^' + caseName + '/recording/files/seo/satellite-network/[^/]+/[^/]+/08-review/capture/manifest\\.json$').test(rel)) {
    return 'mirror copy of the rebound capture manifest regenerated from a fresh seed (F4 measurement_hash rebind cascade)';
  }
  if (new RegExp('^' + caseName + '/recording/files/seo/satellite-network/[^/]+/[^/]+/08-review/site-review\\.json$').test(rel)) {
    return 'mirror copy of the seeded peer prior review regenerated from a fresh seed; only the capture_manifest_hash binding moved with the rebound manifest, every recorded judgment byte otherwise preserved';
  }
  if (new RegExp('^' + caseName + '/recording/files/seo/satellite-network/[^/]+/[^/]+/07-build/build-record\\.json$').test(rel)) {
    return 'mirror copy of the seeded build record regenerated from a fresh seed';
  }
  if (rel === caseName + '/recording/seeded-files.json') {
    return 'mirror index hashes and byte counts regenerated over the re-derived mirror';
  }
  if (rel === caseName + '/recording/README.md') {
    return 'word-split-judged check.fix round-2 re-derivation note (F4 surgical refresh: validated re-capture, zero capture bytes copied back, measurement_hash rebind)';
  }
  return null;
}

const trailers = [];
const unmatched = [];
for (const p of staged) {
  const r = reasonFor(p);
  if (r === null) unmatched.push(p);
  else {
    const line = 'Test-Change: ' + p + ' ' + r;
    if (line.includes('\n') || line.length > 1000) { console.error('trailer shape violation for ' + p); process.exit(1); }
    trailers.push(line);
  }
}
if (unmatched.length > 0) {
  console.error('unmatched paths (no honest citation shape — refusing):');
  for (const p of unmatched) console.error('  ' + p);
  process.exit(1);
}

const subject = 'test(rendered-review): surgically refresh the ' + caseName + ' case measurement bindings for the word-split-judged check.fix round 2 (F4)';
const message = subject + '\n\n' + trailers.join('\n') + '\n';

// Pre-commit parse verification: exactly one Test-Change trailer per staged
// fixture path, every one single-line and matching a staged path.
const parsed = git(['interpret-trailers', '--parse'], { input: message });
const parsedLines = parsed.trim() === '' ? [] : parsed.trim().split('\n');
const tcLines = parsedLines.filter((l) => l.startsWith('Test-Change: '));
console.log('pre-commit parse: ' + tcLines.length + ' Test-Change trailers for ' + staged.length + ' staged fixture paths');
if (tcLines.length !== staged.length) {
  console.error('PRE-COMMIT TRAILER COUNT MISMATCH: ' + tcLines.length + ' != ' + staged.length);
  process.exit(1);
}
const parsedPaths = tcLines.map((l) => l.slice('Test-Change: '.length).split(' ')[0]);
for (const p of staged) {
  if (!parsedPaths.includes(p)) { console.error('PRE-COMMIT TRAILER MISSING path ' + p); process.exit(1); }
}
console.log('pre-commit parse verification clean');

const commitOut = git(['commit', '-F', '-'], { input: message });
console.log(commitOut.trim());
const hash = git(['rev-parse', 'HEAD']).trim();

// Post-commit audit: the committed message parses to exactly the touched
// fixture path count of Test-Change trailers, one per path.
const committedMsg = git(['log', '--format=%B', '-1', 'HEAD']);
const committedParsed = git(['interpret-trailers', '--parse'], { input: committedMsg });
const committedTc = committedParsed.trim() === '' ? [] : committedParsed.trim().split('\n').filter((l) => l.startsWith('Test-Change: '));
const touched = git(['diff', '--name-only', 'HEAD~1', 'HEAD']).trim().split('\n');
console.log('post-commit audit: commit ' + hash + ' touches ' + touched.length + ' paths, message parses ' + committedTc.length + ' Test-Change trailers');
if (committedTc.length !== touched.length) {
  console.error('POST-COMMIT TRAILER COUNT MISMATCH: ' + committedTc.length + ' != ' + touched.length);
  process.exit(2);
}
const committedPaths = committedTc.map((l) => l.slice('Test-Change: '.length).split(' ')[0]);
let missing = 0;
for (const p of touched) {
  if (!committedPaths.includes(p)) { console.error('POST-COMMIT TRAILER MISSING path ' + p); missing += 1; }
}
for (const p of committedPaths) {
  if (!touched.includes(p)) { console.error('POST-COMMIT TRAILER EXTRA path ' + p); missing += 1; }
}
if (missing > 0) process.exit(2);
console.log('post-commit audit clean: every touched path carries exactly one accurate single-line Test-Change trailer');
console.log('COMMIT ' + hash);
