import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { chmod, mkdir, writeFile } from 'fs/promises';
import { test, expect, afterAll } from 'bun:test';
const REPO_ROOT = path.resolve(__dirname, '../../..');
const TMP_BASE = fs.mkdtempSync(path.join(os.tmpdir(), 'context7-connector-tests-'));
afterAll(() => {
  fs.rmSync(TMP_BASE, { recursive: true, force: true });
});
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
function extractBashBlock(md: string) {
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
async function runConnector(scenario: string, env: Record<string, string>) {
const scenarioDir = path.join(FIXTURES_ROOT, scenario);
const uniq = scenario + '-' + String(process.pid) + '-' + String(Date.now()) + '-' + Math.random().toString(36).slice(2);
const tmpDir = path.join(TMP_BASE, uniq);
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
interface Evidence {
source_identity: string;
served_version: string;
requested_version: string;
proof: string;
final_url: string;
fetched_at: string;
excerpt: string;
}
interface SearchLine {
id: string;
versions: string[];
}
function parseEvidence(stdout: string): Evidence {
const trimmed = stdout.trim();
expect(trimmed.charAt(0)).toBe('{');
const evidence: Evidence = JSON.parse(trimmed);
return evidence;
}
function parseJsonLines(stdout: string): SearchLine[] {
return stdout.split(NL).filter(function (l) { return l.trim() !== ''; }).map(function (l): SearchLine { return JSON.parse(l); });
}
function logLines(log: string) {
return log.split(NL).filter(function (l) { return l.trim() !== ''; });
}
function countWarn(stderr: string) {
return stderr.split('WARN:').length - 1;
}
function expectFetchedAt(v: string) {
expect(typeof v).toBe('string');
expect(v.length).toBe(20);
expect(v.charAt(4)).toBe('-');
expect(v.charAt(7)).toBe('-');
expect(v.charAt(10)).toBe('T');
expect(v.charAt(19)).toBe('Z');
}
const FETCH_ENV = { MODE: 'fetch', LIBRARY_ID: '/withastro/astro/astro_6.3.1', QUERY: 'routing', REQUESTED_VERSION: 'astro_6.3.1' };
test('contract doc has exactly one bash block', function () {
const md = fs.readFileSync(CONTEXT7_MD, 'utf8');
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
test('search emits one JSON line per candidate with versions', async function () {
const r = await runConnector('search', { MODE: 'search', LIBRARY: 'astro', QUERY: 'routing' });
expect(r.exitCode).toBe(0);
expect(r.stdout + r.stderr).not.toContain('HALT');
const lines = parseJsonLines(r.stdout);
expect(lines.length).toBe(2);
expect(lines[0].id).toBe('/withastro/astro');
expect(lines[0].versions).toEqual(['astro_6.3.1', 'astro_5.9.0']);
expect(lines[1].id).toBe('/withastro/docs');
expect(lines[1].versions).toEqual([]);
expect(logLines(r.log).length).toBe(1);
expect(r.log).toContain('/api/v2/libs/search');
expect(r.log).toContain('libraryName=astro');
expect(r.stderr).not.toContain('WARN:');
expect(r.log).not.toContain('Bearer');
});
test('fetch emits evidence with served label and proof yes', async function () {
const r = await runConnector('fetch-pinned', FETCH_ENV);
expect(r.exitCode).toBe(0);
expect(r.stdout + r.stderr).not.toContain('HALT');
const ev = parseEvidence(r.stdout);
expect(ev.source_identity).toBe('/withastro/astro/astro_6.3.1');
expect(ev.served_version).toBe('astro_6.3.1');
expect(ev.requested_version).toBe('astro_6.3.1');
expect(ev.proof).toBe('yes');
expect(ev.final_url).toBe('https://context7.com/withastro/astro/astro_6.3.1');
expectFetchedAt(ev.fetched_at);
expect(ev.excerpt).toContain('routing');
expect(logLines(r.log).length).toBe(1);
expect(r.log).toContain('/api/v2/context');
expect(r.log).toContain('astro_6.3.1');
expect(r.stderr).not.toContain('WARN:');
expect(r.log).not.toContain('Bearer');
});
test('fetch keeps served label when it differs from requested', async function () {
const r = await runConnector('fetch-pinned', { ...FETCH_ENV, REQUESTED_VERSION: '5.0.0' });
expect(r.exitCode).toBe(0);
expect(r.stdout + r.stderr).not.toContain('HALT');
const ev = parseEvidence(r.stdout);
expect(ev.served_version).toBe('astro_6.3.1');
expect(ev.requested_version).toBe('5.0.0');
expect(ev.proof).toBe('no');
expect(ev.source_identity).toBe('/withastro/astro/astro_6.3.1');
expect(logLines(r.log).length).toBe(1);
});
test('fetch unversioned id emits unversioned label', async function () {
const r = await runConnector('fetch-unversioned', { MODE: 'fetch', LIBRARY_ID: '/withastro/docs', QUERY: 'routing', REQUESTED_VERSION: 'latest' });
expect(r.exitCode).toBe(0);
expect(r.stdout + r.stderr).not.toContain('HALT');
const ev = parseEvidence(r.stdout);
expect(ev.source_identity).toBe('/withastro/docs');
expect(ev.served_version).toBe('unversioned');
expect(ev.requested_version).toBe('latest');
expect(ev.proof).toBe('no');
expect(ev.final_url).toBe('https://context7.com/withastro/docs');
expectFetchedAt(ev.fetched_at);
expect(logLines(r.log).length).toBe(1);
});
test('empty results is DOCS_UNAVAILABLE', async function () {
const r = await runConnector('search-empty', { MODE: 'search', LIBRARY: 'astro', QUERY: 'routing' });
expect(r.exitCode).toBe(0);
expect(r.stdout.trim()).toBe('DOCS_UNAVAILABLE:astro/routing');
expect(r.stderr).toContain('WARN:');
expect(r.stdout + r.stderr).not.toContain('HALT');
expect(logLines(r.log).length).toBe(1);
});
test('rate-limit retries once and returns evidence', async function () {
const r = await runConnector('rate-limit', FETCH_ENV);
expect(r.exitCode).toBe(0);
expect(r.stdout + r.stderr).not.toContain('HALT');
const ev = parseEvidence(r.stdout);
expect(ev.proof).toBe('yes');
expect(ev.served_version).toBe('astro_6.3.1');
expect(countWarn(r.stderr)).toBe(1);
expect(r.stderr).toContain('retrying');
expect(logLines(r.log).length).toBe(2);
});
test('network-failure warns and returns unavailable', async function () {
const r = await runConnector('network-failure', FETCH_ENV);
expect(r.exitCode).toBe(0);
expect(r.stdout.trim()).toBe('DOCS_UNAVAILABLE:/withastro/astro/astro_6.3.1/routing');
expect(r.stderr).toContain('WARN:');
expect(r.stdout + r.stderr).not.toContain('HALT');
expect(logLines(r.log).length).toBe(2);
});
test('context error body returns unavailable', async function () {
const r = await runConnector('error-body', FETCH_ENV);
expect(r.exitCode).toBe(0);
expect(r.stdout.trim()).toBe('DOCS_UNAVAILABLE:/withastro/astro/astro_6.3.1/routing');
expect(r.stderr).toContain('WARN:');
expect(r.stdout + r.stderr).not.toContain('HALT');
expect(logLines(r.log).length).toBe(1);
expect(r.log).toContain('/api/v2/context');
});
test('non-2xx context returns unavailable', async function () {
const r = await runConnector('http-500', FETCH_ENV);
expect(r.exitCode).toBe(0);
expect(r.stdout.trim()).toBe('DOCS_UNAVAILABLE:/withastro/astro/astro_6.3.1/routing');
expect(r.stderr).toContain('WARN:');
expect(r.stdout + r.stderr).not.toContain('HALT');
expect(logLines(r.log).length).toBe(1);
});
test('non-2xx search returns unavailable', async function () {
const r = await runConnector('search-fail', { MODE: 'search', LIBRARY: 'astro', QUERY: 'routing' });
expect(r.exitCode).toBe(0);
expect(r.stdout.trim()).toBe('DOCS_UNAVAILABLE:astro/routing');
expect(r.stderr).toContain('WARN:');
expect(r.stdout + r.stderr).not.toContain('HALT');
expect(logLines(r.log).length).toBe(1);
});
