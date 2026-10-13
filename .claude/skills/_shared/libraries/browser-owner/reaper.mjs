// Detached browser reaper (browser-dies-with-run D1, D7). index.mjs spawns
// this as `reaper.mjs <watchPid> <watchStarttime> <envName> <envValue>`,
// detached + unref, one per tag pair per owning process. While the watched
// owner lives (/proc/<pid> present, not a zombie, field 22 starttime equal to
// watchStarttime so a recycled pid fails liveness) it polls every 250 ms.
// Once the owner is gone it SIGKILLs every process whose environ carries
// `<envName>=<envValue>` at an entry boundary except its own pid, sweeps a
// second time after 500 ms to catch respawns, then removes each killed
// process's TAMDOMA_BROWSER_DIR (else its --user-data-dir= cmdline value) when
// that path sits under os.tmpdir(). Stdlib only; no pkill/pgrep.
import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { sep } from 'node:path';

const [watchPidArg, watchStarttime, envName, envValue] = process.argv.slice(2);
const watchPid = Number(watchPidArg);
if (!Number.isInteger(watchPid) || watchPid <= 0 || watchStarttime === undefined || envName === undefined) {
  process.exit(2);
}
const needle = envName + '=' + envValue;
const tmpRoot = tmpdir() + sep;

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

function userDataDir(pid) {
  let cmdline;
  try {
    cmdline = readFileSync('/proc/' + pid + '/cmdline', 'utf8');
  } catch {
    return null;
  }
  const arg = cmdline.split('\0').find((a) => a.startsWith('--user-data-dir='));
  return arg === undefined ? null : arg.slice('--user-data-dir='.length);
}

function scan(kill) {
  const dirs = [];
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
    if (kill) {
      try {
        process.kill(pid, 'SIGKILL');
      } catch { /* gone */ }
    }
  }
  return dirs;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const dirs = new Set();
// Dirs are collected while the owner lives: a browser that zombies between
// the owner's death and the post-death sweep has an empty environ, so its
// --user-data-dir can only be learned here.
while (ownerAlive()) {
  for (const dir of scan(false)) dirs.add(dir);
  await sleep(250);
}
for (const dir of scan(true)) dirs.add(dir);
await sleep(500);
for (const dir of scan(true)) dirs.add(dir);
const deadline = Date.now() + 8000;
for (const dir of dirs) {
  if (!dir.startsWith(tmpRoot)) continue;
  while (existsSync(dir) && Date.now() < deadline) {
    rmSync(dir, { recursive: true, force: true });
    if (existsSync(dir)) await sleep(200);
  }
}
