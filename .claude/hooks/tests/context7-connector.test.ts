import * as fs from 'fs';
import * as path from 'path';
import { chmod, mkdir, writeFile } from 'fs/promises';
import { test, expect } from 'bun:test';
const REPO_ROOT = path.resolve(__dirname, '../../..');
const CONTEXT7_MD = path.join(REPO_ROOT, '.claude/skills/_shared/subroutines/connectors/context7.md');
const FIXTURES_ROOT = path.join(__dirname, 'fixtures', 'context7-connector');
const NL = String.fromCharCode(10);
const TICK = String.fromCharCode(96);
const STUB_LINES = [
"#!/usr/bin/env bun",
"import fs from 'fs';",
"import path from 'path';",
"const scenarioDir = process.env.CONTEXT7_STUB_SCENARIO_DIR;",
"const tmpDir = process.env.CONTEXT7_STUB_TMP_DIR;",
"if (!scenarioDir || !tmpDir) { console.error('stub: missing env'); process.exit(1); }",
"const args = process.argv.slice(2);",
"let url = '';",
"let dataEncodes = [];",
"let headers = [];",
"let outputFile = null;",
"let dumpHeaderFile = null;",
"let writeOut = null;",
"let failMode = false;",
"let useGet = false;",
"let i = 0;",
"while (i < args.length) {",
"const a = args[i];",
"if (a === '-G' || a === '--get') { useGet = true; i++; continue; }",
"if (a === '--data-urlencode') { dataEncodes.push(args[i+1]); i += 2; continue; }",
"if (a.indexOf('--data-urlencode=') === 0) { dataEncodes.push(a.slice(17)); i++; continue; }",
"if (a === '-H' || a === '--header') { headers.push(args[i+1]); i += 2; continue; }",
"if (a === '-o' || a === '--output') { outputFile = args[i+1]; i += 2; continue; }",
"if (a === '-D' || a === '--dump-header') { dumpHeaderFile = args[i+1]; i += 2; continue; }",
"if (a === '-w' || a === '--write-out') { writeOut = args[i+1]; i += 2; continue; }",
"if (a === '-f' || a === '--fail') { failMode = true; i++; continue; }",
"if (a === '-s' || a === '--silent' || a === '-S' || a === '--show-error' || a === '-L' || a === '--location') { i++; continue; }",
"if (/^-[sSfSLG]+$/.test(a)) {",
"if (a.indexOf('f') !== -1) { failMode = true; }",
"if (a.indexOf('G') !== -1) { useGet = true; }",
"i++; continue;",
"}",
"if (a === '--') { i++; continue; }",
"if (a.charAt(0) === '-' && a.length > 1) { i++; continue; }",
"if (!url) { url = a; }",
"i++;",
"}",
"if (!url) { console.error('stub: no URL'); process.exit(2); }",
"if (useGet && dataEncodes.length > 0) {",
"const parts = [];",
"for (const s of dataEncodes) {",
"const eq = s.indexOf('=');",
"if (eq === -1) { parts.push(encodeURIComponent(s)); }",
"else { const k = s.slice(0, eq); const v = s.slice(eq + 1); parts.push(k + '=' + encodeURIComponent(v)); }",
"}",
"const sep = url.indexOf('?') !== -1 ? '&' : '?';",
"url = url + sep + parts.join('&');",
"}",
"const logPath = path.join(tmpDir, 'requests.log');",
"const logLine = 'GET ' + url + ' | ' + headers.join(' || ');",
"fs.appendFileSync(logPath, logLine + String.fromCharCode(10));",
"const reqPath = path.join(scenarioDir, 'requests.json');",
"const reqs = JSON.parse(fs.readFileSync(reqPath, 'utf8'));",
"const statePath = path.join(tmpDir, 'stub-state.json');",
"let consumed = [];",
"try { consumed = JSON.parse(fs.readFileSync(statePath, 'utf8')); } catch (e) { consumed = []; }",
"let idx = -1;",
"for (let j = 0; j < reqs.length; j++) {",
"if (consumed.indexOf(j) !== -1) { continue; }",
"const m = reqs[j].match || '';",
"if (url.indexOf(m) !== -1) { idx = j; break; }",
"}",
"if (idx === -1) { console.error('stub: no match for ' + url); process.exit(1); }",
"consumed.push(idx);",
"fs.writeFileSync(statePath, JSON.stringify(consumed));",
"const entry = reqs[idx];",
"if (entry.netfail) { process.exit(6); }",
"const status = entry.status || 200;",
"const headersObj = entry.headers || {};",
"let body = '';",
"if (entry.bodyFile) { try { body = fs.readFileSync(path.join(scenarioDir, entry.bodyFile), 'utf8'); } catch (e) { body = ''; } }",
"if (dumpHeaderFile && dumpHeaderFile !== '-') {",
"let h = 'HTTP/1.1 ' + status + ' stub' + String.fromCharCode(10);",
"for (const k of Object.keys(headersObj)) { h = h + k + ': ' + headersObj[k] + String.fromCharCode(10); }",
"h = h + String.fromCharCode(10);",
"fs.writeFileSync(dumpHeaderFile, h);",
"}",
"function writeOutFmt(fmt, code) { return fmt.split('%{http_code}').join(String(code)); }",
"if (failMode && status >= 400) {",
"if (writeOut) { process.stdout.write(writeOutFmt(writeOut, status)); }",
"process.exit(22);",
"}",
"if (outputFile) { fs.writeFileSync(outputFile, body); }",
"else { process.stdout.write(body); }",
"if (writeOut) { process.stdout.write(writeOutFmt(writeOut, status)); }",
"process.exit(0);"
];
const STUB_SCRIPT = STUB_LINES.join(NL) + NL;
function extractBashBlock(md) {
const startMarker = TICK + TICK + TICK + 'bash';
const endMarker = TICK + TICK + TICK;
let count = 0;
let pos = 0;
while (true) {
const found = md.indexOf(startMarker, pos);
if (found === -1) { break; }
count = count + 1;
pos = found + startMarker.length;
}
expect(count).toBe(1);
const startIdx = md.indexOf(startMarker);
const nlAfter = md.indexOf(NL, startIdx + startMarker.length);
expect(nlAfter !== -1).toBe(true);
const contentStart = nlAfter + 1;
const endIdx = md.indexOf(endMarker, contentStart);
expect(endIdx !== -1).toBe(true);
return md.slice(contentStart, endIdx);
}
async function runConnector(scenario, env) {
const scenarioDir = path.join(FIXTURES_ROOT, scenario);
const tmpBase = path.join(REPO_ROOT, '.temp', 'context7-connector-tests');
const uniq = scenario + '-' + String(process.pid) + '-' + String(Date.now()) + '-' + Math.random().toString(36).slice(2);
const tmpDir = path.join(tmpBase, uniq);
const binDir = path.join(tmpDir, 'bin');
await mkdir(binDir, { recursive: true });
const md = fs.readFileSync(CONTEXT7_MD, 'utf8');
const block = extractBashBlock(md);
const scriptPath = path.join(tmpDir, 'connector.sh');
const withShebang = block.indexOf('#!') === 0 ? block : '#!/usr/bin/env bash' + NL + block;
await writeFile(scriptPath, withShebang);
await chmod(scriptPath, 0o755);
const stubPath = path.join(binDir, 'curl');
await writeFile(stubPath, STUB_SCRIPT);
await chmod(stubPath, 0o755);
await writeFile(path.join(tmpDir, 'stub-state.json'), '[]');
await writeFile(path.join(tmpDir, 'requests.log'), '');
const pathEnv = binDir + ':' + (process.env.PATH || '');
const spawnEnv = { ...process.env, ...env, PATH: pathEnv, CONTEXT7_STUB_SCENARIO_DIR: scenarioDir, CONTEXT7_STUB_TMP_DIR: tmpDir };
const proc = Bun.spawnSync(['bash', scriptPath], { cwd: REPO_ROOT, stdout: 'pipe', stderr: 'pipe', env: spawnEnv });
const stdout = proc.stdout.toString();
const stderr = proc.stderr.toString();
let log = '';
try { log = fs.readFileSync(path.join(tmpDir, 'requests.log'), 'utf8'); } catch (e) { log = ''; }
return { exitCode: proc.exitCode, stdout: stdout, stderr: stderr, log: log, tmpDir: tmpDir };
}
function parseEvidence(stdout) {
const trimmed = stdout.trim();
expect(trimmed.charAt(0)).toBe('{');
return JSON.parse(trimmed);
}
function logLines(log) {
return log.split(NL).filter(function (l) { return l.trim() !== ''; });
}
function countWarn(stderr) {
return stderr.split('WARN:').length - 1;
}
function expectFetchedAt(v) {
expect(typeof v).toBe('string');
expect(v.length).toBe(20);
expect(v.charAt(4)).toBe('-');
expect(v.charAt(7)).toBe('-');
expect(v.charAt(10)).toBe('T');
expect(v.charAt(19)).toBe('Z');
}
test('contract doc has exactly one bash block and no halt marker', function () {
const md = fs.readFileSync(CONTEXT7_MD, 'utf8');
expect(md).not.toContain('HALT');
const startMarker = TICK + TICK + TICK + 'bash';
let count = 0;
let pos = 0;
while (true) {
const found = md.indexOf(startMarker, pos);
if (found === -1) { break; }
count = count + 1;
pos = found + startMarker.length;
}
expect(count).toBe(1);
});
test('exact-version pins requested version', async function () {
const r = await runConnector('exact-version', { LIBRARY: 'astro', QUERY: 'routing', VERSION: '6.3.1' });
expect(r.exitCode).toBe(0);
expect(r.stdout + r.stderr).not.toContain('HALT');
const ev = parseEvidence(r.stdout);
expect(ev.source_id).toBe('/withastro/astro/astro_6.3.1');
expect(ev.evidence_version).toBe('astro_6.3.1');
expect(ev.requested_version).toBe('6.3.1');
expect(ev.source_url).toBe('https://context7.com/withastro/astro/astro_6.3.1');
expectFetchedAt(ev.fetched_at);
expect(ev.excerpt).toContain('routing');
expect(logLines(r.log).length).toBe(2);
expect(r.log).toContain('astro_6.3.1');
expect(r.stderr).not.toContain('WARN:');
expect(r.log).not.toContain('Bearer');
});
test('nearest-version falls back to highest below requested', async function () {
const r = await runConnector('nearest-version', { LIBRARY: 'astro', QUERY: 'routing', VERSION: '6.0.0' });
expect(r.exitCode).toBe(0);
expect(r.stdout + r.stderr).not.toContain('HALT');
const ev = parseEvidence(r.stdout);
expect(ev.evidence_version).toBe('astro_5.9.0');
expect(ev.requested_version).toBe('6.0.0');
expect(ev.source_id).toBe('/withastro/astro/astro_5.9.0');
expectFetchedAt(ev.fetched_at);
expect(r.log).toContain('astro_5.9.0');
});
test('primary-url extracts guide text without tags', async function () {
const src = 'https://docs.astro.build/en/guides/view-transitions/';
const r = await runConnector('primary-url', { LIBRARY: 'astro', QUERY: 'view-transitions', VERSION: 'latest', SOURCE_URL: src });
expect(r.exitCode).toBe(0);
expect(r.stdout + r.stderr).not.toContain('HALT');
const ev = parseEvidence(r.stdout);
expect(ev.source_id).toBe('primary');
expect(ev.source_url).toBe(src);
expect(ev.evidence_version).toBe('unversioned');
expect(ev.requested_version).toBe('latest');
expectFetchedAt(ev.fetched_at);
expect(ev.excerpt).toContain('smooth page navigation');
expect(ev.excerpt).toContain('ClientRouter');
expect(ev.excerpt).not.toContain('<p>');
expect(ev.excerpt).not.toContain('<html');
expect(ev.excerpt).not.toContain('<main');
expect(ev.excerpt).not.toContain('Site header banner');
expect(ev.excerpt).not.toContain('Footer links');
expect(ev.excerpt).not.toContain('tracker');
expect(r.log).toContain('docs.astro.build');
expect(logLines(r.log).length).toBe(2);
});
test('unversioned-no-source fetches without version suffix', async function () {
const r = await runConnector('unversioned-no-source', { LIBRARY: 'astro', QUERY: 'routing', VERSION: 'latest' });
expect(r.exitCode).toBe(0);
expect(r.stdout + r.stderr).not.toContain('HALT');
const ev = parseEvidence(r.stdout);
expect(ev.source_id).toBe('/withastro/docs');
expect(ev.evidence_version).toBe('unversioned');
expect(ev.requested_version).toBe('latest');
expect(ev.source_url).toBe('https://context7.com/withastro/docs');
expectFetchedAt(ev.fetched_at);
expect(r.log).toContain('%2Fwithastro%2Fdocs');
expect(logLines(r.log).length).toBe(2);
});
test('rate-limit retries once and returns evidence', async function () {
const r = await runConnector('rate-limit', { LIBRARY: 'astro', QUERY: 'routing', VERSION: 'latest' });
expect(r.exitCode).toBe(0);
expect(r.stdout + r.stderr).not.toContain('HALT');
const ev = parseEvidence(r.stdout);
expect(ev.evidence_version).toBe('astro_6.3.1');
expect(countWarn(r.stderr)).toBe(1);
expect(r.stderr).toContain('retrying');
expect(logLines(r.log).length).toBe(3);
});
test('network-failure warns and returns unavailable', async function () {
const r = await runConnector('network-failure', { LIBRARY: 'astro', QUERY: 'routing', VERSION: 'latest' });
expect(r.exitCode).toBe(0);
expect(r.stdout.trim()).toBe('DOCS_UNAVAILABLE:astro/routing');
expect(r.stderr).toContain('WARN:');
expect(r.stdout + r.stderr).not.toContain('HALT');
expect(logLines(r.log).length).toBe(2);
});
test('error-body context error returns unavailable', async function () {
const r = await runConnector('error-body', { LIBRARY: 'astro', QUERY: 'routing', VERSION: 'latest' });
expect(r.exitCode).toBe(0);
expect(r.stdout.trim()).toBe('DOCS_UNAVAILABLE:astro/routing');
expect(r.stderr).toContain('WARN:');
expect(r.stdout + r.stderr).not.toContain('HALT');
expect(logLines(r.log).length).toBe(2);
expect(r.log).toContain('/api/v2/context');
});
test('error-body login html returns unavailable', async function () {
const src = 'https://docs.astro.build/en/guides/view-transitions/';
const r = await runConnector('error-body', { LIBRARY: 'astro', QUERY: 'routing', VERSION: 'latest', SOURCE_URL: src });
expect(r.exitCode).toBe(0);
expect(r.stdout.trim()).toBe('DOCS_UNAVAILABLE:astro/routing');
expect(r.stderr).toContain('WARN:');
expect(r.stdout + r.stderr).not.toContain('HALT');
expect(logLines(r.log).length).toBe(2);
expect(r.log).toContain('docs.astro.build');
});
test('sends auth header only when key set', async function () {
const withKey = await runConnector('exact-version', { LIBRARY: 'astro', QUERY: 'routing', VERSION: '6.3.1', CONTEXT7_API_KEY: 'k123' });
expect(withKey.exitCode).toBe(0);
expect(withKey.log).toContain('Bearer k123');
expect(withKey.stdout + withKey.stderr).not.toContain('HALT');
});
