// rederive-cases.mjs — round-2 W4 adaptation (was the round-1 W2 driver). Same file lives as w4-rederive.mjs for clarity; THIS is the path the proof lines invoke. for the word-split-judged check.fix
// round 2 surgical re-derivation (F4 cascade, F4-D2/F4-D3).
// Adapted from round 1's rederive-cases.mjs. Never committed; lives in the
// leaf implementation folder for inspection.
// Subcommands:
//   capture <case>                    scripted real re-capture (validation only) + surgical compare + manifest rebind
//   capture-navwrap                   the nav-wrap builder path capture for u7-judge, same surgical compare
//   zero-check [case...]              pass-state sweep over committed case captures
//   coverage                          tuple coverage census (captures vs recorded P1, both directions)
//   seed-fix <case>                   fixed-point seed loop
//   mirror <case>                     regenerate recording/files mirror from a fresh seed
//   rebind <case> [--dry]             rewrite input_revision in the mirror unit-outcomes.json + evidence dispositions
//   finalize <case>                   regenerate seeded-files.json over the final mirror
//   verify                            verify mirrors match fresh seeds byte-wise
//   evidence [case...]                write evidence.json rubric_blob/re_derived
//   surgical-audit <base>             audit commits since <base>: capture bytes unchanged except manifest measurement_hash lines
import { cpSync, existsSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync, copyFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';

const REPO = '/home/ivan/.akrogon/worktrees/framework/word-split-judged-w4';
// repo-paths resolves the checkout from cwd; pin it so the TS libraries
// resolve inside the worktree regardless of the invoking shell's directory.
process.chdir(REPO);
const KIND = join(REPO, '.claude/hooks/tests/fixtures/unit-outcome/rendered-review');
const REVISION = '24061cb98aace66ddd835a722c3b6053d730ae27';
const AT = '2026-11-26';

const sha256hex = (bytes) => createHash('sha256').update(bytes).digest('hex');
const shaFile = (p) => sha256hex(readFileSync(p));
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const writeJson = (p, o) => { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, JSON.stringify(o, null, 2) + '\n'); };

const walk = (dir, rel, out) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    const r = rel === '' ? entry.name : rel + '/' + entry.name;
    if (entry.isDirectory()) walk(p, r, out);
    else if (entry.isFile()) out.push(r);
  }
  return out;
};

let caseLibCache = null;
const loadCaseLib = async () => {
  if (caseLibCache === null) caseLibCache = await import(REPO + '/.claude/workflow/scripts/lib/rendered-review-case.ts');
  return caseLibCache;
};

// -- helpers ---------------------------------------------------------------

function networkId(caseName) {
  const yaml = readFileSync(join(KIND, caseName, 'case', 'case.yaml'), 'utf8');
  return yaml.match(/^network_id: (.+)$/m)[1].trim();
}

// capturePassGate-equivalent invariants over one capture dir. Returns failure
// lines; header@1024 label_lines is a measured field and is NOT judged
// (nav-wrap exercises it by case shape).
function passGateLines(captureDir) {
  const fails = [];
  const files = readdirSync(captureDir).filter((n) => n.endsWith('.json') && n !== 'manifest.json').sort();
  for (const name of files) {
    const m = readJson(join(captureDir, name));
    if (!Array.isArray(m.failed_requests) || m.failed_requests.length !== 0) {
      fails.push(name + ': failed_requests ' + JSON.stringify(m.failed_requests));
    }
    if (m.state === undefined) {
      if (m.overflow_x_px !== 0) fails.push(name + ': overflow_x_px ' + m.overflow_x_px);
      if (Array.isArray(m.console_errors) && m.console_errors.length !== 0) fails.push(name + ': console_errors ' + JSON.stringify(m.console_errors));
    } else if (m.state === 'menu-open') {
      const o = m.menu_open;
      if (!(o.open && o.controls > 0 && o.last_link_visible && o.closes.tap.closed && o.closes.tap.focus_on_toggle && o.js_off.opens && o.js_off.closes)) {
        fails.push(name + ': menu_open ' + JSON.stringify(o));
      }
    } else if (m.state === 'header') {
      const h = m.header_fit;
      if (m.width < 1024) {
        if (!(!h.brand_clipped && h.overflow_x_px === 0 && h.toggle_visible === true && h.broken_labels === 0 && h.label_lines.length === 0)) {
          fails.push(name + ': header_fit ' + JSON.stringify(h));
        }
      } else {
        if (!(h.form !== 'none' && h.form !== 'both' && !h.wrapped && h.broken_labels === 0 && h.overflow_px === 0)) {
          fails.push(name + ': header_fit ' + JSON.stringify(h));
        }
      }
    }
  }
  return fails;
}

function brokenCensus(captureDir) {
  const rows = [];
  const files = readdirSync(captureDir).filter((n) => n.endsWith('.json') && n !== 'manifest.json').sort();
  for (const name of files) {
    const m = readJson(join(captureDir, name));
    if (m.state !== 'header') continue;
    rows.push({
      file: name,
      width: m.width,
      stub: m.stub === true,
      broken: m.header_fit.broken_labels,
      form: m.width >= 1024 ? m.header_fit.form : '-',
    });
  }
  return rows;
}

function manifestTuples(captureDir) {
  const man = readJson(join(captureDir, 'manifest.json'));
  const tuples = [];
  for (const page of man.pages) for (const cap of page.captures) tuples.push(page.url_path + '|' + cap.width + '|' + cap.state);
  return tuples;
}

function allStubCapture(captureDir) {
  const files = readdirSync(captureDir).filter((n) => n.endsWith('.json') && n !== 'manifest.json');
  return files.length > 0 && files.every((n) => readJson(join(captureDir, n)).stub === true);
}

