// Browser ownership library (browser-dies-with-run D1, D2). Two tag chains:
// ensureRunOwner() sets TAMDOMA_RUN_ID on process.env (inherited by lanes) and
// watches it under TAMDOMA_BROWSER_RUN; ensureBrowserOwner() sets
// TAMDOMA_BROWSER_OWNER keyed to this pid and watches it under the same name.
// Each watcher is a detached reaper.mjs that kills every tagged process once
// the watched owner dies (D7); browser-spawn envs carry the tags via
// browserEnvTags()/launchOptionsEnv(), never ambient on process.env.
import { spawn } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { appendFileSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const RUN_ENV = 'TAMDOMA_RUN_ID';
export const OWNER_ENV = 'TAMDOMA_BROWSER_OWNER';
export const RUN_TAG = 'TAMDOMA_BROWSER_RUN';
export const DIR_TAG = 'TAMDOMA_BROWSER_DIR';

const REAPER = fileURLToPath(new URL('./reaper.mjs', import.meta.url));

// (envName=envValue) pairs this process already spawned a reaper for.
const watched = new Set();

// /proc/<pid>/stat field 22, or 'dead' so the reaper sweeps immediately when
// the owner pid cannot be read (already gone or reparented away).
function procStarttime(pid) {
  try {
    const stat = readFileSync('/proc/' + pid + '/stat', 'utf8');
    return stat.slice(stat.lastIndexOf(')') + 2).split(' ')[19];
  } catch {
    return 'dead';
  }
}

function ensureWatcher(envName, envValue) {
  const pid = Number(envValue.split('.')[0]);
  if (!Number.isInteger(pid) || pid <= 0) return;
  const key = envName + '=' + envValue;
  if (watched.has(key)) return;
  watched.add(key);
  const reaper = spawn(process.execPath, [REAPER, String(pid), procStarttime(pid), envName, envValue], {
    detached: true,
    stdio: 'ignore',
  });
  reaper.unref();
}

export function ensureRunOwner() {
  if (!process.env[RUN_ENV]) {
    process.env[RUN_ENV] = process.pid + '.' + randomUUID();
  }
  ensureWatcher(RUN_TAG, process.env[RUN_ENV]);
  return process.env[RUN_ENV];
}

export function ensureBrowserOwner() {
  // An inherited key names the ancestor that launched browsers, not this
  // process: a playwright-test lane must re-key to itself so its death reaps
  // its browsers instead of waiting on the still-alive parent runner.
  const current = process.env[OWNER_ENV];
  if (current === undefined || Number(current.split('.')[0]) !== process.pid) {
    process.env[OWNER_ENV] = process.pid + '.' + randomUUID();
  }
  ensureWatcher(OWNER_ENV, process.env[OWNER_ENV]);
  return process.env[OWNER_ENV];
}

const DIR_REGISTRY = join(tmpdir(), 'tamdoma-browser-dirs');

// The reaper cannot rely on re-reading TAMDOMA_BROWSER_DIR from environ:
// chromium wipes /proc/<pid>/environ ~300 ms after spawn, before the
// reaper's first poll under load. The runtime dir is appended to a per-owner
// registry file the moment it is minted, and the reaper reads it at kill
// time. Keyed by the owner tag so a foreign run's reaper cannot touch it.
function registerRuntimeDir(ownerKey, runtimeDir) {
  try {
    mkdirSync(DIR_REGISTRY, { recursive: true });
    appendFileSync(join(DIR_REGISTRY, ownerKey + '.dirs'), runtimeDir + '\n');
  } catch { /* best effort: the environ tag still covers the common case */ }
}

export function browserEnvTags(runtimeDir) {
  const tags = { [OWNER_ENV]: ensureBrowserOwner() };
  if (process.env[RUN_ENV]) tags[RUN_TAG] = process.env[RUN_ENV];
  if (runtimeDir !== undefined) {
    tags[DIR_TAG] = runtimeDir;
    registerRuntimeDir(tags[OWNER_ENV], runtimeDir);
  }
  return tags;
}

export function launchOptionsEnv() {
  return browserEnvTags();
}

export function launchTestBrowser(chromium, options) {
  // K1 refusal: refuse before any side effect when the preload (or
  // run-verify-stages) has marked this process as a test run. The k1-stubs
  // PATH shims are the net for direct binary invocations; this check is the
  // first wall for the in-process spelling, proven with a spawn spy by
  // verify-scoped-collapse's criterion 10.
  if (process.env.TAMDOMA_REFUSE_BUILD_BOOT_BROWSER === '1') {
    throw new Error('refused: launchTestBrowser under TAMDOMA_REFUSE_BUILD_BOOT_BROWSER');
  }
  ensureBrowserOwner();
  // A set DBUS_SESSION_BUS_ADDRESS makes distro chrome wrappers re-exec the
  // browser with environ rebuilt from the command line, dropping the tags.
  const env = { ...process.env, ...(options?.env ?? {}), ...browserEnvTags() };
  delete env.DBUS_SESSION_BUS_ADDRESS;
  return chromium.launch({ ...(options ?? {}), env });
}

// Runtime-pair helpers (browser-dies-with-run D1): a browser runtime is a real
// mkdtemp dir under os.tmpdir(), linked from $XDG_RUNTIME_DIR/pm-<8 hex>. mint
// first sweeps only stale pm-* links — a symlink we own whose target is gone;
// a pm-* real dir or a link that still resolves is left untouched. XDG unset
// or not a directory is an error thrown before anything is created, never a
// /tmp fallback.
export function mintBrowserRuntime(prefix) {
  const xdg = process.env.XDG_RUNTIME_DIR;
  let xdgIsDir = false;
  try {
    xdgIsDir = xdg !== undefined && xdg !== '' && statSync(xdg).isDirectory();
  } catch { /* stays false: unset, empty, missing, or not a directory */ }
  if (!xdgIsDir) {
    throw new Error('XDG_RUNTIME_DIR must name an existing directory, got: ' + String(xdg));
  }
  for (const entry of readdirSync(xdg)) {
    if (!entry.startsWith('pm-')) continue;
    const entryPath = join(xdg, entry);
    let stat;
    try {
      stat = lstatSync(entryPath);
    } catch {
      continue; // vanished between readdir and lstat
    }
    if (!stat.isSymbolicLink() || stat.uid !== process.getuid()) continue;
    try {
      statSync(entryPath);
      continue; // target still exists
    } catch (error) {
      if (error.code !== 'ENOENT') continue;
    }
    rmSync(entryPath, { force: true });
  }
  const dir = mkdtempSync(join(tmpdir(), prefix));
  // Short suffix by design (browser-socket-runtime pm-XXXXXX): the link is
  // Chromium's TMPDIR, and its SingletonSocket under it must stay inside the
  // ~107-byte unix socket limit — every byte in the name is budget.
  while (true) {
    const link = join(xdg, 'pm-' + randomBytes(4).toString('hex'));
    try {
      symlinkSync(dir, link);
      return { link, dir };
    } catch (error) {
      if (error.code !== 'EEXIST') {
        rmSync(dir, { recursive: true, force: true });
        throw error;
      }
    }
  }
}

export function removeBrowserRuntime({ link, dir }) {
  rmSync(link, { force: true });
  rmSync(dir, { recursive: true, force: true });
}

// SIGKILLs every /proc process whose cmdline holds --user-data-dir=<dir> as an
// exact token, for each dir given — the same tokenization reaper.mjs's
// killByDirs uses, so chromium's zygote/gpu/utility/renderer children match.
// Own pid and unreadable /proc entries are skipped; no pkill, no shell.
export function stopBrowsersByProfiles(dirs) {
  const wanted = new Set();
  for (const dir of dirs) wanted.add('--user-data-dir=' + dir);
  if (wanted.size === 0) return;
  for (const entry of readdirSync('/proc')) {
    const pid = Number(entry);
    if (!Number.isInteger(pid) || pid === process.pid) continue;
    if (procCmdlineArgs(pid).some((arg) => wanted.has(arg))) {
      try {
        process.kill(pid, 'SIGKILL');
      } catch { /* gone */ }
    }
  }
}

export function stopBrowsersByProfile(profileDir) {
  stopBrowsersByProfiles([profileDir]);
}

export function procCmdlineArgs(pid) {
  try {
    return readFileSync('/proc/' + pid + '/cmdline', 'utf8').split(/[\0 ]+/).filter(Boolean);
  } catch {
    return [];
  }
}
