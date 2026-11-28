// w4-purity-audit.cjs — supplementary evidence: field-level purity of the
// rebind cascade plus byte-identity of B's restored capture content at HEAD.
const { execSync } = require('child_process');
const REPO = '/home/ivan/.akrogon/worktrees/framework/word-split-judged-w4';
const BASE = '1e1abe65dff77f530848a3eb62842b48d619ea0c';

function diffKeys(a, b, path, out) {
  if (JSON.stringify(a) === JSON.stringify(b)) return out;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null || Array.isArray(a) !== Array.isArray(b)) {
    out.push(path);
    return out;
  }
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) diffKeys(a[k], b[k], path === '' ? k : path + '.' + k, out);
  return out;
}

let failures = 0;
const files = execSync('git diff --name-only ' + BASE + '..HEAD', { cwd: REPO, encoding: 'utf8' }).trim().split('\n');
const stores = files.filter((f) => f.endsWith('unit-outcomes.json') || f.endsWith('recording/evidence.json'));
for (const f of stores) {
  const before = JSON.parse(execSync('git show ' + BASE + ':' + f, { cwd: REPO, encoding: 'utf8' }));
  const after = JSON.parse(execSync('git show HEAD:' + f, { cwd: REPO, encoding: 'utf8' }));
  const keys = [...new Set(diffKeys(before, after, '', []).map((k) => k.replace(/\.\d+\./g, '.[].')))];
  const allowed = (k) => /^re_derived\.(at|revision|reason)$/.test(k) || /(^|\.)input_revision$/.test(k);
  const bad = keys.filter((k) => !allowed(k));
  if (bad.length > 0) { failures += 1; console.log('IMPURE ' + f + ': ' + JSON.stringify(bad)); }
  else console.log('pure ' + f.split('/rendered-review/')[1] + ': ' + JSON.stringify(keys));
}
const reviews = files.filter((f) => f.endsWith('08-review/site-review.json') || f.endsWith('08-review/prior-review.json'));
let reviewBad = 0;
for (const f of reviews) {
  const before = JSON.parse(execSync('git show ' + BASE + ':' + f, { cwd: REPO, encoding: 'utf8' }));
  const after = JSON.parse(execSync('git show HEAD:' + f, { cwd: REPO, encoding: 'utf8' }));
  const keys = [...new Set(diffKeys(before, after, '', []))];
  if (!(keys.length === 1 && keys[0] === 'capture_manifest_hash')) { reviewBad += 1; console.log('REVIEW-IMPURE ' + f + ': ' + JSON.stringify(keys)); failures += 1; }
}
console.log('review files changed only in capture_manifest_hash: ' + (reviews.length - reviewBad) + '/' + reviews.length);
// judged mirror reviews byte-identical
let judgedClean = 0;
for (const caseName of ['stub', 'nav-wrap', 'photo-carry', 'distinct-15']) {
  const net = execSync('grep network_id .claude/hooks/tests/fixtures/unit-outcome/rendered-review/' + caseName + '/case/case.yaml', { cwd: REPO, encoding: 'utf8' }).trim().split(' ')[1];
  const reviewed = execSync('grep "^reviewed:" .claude/hooks/tests/fixtures/unit-outcome/rendered-review/' + caseName + '/case/case.yaml', { cwd: REPO, encoding: 'utf8' }).trim().split(' ')[1];
  const judged = '.claude/hooks/tests/fixtures/unit-outcome/rendered-review/' + caseName + '/recording/files/seo/satellite-network/' + net + '/' + reviewed + '/08-review/site-review.json';
  if (execSync('git show ' + BASE + ':' + judged, { cwd: REPO }).equals(execSync('git show HEAD:' + judged, { cwd: REPO }))) judgedClean += 1;
  else { failures += 1; console.log('JUDGED REVIEW CHANGED ' + caseName); }
}
console.log('judged mirror reviews byte-identical: ' + judgedClean + '/4');
const forbidden = files.filter((f) => f.endsWith('log.md') || f.endsWith('handoff.json') || /agent-.*\.jsonl$/.test(f) || f.includes('.spec/testing/logs/'));
console.log('recording-evidence bytes changed (must be zero): ' + forbidden.length);
if (forbidden.length > 0) failures += 1;
// B restoration integrity: every distinct-15 capture content byte identical to 44170e4cc5
const glob = execSync('git ls-tree -r --name-only HEAD -- .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15', { cwd: REPO, encoding: 'utf8' }).trim().split('\n');
const captures = glob.filter((p) => p.includes('/08-review/capture/') && !p.endsWith('manifest.json'));
let same = 0, bad = 0;
for (const f of captures) {
  if (execSync('git show 44170e4cc5:' + f, { cwd: REPO }).equals(execSync('git show HEAD:' + f, { cwd: REPO }))) same += 1;
  else { bad += 1; failures += 1; console.log('B-RESTORATION-CHANGED ' + f); }
}
console.log('distinct-15 capture content files byte-identical to the B restoration state: ' + same + '/' + captures.length);
if (failures > 0) { console.error('purity audit FAILED'); process.exit(2); }
console.log('purity audit clean');