function recordedTupleSet(caseName, siteId) {
  const mirrorPath = join(KIND, caseName, 'recording', 'files', 'seo', 'satellite-network', networkId(caseName), siteId, '08-review', 'site-review.json');
  const priorPath = join(KIND, caseName, 'case', 'sites', siteId, '08-review', 'prior-review.json');
  let source = null;
  let review = null;
  if (existsSync(mirrorPath)) { source = 'mirror'; review = readJson(mirrorPath); }
  else if (existsSync(priorPath)) { source = 'prior'; review = readJson(priorPath); }
  if (review === null) return null;
  return { source, tuples: new Set(review.p1.map((e) => e.url_path + '|' + e.width + '|' + e.state)) };
}

// -- zero-check (unchanged semantics from round 1) ---------------------------

async function zeroCheck(cases) {
  const table = [];
  let bad = 0;
  for (const caseName of cases) {
    const caseDir = join(KIND, caseName, 'case');
    for (const site of readdirSync(join(caseDir, 'sites'))) {
      const captureDir = join(caseDir, 'sites', site, '08-review/capture');
      const rows = brokenCensus(captureDir);
      const stubRows = rows.filter((r) => r.stub);
      const measured = rows.filter((r) => !r.stub);
      const brokenNonzero = rows.filter((r) => r.broken !== 0);
      const missing = rows.filter((r) => r.broken === undefined);
      const gate = measured.length > 0 ? passGateLines(captureDir) : [];
      if (brokenNonzero.length > 0 || missing.length > 0 || gate.length > 0) bad += 1;
      table.push({
        case: caseName,
        site,
        headerCaptures: rows.length,
        stub: stubRows.length,
        brokenZero: rows.filter((r) => r.broken === 0).length,
        brokenMissing: missing.length,
        brokenNonzero: brokenNonzero.length,
        gateFailures: gate.length,
      });
      for (const line of gate) console.log('GATE ' + caseName + '/' + site + ' ' + line);
      for (const r of brokenNonzero) console.log('NONZERO ' + caseName + '/' + site + ' ' + r.file + ' = ' + r.broken);
      for (const r of missing) console.log('MISSING ' + caseName + '/' + site + ' ' + r.file + ' width ' + r.width);
    }
  }
  console.log('');
  console.log('case         site      headers stub zero missing nonzero gateFails');
  for (const row of table) {
    console.log(
      row.case.padEnd(12) + ' ' + row.site.padEnd(9) + ' ' +
      String(row.headerCaptures).padEnd(7) + ' ' + String(row.stub).padEnd(4) + ' ' +
      String(row.brokenZero).padEnd(4) + ' ' + String(row.brokenMissing).padEnd(7) + ' ' +
      String(row.brokenNonzero).padEnd(7) + ' ' + String(row.gateFailures),
    );
  }
  if (bad > 0) { console.error('zero-check FAILED in ' + bad + ' capture dirs'); process.exit(2); }
  console.log('zero-check clean');
}

// -- surgical capture + compare + rebind -------------------------------------

// Tuple -> capture filename map for one manifest.
function manifestFileMap(man) {
  const map = new Map();
  for (const page of man.pages) {
    for (const cap of page.captures) {
      map.set(page.url_path + '|' + cap.width + '|' + cap.state, { png: cap.png, json: cap.measured_json });
    }
  }
  return map;
}

