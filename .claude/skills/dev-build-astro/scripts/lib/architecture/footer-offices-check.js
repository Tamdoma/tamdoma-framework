const fs = require('fs');
const path = require('path');
const { parse } = require('node-html-parser');
const { walkFilesCached: walkFiles } = require('../walk-files.js');

// Check 31: recorded office addresses in built <footer> (BLOCKING)
//
// Every recorded office Address under the resolved business lane must appear
// verbatim (whitespace-collapsed) in at least one built page's first <footer>
// element. The lane resolves by walking ancestors of the project root in
// canonical order — .spec/shared/business/, .spec/test/business/, then
// .spec/blueprints/*/business/ — and each miss names the office id as its own
// violation.

function isDirectory(candidate) {
  try {
    return fs.statSync(candidate).isDirectory();
  } catch {
    return false;
  }
}

// First existing blueprint business lane at one ancestor level, sorted so the
// pick is deterministic.
function blueprintBusiness(root) {
  const blueprintsDir = path.join(root, '.spec', 'blueprints');
  if (!isDirectory(blueprintsDir)) return null;
  for (const name of fs.readdirSync(blueprintsDir).sort()) {
    const candidate = path.join(blueprintsDir, name, 'business');
    if (isDirectory(candidate)) return candidate;
  }
  return null;
}

function resolveBusinessLane(projectPath) {
  let dir = path.resolve(projectPath);
  for (;;) {
    const candidates = [
      path.join(dir, '.spec', 'shared', 'business'),
      path.join(dir, '.spec', 'test', 'business'),
    ];
    for (const candidate of candidates) {
      if (isDirectory(candidate)) return candidate;
    }
    const blueprint = blueprintBusiness(dir);
    if (blueprint !== null) return blueprint;
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

// `- Address: <value> (source: ...)` under `## Facts` -> the recorded value,
// source note stripped and whitespace collapsed. null when absent.
function recordedAddress(infoPath) {
  if (!fs.existsSync(infoPath)) return null;
  let inFacts = false;
  for (const line of fs.readFileSync(infoPath, 'utf8').split('\n')) {
    if (/^##\s+Facts/.test(line)) {
      inFacts = true;
      continue;
    }
    if (inFacts && /^##\s/.test(line)) break;
    if (!inFacts) continue;
    const match = /^-\s+Address\s*:\s*(.+)$/.exec(line.trim());
    if (match === null) continue;
    const value = match[1].replace(/\s*\(source:[^)]*\)\s*$/, '').replace(/\s+/g, ' ').trim();
    return value === '' ? null : value;
  }
  return null;
}

function recordedOffices(lane) {
  const locationsDir = path.join(lane, 'locations');
  if (!isDirectory(locationsDir)) return null;
  const offices = [];
  for (const name of fs.readdirSync(locationsDir).sort()) {
    if (!isDirectory(path.join(locationsDir, name))) continue;
    const address = recordedAddress(path.join(locationsDir, name, 'info.md'));
    if (address !== null) offices.push({ id: name, address });
  }
  return offices;
}

function checkFooterOffices(projectPath, distRoot) {
  const lane = resolveBusinessLane(projectPath);
  if (lane === null) return null;
  const offices = recordedOffices(lane);
  if (offices === null) return null;
  if (offices.length === 0) {
    return { ok: true, message: 'no recorded office addresses', files: [] };
  }

  const htmlFiles = walkFiles(distRoot, '.html').sort();
  const firstPage = htmlFiles.length === 0
    ? '-'
    : path.relative(distRoot, htmlFiles[0]).split(path.sep).join('/');
  const footers = [];
  for (const htmlPath of htmlFiles) {
    const footer = parse(fs.readFileSync(htmlPath, 'utf8')).querySelector('footer');
    if (footer !== null) footers.push(footer.textContent.replace(/\s+/g, ' ').trim());
  }

  const files = [];
  for (const office of offices) {
    if (footers.some((text) => text.includes(office.address))) continue;
    files.push({
      file: firstPage,
      office: office.id,
      detail: `recorded address not found in built <footer>: ${office.address}`,
    });
  }

  const ok = files.length === 0;
  return {
    ok,
    files,
    message: ok
      ? 'Recorded office addresses render in built <footer>'
      : `${files.length} recorded office address(es) missing from built <footer>`,
  };
}

module.exports = { checkFooterOffices };
