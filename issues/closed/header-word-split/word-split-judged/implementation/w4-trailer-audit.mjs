// w4-trailer-audit.mjs — cross-commit trailer audit over the round's commits
// (F4-D3): each commit's message parses through git interpret-trailers to
// exactly the touched-fixture-path count of single-line Test-Change trailers,
// one per path, no extras.
import { execFileSync } from 'node:child_process';

const REPO = '/home/ivan/.akrogon/worktrees/framework/word-split-judged-w4';
const BASE = '1e1abe65dff77f530848a3eb62842b48d619ea0c';
const git = (args, opts = {}) => execFileSync('git', args, { cwd: REPO, encoding: 'utf8', ...opts });

let bad = 0;
const commits = git(['rev-list', '--reverse', BASE + '..HEAD']).trim().split('\n');
if (commits.length !== 4) {
  console.error('expected exactly the 4 round commits since base, found ' + commits.length);
  process.exit(2);
}
for (const hash of commits) {
  const msg = git(['log', '--format=%B', '-1', hash]);
  const parsed = git(['interpret-trailers', '--parse'], { input: msg });
  const tc = parsed.trim() === '' ? [] : parsed.trim().split('\n').filter((l) => l.startsWith('Test-Change: '));
  const touched = git(['diff', '--name-only', hash + '~1', hash]).trim().split('\n');
  const parsedPaths = tc.map((l) => l.slice('Test-Change: '.length).split(' ')[0]);
  const missing = touched.filter((p) => !parsedPaths.includes(p));
  const extra = parsedPaths.filter((p) => !touched.includes(p));
  const dupes = parsedPaths.filter((p, i) => parsedPaths.indexOf(p) !== i);
  const ok = tc.length === touched.length && missing.length === 0 && extra.length === 0 && dupes.length === 0;
  console.log(hash.slice(0, 12) + ': ' + tc.length + '/' + touched.length + ' trailers' + (ok ? ' clean' : ' VIOLATION missing=' + missing.length + ' extra=' + extra.length + ' dupes=' + dupes.length));
  if (!ok) {
    bad += 1;
    for (const p of missing) console.log('  MISSING ' + p);
    for (const p of extra) console.log('  EXTRA ' + p);
    for (const p of dupes) console.log('  DUPE ' + p);
  }
}
if (bad > 0) { console.error('trailer audit FAILED in ' + bad + ' commits'); process.exit(2); }
console.log('trailer audit clean: every round commit message parses exactly one accurate single-line Test-Change trailer per touched fixture path');