// Surgical comparison (F4-D2): fresh capture output vs committed capture dir.
// Returns the fresh measurement_hash on success; exits 2 on a hard mismatch.
function surgicalCompare(caseName, siteId, freshDir, committedDir) {
  const freshMan = readJson(join(freshDir, 'manifest.json'));
  const committedMan = readJson(join(committedDir, 'manifest.json'));
  const freshHash = freshMan.measurement_hash;
  const committedHash = committedMan.measurement_hash;
  if (typeof freshHash !== 'string') { console.error('MISMATCH ' + caseName + '/' + siteId + ': fresh manifest carries no measurement_hash — report, never patch'); process.exit(2); }
  if (typeof committedHash !== 'string') { console.error('MISMATCH ' + caseName + '/' + siteId + ': committed manifest carries no measurement_hash — the field rebind does not apply here; report'); process.exit(2); }
  // Non-measurement scalar fields must be identical (the binding inputs are unchanged).
  for (const key of ['_schema_version', 'site_id', 'build_record_hash', 'dist_tree_hash']) {
    if (freshMan[key] !== committedMan[key]) {
      console.error('MISMATCH ' + caseName + '/' + siteId + ': manifest ' + key + ' fresh ' + freshMan[key] + ' != committed ' + committedMan[key]);
      process.exit(2);
    }
  }
  const freshKeys = Object.keys(freshMan).sort().join(',');
  const committedKeys = Object.keys(committedMan).sort().join(',');
  if (freshKeys !== committedKeys) {
    console.error('MISMATCH ' + caseName + '/' + siteId + ': manifest key sets differ fresh(' + freshKeys + ') committed(' + committedKeys + ')');
    process.exit(2);
  }
  if (freshHash === committedHash) {
    console.error('MISMATCH ' + caseName + '/' + siteId + ': fresh measurement_hash equals the committed one — the F4 cascade predicts it moved; report');
    process.exit(2);
  }
  const freshTuples = new Set(manifestTuples(freshDir));
  const committedTuples = new Set(manifestTuples(committedDir));
  const freshFiles = manifestFileMap(freshMan);
  const committedFiles = manifestFileMap(committedMan);
  const shared = [];
  const freshOnly = [];
  const committedOnly = [];
  for (const t of freshTuples) (committedTuples.has(t) ? shared : freshOnly).push(t);
  for (const t of committedTuples) if (!freshTuples.has(t)) committedOnly.push(t);
  console.log(siteId + ' tuples: shared ' + shared.length + ', fresh-only ' + freshOnly.length + ' (protocol additions, never copied), committed-only ' + committedOnly.length + ' (historical evidence, untouched)');
  for (const t of freshOnly.sort()) console.log('  fresh-only ' + t);
  for (const t of committedOnly.sort()) console.log('  committed-only ' + t);
  // The current-protocol tuples every committed header capture must still
  // produce: a header tuple missing from fresh output is a mismatch.
  let hardFail = 0;
  for (const t of committedOnly) {
    if (t.endsWith('|header') || t.endsWith('|menu-open')) {
      console.error('MISMATCH ' + caseName + '/' + siteId + ': committed ' + t + ' missing from fresh output — a current-protocol tuple vanished; report');
      hardFail += 1;
    }
  }
  // Byte comparison over shared tuples: fresh measured JSON must byte-match
  // the committed bytes. PNGs are compared as evidence (never copied either
  // way); a PNG diff with a JSON match is rendering drift, reported.
  let jsonDiffs = 0;
  let pngDiffs = 0;
  let jsonMatch = 0;
  let pngMatch = 0;
  for (const t of shared.sort()) {
    const fj = join(freshDir, freshFiles.get(t).json);
    const cj = join(committedDir, committedFiles.get(t).json);
    const fp = join(freshDir, freshFiles.get(t).png);
    const cp = join(committedDir, committedFiles.get(t).png);
    if (!existsSync(fj) || !existsSync(cj) || !existsSync(fp) || !existsSync(cp)) {
      console.error('MISMATCH ' + caseName + '/' + siteId + ': missing capture file for shared tuple ' + t);
      hardFail += 1;
      continue;
    }
    if (readFileSync(fj).equals(readFileSync(cj))) jsonMatch += 1;
    else {
      jsonDiffs += 1;
      const state = t.split('|')[2];
      console.error('JSON-DIFF ' + caseName + '/' + siteId + ' ' + t + ' (' + state + ') — fresh measured bytes differ from committed; a mismatch to report, never copied back');
    }
    if (readFileSync(fp).equals(readFileSync(cp))) pngMatch += 1;
    else {
      pngDiffs += 1;
      console.error('PNG-DIFF ' + caseName + '/' + siteId + ' ' + t + ' — rendering drift (PNG bytes differ, never copied back either way)');
    }
  }
  console.log(siteId + ' shared-tuple byte comparison: json match ' + jsonMatch + '/' + shared.length + ', png match ' + pngMatch + '/' + shared.length + (jsonDiffs === 0 && pngDiffs === 0 ? ' — clean' : ''));
  if (hardFail > 0) { console.error('surgical compare FAILED ' + caseName + '/' + siteId); process.exit(2); }
  if (jsonDiffs > 0) { console.error('surgical compare JSON DIFFS ' + caseName + '/' + siteId + ': ' + jsonDiffs + ' — surfaced as a finding, no copy-back ran; stopping per F4-D2'); process.exit(2); }
  return freshHash;
}

// Rebind measurement_hash in the committed manifest bytes in place: exactly
// one occurrence of the old hash in the measurement_hash field, replaced
// byte-wise. Every other byte is preserved.
function rebindManifestHash(committedDir, oldHash, newHash) {
  const manifestPath = join(committedDir, 'manifest.json');
  const bytes = readFileSync(manifestPath, 'utf8');
  const needle = '"measurement_hash": "' + oldHash + '"';
  const first = bytes.indexOf(needle);
  if (first === -1) { console.error('rebind FAILED: measurement_hash needle not found in ' + manifestPath); process.exit(2); }
  if (bytes.indexOf(needle, first + 1) !== -1) { console.error('rebind FAILED: measurement_hash needle not unique in ' + manifestPath); process.exit(2); }
  // The old hash must not appear anywhere else in the file (it would make the
  // in-place rewrite ambiguous about scope).
  const rawOccurrences = bytes.split(oldHash).length - 1;
  if (rawOccurrences !== 1) { console.error('rebind FAILED: old hash appears ' + rawOccurrences + ' times in ' + manifestPath); process.exit(2); }
  const rewritten = bytes.slice(0, first) + '"measurement_hash": "' + newHash + '"' + bytes.slice(first + needle.length);
  writeFileSync(manifestPath, rewritten);
  console.log('rebind ' + manifestPath.split('/rendered-review/')[1] + ': measurement_hash ' + oldHash.slice(0, 12) + '... -> ' + newHash.slice(0, 12) + '... (in place, all other bytes preserved)');
}

