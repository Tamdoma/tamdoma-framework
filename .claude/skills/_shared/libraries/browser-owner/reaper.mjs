// Detached browser reaper (browser-dies-with-run D1, D7). index.mjs spawns
// this as `reaper.mjs <watchPid> <watchStarttime> <envName> <envValue>`,
// detached + unref, one per tag pair per owning process. While the watched
// owner lives (/proc/<pid> present, not a zombie, field 22 starttime equal to
// watchStarttime so a recycled pid fails liveness) it polls every 250 ms,
// recording each tagged process's user-data dir (env TAMDOMA_BROWSER_DIR,
// else its --user-data-dir= cmdline arg). Once the owner is gone it SIGKILLs
// every still-tagged process and every process whose cmdline carries
// `--user-data-dir=<recorded dir>` as an exact argument — the dir match is
// the load-bearing half: chromium wipes /proc/<pid>/environ a few hundred ms
// after start, so a post-death environ scan alone misses the browser, while
// every chromium descendant keeps --user-data-dir in its cmdline regardless
// of environ state, reparenting, or setsid. A second sweep 500 ms later
// catches respawns, then each recorded dir under os.tmpdir() is removed.
// Stdlib only; no pkill/pgrep.
import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { sep } from 'node:path';
import { procCmdlineArgs, stopBrowsersByProfiles } from './index.mjs';

const [watchPidArg, watchStarttime, envName, envValue] = process.argv.slice(2);
const watchPid = Number(watchPidArg);
if (!Number.isInteger(watchPid) || watchPid <= 0 || watchStarttime === undefined || envName === undefined) {
  process.exit(2);
}
const needle = envName + '=' + envValue;
// The run's real browser dir always sits under the run TMPDIR; the pm-*
// link under XDG_RUNTIME_DIR is only a symlink and never a removal target.
// Only remove dirs that sit inside a temp root.
const tmpRoots = [tmpdir() + sep, '/tmp' + sep];
const underTmp = (dir) => tmpRoots.some((root) => dir.startsWith(root));

function ownerAlive() {
  try {
    process.kill(watchPid, 0);
  } catch {
    return false;
  }
  let stat;
  try {
    stat = readFileSync('/proc/' + watchPid + '/stat', 'utf8');
  } catch {
    return false;
  }
  const rest = stat.slice(stat.lastIndexOf(')') + 2).split(' ');
  return rest[0] !== 'Z' && rest[19] === watchStarttime;
}

// environ is NUL-separated NAME=value; the needle must start at an entry
// boundary so a value inside another variable cannot fake the tag.
function matchTag(buf) {
  let idx = buf.indexOf(needle);
  while (idx !== -1) {
    if (idx === 0 || buf[idx - 1] === 0) return true;
    idx = buf.indexOf(needle, idx + 1);
  }
  return false;
}

function envEntry(buf, name) {
  const key = name + '=';
  let idx = buf.indexOf(key);
  while (idx !== -1) {
    if (idx === 0 || buf[idx - 1] === 0) {
      return buf.subarray(idx + key.length, buf.indexOf(0, idx)).toString();
    }
    idx = buf.indexOf(key, idx + 1);
  }
  return null;
}

// Chromium rewrites its own cmdline into a single space-separated title, so
// arguments are tokenized on either NUL or space; --user-data-dir paths never
// contain a space under os.tmpdir(), making token equality safe both before
// and after the rewrite.
function userDataDir(pid) {
  const arg = procCmdlineArgs(pid).find((a) => a.startsWith('--user-data-dir='));
  return arg === undefined ? null : arg.slice('--user-data-dir='.length);
}

// One /proc pass: returns tagged pids, their cleanup dirs (env
// TAMDOMA_BROWSER_DIR — a runtime root that may differ from the browser
// profile dir, e.g. page-measure's <runtimeDir>/browser-profile), and their
// verbatim --user-data-dir tokens for post-death cmdline matching. Runs with
// kill=false while the owner lives so the records exist before any environ
// can be wiped.
function scanTags(kill) {
  const pids = [];
  const dirs = [];
  const udds = [];
  for (const entry of readdirSync('/proc')) {
    const pid = Number(entry);
    if (!Number.isInteger(pid) || pid === process.pid) continue;
    let env;
    try {
      env = readFileSync('/proc/' + entry + '/environ');
    } catch {
      continue;
    }
    if (!matchTag(env)) continue;
    const dir = envEntry(env, 'TAMDOMA_BROWSER_DIR') ?? userDataDir(pid);
    if (dir !== null) dirs.push(dir);
    const udd = userDataDir(pid);
    if (udd !== null) udds.push(udd);
    pids.push(pid);
    if (kill) {
      try {
        process.kill(pid, 'SIGKILL');
      } catch { /* gone */ }
    }
  }
  return { pids, dirs, udds };
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const dirs = new Set();
const udds = new Set();
// Runtime dirs are also registered at spawn time: index.mjs appends each
// one to tmpdir()/tamdoma-browser-dirs/<owner key>.dirs the moment it is
// minted, so a browser whose environ is wiped before the first poll still
// has its dir recorded. The file is read after the owner dies — reading it
// at reaper start would precede the first append.
const registryFile = tmpdir() + sep + 'tamdoma-browser-dirs' + sep + envValue + '.dirs';
while (ownerAlive()) {
  const hit = scanTags(false);
  for (const dir of hit.dirs) dirs.add(dir);
  for (const udd of hit.udds) udds.add(udd);
  await sleep(250);
}
let hit = scanTags(true);
for (const dir of hit.dirs) dirs.add(dir);
for (const udd of hit.udds) udds.add(udd);
stopBrowsersByProfiles(udds);
await sleep(500);
hit = scanTags(true);
for (const dir of hit.dirs) dirs.add(dir);
for (const udd of hit.udds) udds.add(udd);
stopBrowsersByProfiles(udds);
try {
  for (const line of readFileSync(registryFile, 'utf8').split('\n')) {
    if (line.trim() !== '') dirs.add(line.trim());
  }
} catch { /* no registry: environ-only coverage */ }
const deadline = Date.now() + 60000;
const targets = new Set([...dirs, ...udds]);
for (const dir of targets) {
  if (!underTmp(dir)) continue;
  while (existsSync(dir) && Date.now() < deadline) {
    rmSync(dir, { recursive: true, force: true });
    if (existsSync(dir)) await sleep(200);
  }
}
rmSync(registryFile, { force: true });