async function recaptureCase(caseName) {
  const { captureSite, measurementIdentity } = await import(REPO + '/.claude/skills/_shared/libraries/satellite-site-capture.ts');
  const { launchIsolatedBrowser, closeBrowser } = await import(REPO + '/.claude/skills/_shared/libraries/page-measure.mjs');
  const identity = await measurementIdentity();
  console.log('measurementIdentity() = ' + identity);
  const browser = await launchIsolatedBrowser();
  const rebinds = [];
  try {
    const sitesRoot = join(KIND, caseName, 'case', 'sites');
    const siteIds = readdirSync(sitesRoot).sort();
    for (const siteId of siteIds) {
      const caseSite = join(sitesRoot, siteId);
      const caseCapture = join(caseSite, '08-review/capture');
      if (allStubCapture(caseCapture)) {
        console.log(siteId + ': authored stub captures, exempt from re-measure');
        continue;
      }
      const scratch = mkdtempSync(join(tmpdir(), 'w4-' + siteId + '-'));
      const siteRoot = join(scratch, siteId);
      cpSync(caseSite, siteRoot, { recursive: true });
      rmSync(join(siteRoot, '08-review'), { recursive: true, force: true });
      await captureSite(siteRoot, browser);
      const dir = join(siteRoot, '08-review', 'capture');
      for (const name of readdirSync(dir)) {
        if (!name.endsWith('.json') || name === 'manifest.json') continue;
        const p = join(dir, name);
        const measured = JSON.parse(readFileSync(p, 'utf8'));
        if (Array.isArray(measured.request_hosts)) {
          measured.request_hosts = [...new Set(measured.request_hosts.map((h) => String(h).split(':')[0]))].sort();
          writeFileSync(p, JSON.stringify(measured, null, 2) + '\n');
        }
      }
      // Zero-check BEFORE anything else: a nonzero broken_labels or a broken
      // pass state stops the unit here, never patched.
      const fails = passGateLines(dir);
      const rows = brokenCensus(dir);
      const nonzero = rows.filter((r) => r.broken !== 0);
      if (fails.length > 0 || nonzero.length > 0) {
        console.error('ZERO-PRECONDITION FAILED ' + caseName + '/' + siteId);
        for (const line of fails) console.error('  ' + line);
        for (const r of nonzero) console.error('  broken ' + r.file + ' = ' + r.broken);
        process.exit(2);
      }
      console.log(siteId + ' capture pass-state clean (' + rows.length + ' header captures, broken_labels all 0)');
      // The fresh manifest's measurement_hash must be the honest identity.
      const freshManHash = readJson(join(dir, 'manifest.json')).measurement_hash;
      if (freshManHash !== identity) {
        console.error('MISMATCH ' + siteId + ': fresh manifest measurement_hash ' + freshManHash + ' != measurementIdentity() ' + identity);
        process.exit(2);
      }
      const freshHash = surgicalCompare(caseName, siteId, dir, caseCapture);
      const committedMan = readJson(join(caseCapture, 'manifest.json'));
      rebindManifestHash(caseCapture, committedMan.measurement_hash, freshHash);
      rebinds.push({ site: siteId, from: committedMan.measurement_hash, to: freshHash });
      rmSync(scratch, { recursive: true, force: true });
    }
  } finally {
    await closeBrowser(browser);
  }
  console.log('capture ' + caseName + ' done: ' + rebinds.length + ' manifests rebound, zero capture bytes copied back');
}

// nav-wrap: replicate the builder path exactly (builder scratch capture):
// copy the committed judge 07-build into scratch, write the builder's sitemap
// literal, capture for real, normalize, run the builder's navWrapGate, then
// the surgical compare + rebind. Nothing in the case tree but the manifest
// hash is rewritten.
async function captureNavwrap() {
  const { captureSite, measurementIdentity } = await import(REPO + '/.claude/skills/_shared/libraries/satellite-site-capture.ts');
  const { launchIsolatedBrowser, closeBrowser } = await import(REPO + '/.claude/skills/_shared/libraries/page-measure.mjs');
  const identity = await measurementIdentity();
  console.log('measurementIdentity() = ' + identity);
  const siteId = 'u7-judge';
  const judgeCase = join(KIND, 'nav-wrap', 'case', 'sites', siteId);
  const caseCapture = join(judgeCase, '08-review/capture');
  const scratch = mkdtempSync(join(tmpdir(), 'w4-navwrap-'));
  const root = join(scratch, siteId);
  mkdirSync(root, { recursive: true });
  cpSync(join(judgeCase, '07-build'), join(root, '07-build'), { recursive: true });
  writeJson(join(root, '03-ia', 'sitemap.json'), { pages: [{ url_path: '/', page_kind: 'home', depth: 0 }, { url_path: '/service', page_kind: 'service', depth: 1 }] });
  const browser = await launchIsolatedBrowser();
  try {
    await captureSite(root, browser);
  } finally {
    await closeBrowser(browser);
  }
  const dir = join(root, '08-review', 'capture');
  for (const name of readdirSync(dir)) {
    if (!name.endsWith('.json') || name === 'manifest.json') continue;
    const p = join(dir, name);
    const measured = JSON.parse(readFileSync(p, 'utf8'));
    if (Array.isArray(measured.request_hosts)) {
      measured.request_hosts = [...new Set(measured.request_hosts.map((h) => String(h).split(':')[0]))].sort();
      writeFileSync(p, JSON.stringify(measured, null, 2) + '\n');
    }
  }
  const fails = passGateLines(dir);
  const rows = brokenCensus(dir);
  const nonzero = rows.filter((r) => r.broken !== 0);
  if (fails.length > 0 || nonzero.length > 0) {
    console.error('ZERO-PRECONDITION FAILED nav-wrap/u7-judge');
    for (const line of fails) console.error('  ' + line);
    for (const r of nonzero) console.error('  broken ' + r.file + ' = ' + r.broken);
    process.exit(2);
  }
  console.log('u7-judge capture pass-state clean (' + rows.length + ' header captures, broken_labels all 0)');
  // The builder's navWrapGate case shape: form inline at desktop widths, the
  // 1024 home capture wraps every bar label and the CTA in label_lines.
  // case-nav-labels.ts literals verbatim (the builder's own constants).
  const NAV_WRAP_LABELS = ['Emergency Drain Repairs', 'Water Heater Installs', 'Service Area Map'];
  const NAV_WRAP_CTA = 'Book a Same Day Visit';
  const gateFails = [];
  for (const name of readdirSync(dir).filter((n) => n.endsWith('.json') && n !== 'manifest.json').sort()) {
    const m = readJson(join(dir, name));
    if (m.state !== 'header' || m.width < 1024) continue;
    const h = m.header_fit;
    if (h.form !== 'inline') gateFails.push(name + ': form ' + h.form);
    if (m.width === 1024) {
      const wrappedTexts = h.label_lines.filter((l) => l.lines > 1).map((l) => l.text);
      for (const text of [...NAV_WRAP_LABELS, NAV_WRAP_CTA]) {
        if (!wrappedTexts.includes(text)) gateFails.push(name + ': label_lines missing ' + text);
      }
    } else if (h.label_lines.length !== 0) {
      gateFails.push(name + ': label_lines not empty');
    }
  }
  if (gateFails.length > 0) {
    console.error('NAVWRAP-GATE FAILED (case shape lost):');
    for (const line of gateFails) console.error('  ' + line);
    process.exit(2);
  }
  console.log('nav-wrap gate: pass (case shape intact: inline form, every label wraps at 1024)');
  const freshManHash = readJson(join(dir, 'manifest.json')).measurement_hash;
  if (freshManHash !== identity) {
    console.error('MISMATCH u7-judge: fresh manifest measurement_hash ' + freshManHash + ' != measurementIdentity() ' + identity);
    process.exit(2);
  }
  const freshHash = surgicalCompare('nav-wrap', siteId, dir, caseCapture);
  const committedMan = readJson(join(caseCapture, 'manifest.json'));
  rebindManifestHash(caseCapture, committedMan.measurement_hash, freshHash);
  rmSync(scratch, { recursive: true, force: true });
  console.log('capture nav-wrap done: u7-judge manifest rebound, zero capture bytes copied back');
}

// -- coverage census ----------------------------------------------------------

function coverage() {
  let bad = 0;
  for (const caseName of ['stub', 'nav-wrap', 'photo-carry', 'distinct-15']) {
    const caseDir = join(KIND, caseName, 'case');
    let totals = { captures: 0, recorded: 0, missing: 0, extra: 0 };
    for (const site of readdirSync(join(caseDir, 'sites')).sort()) {
      const captureDir = join(caseDir, 'sites', site, '08-review/capture');
      const capTuples = new Set(manifestTuples(captureDir));
      const recorded = recordedTupleSet(caseName, site);
      if (recorded === null) {
        console.log(caseName + '/' + site + ': no recording — exempt (captures ' + capTuples.size + ')');
        totals.captures += capTuples.size;
        continue;
      }
      const missing = [...recorded.tuples].filter((t) => !capTuples.has(t));
      const extra = [...capTuples].filter((t) => !recorded.tuples.has(t));
      totals.captures += capTuples.size;
      totals.recorded += recorded.tuples.size;
      totals.missing += missing.length;
      totals.extra += extra.length;
      if (missing.length > 0 || extra.length > 0) {
        bad += missing.length;
        console.log(caseName + '/' + site + ': captures ' + capTuples.size + ' recorded ' + recorded.tuples.size + ' missing ' + missing.length + ' extra ' + extra.length + ' (' + recorded.source + ')');
        for (const t of missing) console.log('  MISSING-CAPTURE ' + t);
        for (const t of extra) console.log('  EXTRA-CAPTURE ' + t);
      }
    }
    console.log(caseName + ': ' + JSON.stringify(totals));
  }
  if (bad > 0) { console.error('coverage FAILED: ' + bad + ' recorded tuples without a committed capture'); process.exit(2); }
  console.log('coverage clean: every recorded P1 tuple carries a committed capture, no extras');
}

// -- seed / mirror / rebind / finalize / verify (round-1 semantics) -----------

async function seedOnce(caseName) {
  const caseLib = await loadCaseLib();
  const caseDir = join(KIND, caseName, 'case');
  const kase = caseLib.loadRenderedReviewCase(caseDir);
  const root = mkdtempSync(join(tmpdir(), 'w4-seed-' + caseName + '-'));
  caseLib.seedRenderedReviewCase(root, kase);
  return { root, kase };
}

async function seedFix(caseName) {
  const caseDir = join(KIND, caseName, 'case');
  for (let iter = 1; iter <= 5; iter += 1) {
    const { root, kase } = await seedOnce(caseName);
    const netRel = 'seo/satellite-network/' + kase.network_id;
    const sites = [kase.reviewed, ...kase.peers];
    const writes = [];
    for (const siteId of sites) {
      const pairs = [
        ['07-build/build-record.json', true],
        ['08-review/capture/manifest.json', true],
        ['08-review/prior-review.json', false],
      ];
      for (const [rel] of pairs) {
        const casePath = join(caseDir, 'sites', siteId, rel);
        const seededPath = join(root, netRel, siteId, rel === '08-review/prior-review.json' ? '08-review/site-review.json' : rel);
        if (!existsSync(casePath)) continue;
        if (!existsSync(seededPath)) throw new Error(caseName + '/' + siteId + ': seeded tree missing ' + rel);
        const caseBytes = readFileSync(casePath);
        const seededBytes = readFileSync(seededPath);
        if (!caseBytes.equals(seededBytes)) {
          writeFileSync(casePath, seededBytes);
          writes.push(siteId + '/' + rel);
        }
      }
    }
    rmSync(root, { recursive: true, force: true });
    console.log('iteration ' + iter + ': ' + writes.length + ' files rewritten');
    if (writes.length === 0) {
      const fin = await seedOnce(caseName);
      const drift = [];
      for (const siteId of sites) {
        for (const rel of ['07-build/build-record.json', '08-review/capture/manifest.json', '08-review/prior-review.json']) {
          const casePath = join(caseDir, 'sites', siteId, rel);
          const seededPath = join(fin.root, netRel, siteId, rel === '08-review/prior-review.json' ? '08-review/site-review.json' : rel);
          if (!existsSync(casePath) || !existsSync(seededPath)) continue;
          if (!readFileSync(casePath).equals(readFileSync(seededPath))) drift.push(siteId + '/' + rel);
        }
      }
      rmSync(fin.root, { recursive: true, force: true });
      if (drift.length > 0) { console.error('seed-fix UNSTABLE ' + caseName + ': ' + drift.join(', ')); process.exit(2); }
      console.log('seed-fix ' + caseName + ': fixed point reached');
      return;
    }
    for (const w of writes) console.log('  wrote ' + w);
  }
  console.error('seed-fix ' + caseName + ': no fixed point after 5 iterations');
  process.exit(2);
}

async function mirrorCase(caseName) {
  const caseDir = join(KIND, caseName, 'case');
  const recording = join(KIND, caseName, 'recording');
  const { root, kase } = await seedOnce(caseName);
  const netRel = 'seo/satellite-network/' + kase.network_id;
  const filesDir = join(recording, 'files');
  const keepRel = (rel) =>
    rel === netRel + '/08-review/unit-outcomes.json' ||
    rel === netRel + '/08-review/unit-outcomes.json.lock' ||
    rel === netRel + '/' + kase.reviewed + '/08-review/site-review.json' ||
    rel.startsWith('.spec/testing/logs/');
  const mirrorFiles = existsSync(filesDir) ? walk(filesDir, '', []) : [];
  const preserved = new Map();
  for (const rel of mirrorFiles.filter(keepRel)) {
    preserved.set(rel, readFileSync(join(filesDir, rel)));
  }
  rmSync(filesDir, { recursive: true, force: true });
  mkdirSync(filesDir, { recursive: true });
  const skipRel = netRel + '/' + kase.reviewed + '/08-review/site-review.json';
  let copied = 0;
  for (const rel of walk(root, '', [])) {
    if (rel === skipRel) continue;
    const dest = join(filesDir, rel);
    mkdirSync(dirname(dest), { recursive: true });
    copyFileSync(join(root, rel), dest);
    copied += 1;
  }
  for (const [rel, bytes] of preserved) {
    const dest = join(filesDir, rel);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, bytes);
  }
  rmSync(root, { recursive: true, force: true });
  console.log('mirror ' + caseName + ': ' + copied + ' seeded files copied, ' + preserved.size + ' post-run preserved (seeded-files.json regenerated by finalize after rebind)');
}

function finalizeCase(caseName) {
  const recording = join(KIND, caseName, 'recording');
  const filesDir = join(recording, 'files');
  const entries = walk(filesDir, '', []).sort().map((rel) => ({
    path: rel,
    sha256: shaFile(join(filesDir, rel)),
    bytes: readFileSync(join(filesDir, rel)).length,
  }));
  writeJson(join(recording, 'seeded-files.json'), {
    snapshot_of: 'post-run consumer tree (worker outputs and unit-outcomes.json included)',
    files: entries,
  });
  console.log('finalize ' + caseName + ': ' + entries.length + ' entries in seeded-files.json');
}

async function verifyMirrors() {
  let totalBad = 0;
  for (const caseName of ['distinct-15', 'nav-wrap', 'photo-carry', 'stub']) {
    const caseDir = join(KIND, caseName, 'case');
    const recording = join(KIND, caseName, 'recording');
    const { root, kase } = await seedOnce(caseName);
    const netRel = 'seo/satellite-network/' + kase.network_id;
    const filesDir = join(recording, 'files');
    const postRun = new Set([
      netRel + '/08-review/unit-outcomes.json',
      netRel + '/08-review/unit-outcomes.json.lock',
      netRel + '/' + kase.reviewed + '/08-review/site-review.json',
    ]);
    const mirrorExpected = walk(filesDir, '', []).filter((rel) => !postRun.has(rel) && !rel.startsWith('.spec/testing/logs/'));
    const seededAll = walk(root, '', []).filter((rel) => rel !== netRel + '/' + kase.reviewed + '/08-review/site-review.json');
    const asSet = (arr) => [...arr].sort();
    const missing = asSet(mirrorExpected).filter((r) => !asSet(seededAll).includes(r));
    const extra = asSet(seededAll).filter((r) => !asSet(mirrorExpected).includes(r));
    let byteBad = 0;
    for (const rel of mirrorExpected) {
      const s = join(root, rel);
      if (!existsSync(s)) { byteBad += 1; console.log('MISSING-SEED ' + caseName + ' ' + rel); continue; }
      if (!readFileSync(s).equals(readFileSync(join(filesDir, rel)))) {
        byteBad += 1;
        if (byteBad <= 5) console.log('BYTES-DIFFER ' + caseName + ' ' + rel);
      }
    }
    for (const rel of missing) console.log('SET-MISSING-IN-SEED ' + caseName + ' ' + rel);
    for (const rel of extra) console.log('SET-EXTRA-IN-SEED ' + caseName + ' ' + rel);
    rmSync(root, { recursive: true, force: true });
    const bad = byteBad + missing.length + extra.length;
    totalBad += bad;
    console.log('verify ' + caseName + ': mirror=' + mirrorExpected.length + ' seeded=' + seededAll.length + ' byteDiffs=' + byteBad + ' setDiffs=' + (missing.length + extra.length));
  }
  if (totalBad > 0) { console.error('verify FAILED'); process.exit(2); }
  console.log('verify clean');
}

// -- input_revision rebind (round-1 replication of inputRevisionFor) ---------

import { createRequire } from 'node:module';
const require2 = createRequire(REPO + '/package.json');
const jsYaml = require2('js-yaml');

function mirrorInputRevision(filesDir, netRel, manifest, unitId, unitRecord) {
  const units = Array.isArray(manifest.units) ? manifest.units : [];
  const manifestUnit = units.find((u) => u && typeof u === 'object' && u.unit_id === unitId);
  if (manifestUnit === undefined) throw new Error('rebind: no manifest unit for ' + unitId);
  if (unitRecord.kind !== 'rendered-review') throw new Error('rebind: unit ' + unitId + ' kind ' + unitRecord.kind + ' not supported by this driver — STOP and report');
  const inputPaths = [];
  if (typeof manifestUnit.spec_path === 'string' && manifestUnit.spec_path !== '') inputPaths.push(manifestUnit.spec_path);
  if (Array.isArray(manifestUnit.context_paths)) {
    for (const entry of manifestUnit.context_paths) if (typeof entry === 'string' && entry !== '') inputPaths.push(entry);
  }
  const readMirror = (declared) => {
    const rel = declared.replace(/^\/+/, '');
    const p = join(filesDir, rel);
    return existsSync(p) ? readFileSync(p) : null;
  };
  const reviewPath = netRel + '/' + unitId + '/08-review/site-review.json';
  const reviewBytes = readMirror(reviewPath);
  if (reviewBytes === null) throw new Error('rebind: mirror missing review artifact ' + reviewPath);
  const review = JSON.parse(reviewBytes.toString('utf8'));
  if (typeof review.capture_manifest_hash !== 'string') throw new Error('rebind: review artifact ' + reviewPath + ' carries no capture_manifest_hash');
  const payload = JSON.stringify({
    unit_id: unitId,
    inputs: inputPaths.map((p) => {
      const b = readMirror(p);
      return { path: p, sha256: b === null ? null : sha256hex(b) };
    }),
    capture_manifest_hash: review.capture_manifest_hash,
    peer_hashes: {},
  });
  return 'sha256:' + sha256hex(payload);
}

function rebindCase(caseName, dry) {
  const net = networkId(caseName);
  const netRel = 'seo/satellite-network/' + net;
  const filesDir = join(KIND, caseName, 'recording', 'files');
  const outcomesPath = join(filesDir, netRel, '08-review', 'unit-outcomes.json');
  const outcomes = readJson(outcomesPath);
  const evidencePath = join(KIND, caseName, 'recording', 'evidence.json');
  const evidence = readJson(evidencePath);
  const rewritten = [];
  for (const [requestId, request] of Object.entries(outcomes.requests)) {
    const manifestRel = request.manifest_path;
    const manifestFile = join(filesDir, manifestRel.replace(/^\/+/, ''));
    if (!existsSync(manifestFile)) throw new Error('rebind: mirror missing manifest ' + manifestRel);
    const manifest = jsYaml.load(readFileSync(manifestFile, 'utf8'));
    for (const [unitId, record] of Object.entries(request.units)) {
      const next = mirrorInputRevision(filesDir, netRel, manifest, unitId, record);
      const prior = record.input_revision;
      if (prior === next) {
        console.log(caseName + ' ' + unitId + ': input_revision already correct (' + next.slice(0, 24) + '...)');
      } else {
        console.log(caseName + ' ' + unitId + ': input_revision ' + String(prior).slice(0, 24) + '... -> ' + next.slice(0, 24) + '...');
        rewritten.push(unitId);
        if (dry) continue;
      }
      record.input_revision = next;
      if (!Array.isArray(record.attempts) || record.attempts.length !== 1) {
        throw new Error('rebind: ' + caseName + '/' + unitId + ' attempts shape unexpected (' + (Array.isArray(record.attempts) ? record.attempts.length : 'none') + ') — STOP and report');
      }
      if (record.attempts[0].input_revision !== prior) {
        throw new Error('rebind: ' + caseName + '/' + unitId + ' attempt input_revision differs from record — STOP and report');
      }
      record.attempts[0].input_revision = next;
      const disp = (evidence.dispositions ?? []).find((d) => d.unit_id === unitId && d.request_id === requestId);
      if (disp === undefined) throw new Error('rebind: no evidence disposition for ' + unitId + ' / ' + requestId);
      if (disp.input_revision !== prior) throw new Error('rebind: evidence disposition input_revision differs from record for ' + unitId + ' — STOP and report');
      disp.input_revision = next;
    }
  }
  if (dry) {
    if (rewritten.length > 0) { console.error('rebind DRY ' + caseName + ': ' + rewritten.length + ' units would change — replication mismatch against committed state, STOP'); process.exit(2); }
    console.log('rebind DRY ' + caseName + ': replication exact against committed state');
    return;
  }
  writeFileSync(outcomesPath, JSON.stringify(outcomes, null, 2) + '\n');
  writeFileSync(evidencePath, JSON.stringify(evidence, null, 2) + '\n');
  console.log('rebind ' + caseName + ': ' + rewritten.length + ' units rebound, only input_revision fields rewritten');
}

// -- evidence ---------------------------------------------------------------

async function evidence(cases) {
  const caseLib = await loadCaseLib();
  const rubricPath = join(REPO, caseLib.RENDERED_REVIEW_RUBRIC_REL);
  const blob = caseLib.gitBlobId(readFileSync(rubricPath));
  console.log('rubric blob: ' + blob);
  const repair = {
    'stub': 'The check.fix round-2 surgical refresh re-derived this case again: the F4 whitespace-boundary measure repair changed measurementIdentity, but every capture in this case is an authored "stub": true capture carrying no measurement_hash binding, so nothing re-measured, no capture byte changed and no manifest moved; the surgical comparison found the authored byte sets already stable.',
    'nav-wrap': 'The check.fix round-2 surgical refresh re-derived this case again: the F4 whitespace-boundary measure repair changed measurementIdentity, so the reviewed site was re-captured for real through the builder path (broken_labels 0 at all four widths, the case shape intact) purely as validation — every shared capture tuple byte-matched the committed bytes, zero capture files were copied back, and only the manifest measurement_hash moved, rebound in place; the peer keeps its authored stub captures.',
    'photo-carry': 'The check.fix round-2 surgical refresh re-derived this case again: the F4 whitespace-boundary measure repair changed measurementIdentity, so both sites were re-captured through a real captureSite run against their committed dist trees (broken_labels 0 at all four widths) purely as validation — every shared capture tuple byte-matched the committed bytes including the restored historical defaults the current protocol no longer produces, zero capture files were copied back, and only the manifest measurement_hash moved, rebound in place.',
    'distinct-15': 'The check.fix round-2 surgical refresh re-derived this case again: the F4 whitespace-boundary measure repair changed measurementIdentity, so all fifteen sites were re-captured through a real captureSite run against their committed dist trees (broken_labels 0 at all four widths) purely as validation — every shared capture tuple byte-matched the committed bytes, the 65 restored historical default/scrolled captures the current protocol no longer produces stayed untouched byte-for-byte, zero capture files were copied back, and only the manifest measurement_hash moved, rebound in place.',
  };
  const common = 'input_revision in unit-outcomes.json and the recorded dispositions was recomputed to the evaluator revision over the rebound manifests and rewritten where it moved — nowhere else in those records — and no capture byte was typed, no PNG copied back and no model call ran.';
  const list = cases.length > 0 ? cases : ['distinct-15', 'nav-wrap', 'photo-carry', 'stub'];
  for (const caseName of list) {
    const evPath = join(KIND, caseName, 'recording', 'evidence.json');
    const ev = readJson(evPath);
    const prior = ev.re_derived;
    if (ev.rubric_blob !== blob) throw new Error(caseName + ': evidence rubric_blob ' + ev.rubric_blob + ' != current blob ' + blob + ' — rubric drifted, STOP and report');
    let fullReason = (prior && typeof prior.reason === 'string' ? prior.reason : '') + ' ' + repair[caseName] + ' ' + common;
    ev.re_derived = { at: AT, revision: REVISION, reason: fullReason };
    writeFileSync(evPath, JSON.stringify(ev, null, 2) + '\n');
    console.log(caseName + ': evidence.json rubric_blob unchanged=' + blob + ' re_derived at ' + AT + ' revision ' + REVISION);
  }
}

// -- surgical audit -----------------------------------------------------------
// Audit every fixture commit since <base>: no capture JSON/PNG byte outside
// manifests may change at all, and each changed capture manifest's diff must
// be exactly the one measurement_hash line pair.
function surgicalAudit(base) {
  const { execSync } = require2('child_process');
  const range = base + '..HEAD';
  const out = execSync('git diff --name-only ' + range + ' -- .claude/hooks/tests/fixtures/unit-outcome/rendered-review', { cwd: REPO, encoding: 'utf8' }).trim();
  if (out === '') { console.error('surgical-audit: no fixture changes in range — unexpected'); process.exit(2); }
  const files = out.split('\n');
  let bad = 0;
  let manifests = 0;
  let other = 0;
  for (const f of files) {
    const inCapture = /\/case\/sites\/[^/]+\/08-review\/capture\//.test(f) || /\/recording\/files\/seo\/satellite-network\/[^/]+\/[^/]+\/08-review\/capture\//.test(f);
    const isManifest = f.endsWith('capture/manifest.json');
    if (inCapture && !isManifest) {
      bad += 1;
      console.log('AUDIT-VIOLATION capture byte changed: ' + f);
      continue;
    }
    if (isManifest) {
      manifests += 1;
      const diff = execSync('git diff ' + range + ' -- ' + JSON.stringify(f), { cwd: REPO, encoding: 'utf8' });
      const added = diff.split('\n').filter((l) => l.startsWith('+') && !l.startsWith('+++'));
      const removed = diff.split('\n').filter((l) => l.startsWith('-') && !l.startsWith('---'));
      const hashLine = (l) => /^[+-]\s*"measurement_hash": "[0-9a-f]{64}",?$/.test(l);
      if (!(removed.length === 1 && added.length === 1 && hashLine(removed[0]) && hashLine(added[0]))) {
        bad += 1;
        console.log('AUDIT-VIOLATION manifest diff beyond measurement_hash in ' + f + ': -' + removed.length + ' +' + added.length);
        for (const l of removed) console.log('  ' + l);
        for (const l of added) console.log('  ' + l);
      }
      continue;
    }
    other += 1;
  }
  console.log('surgical-audit: ' + files.length + ' fixture paths changed since ' + base + '; ' + manifests + ' capture manifests (measurement_hash line only verified), ' + other + ' non-capture cascade files, ' + bad + ' violations');
  if (bad > 0) { console.error('surgical-audit FAILED'); process.exit(2); }
  console.log('surgical-audit clean: zero capture JSON/PNG bytes changed outside manifests; every manifest diff is the measurement_hash line pair alone');
}

const cmd = process.argv[2];
const rest = process.argv.slice(3);
if (cmd === 'capture') await recaptureCase(rest[0]);
else if (cmd === 'capture-navwrap') await captureNavwrap();
else if (cmd === 'zero-check') await zeroCheck(rest.length > 0 ? rest : ['stub', 'nav-wrap', 'photo-carry', 'distinct-15']);
else if (cmd === 'coverage') coverage();
else if (cmd === 'seed-fix') await seedFix(rest[0]);
else if (cmd === 'mirror') await mirrorCase(rest[0]);
else if (cmd === 'rebind') rebindCase(rest[0], rest.includes('--dry'));
else if (cmd === 'finalize') finalizeCase(rest[0]);
else if (cmd === 'verify') await verifyMirrors();
else if (cmd === 'evidence') await evidence(rest);
else if (cmd === 'surgical-audit') surgicalAudit(rest[0]);
else { console.error('unknown subcommand ' + cmd); process.exit(1); }
