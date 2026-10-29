// Captures one real Lighthouse report for lighthouse-floor.test.ts.
// Usage: bun capture-fixture.mjs --dist <dir> --route <route> --out <file> --page <label>
// Serves the dist over the same loopback static-http the gate uses, runs the
// framework-resolved Lighthouse CLI once with the gate's flags, and writes
// { captured: {page, lighthouseVersion, date, command}, report: <raw lhr> }.
// Provenance: fixtures recaptured after the compressing serveStatic lands are
// served through it, so transfer fields differ from pre-compression captures.
import { spawn } from 'node:child_process';
import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const value = (flag) => {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : null;
};
const dist = path.resolve(value('--dist'));
const route = value('--route');
const out = path.resolve(value('--out'));
const page = value('--page');
const distRecipe = value('--dist-recipe');
if (!dist || !route || !out || !page || !distRecipe) {
  console.error('usage: --dist <dir> --route <route> --out <file> --page <label> --dist-recipe <text>');
  process.exit(2);
}

const here = path.dirname(new URL(import.meta.url).pathname);
const frameworkRequire = createRequire(path.resolve(here, '..', '..', '..', '..', '..', 'package.json'));
const pkgPath = frameworkRequire.resolve('lighthouse/package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
const cliPath = path.join(path.dirname(pkgPath), pkg.bin.lighthouse);
const { chromium } = await import('@playwright/test');
const chromePath = chromium.executablePath();
const STATIC_HTTP = pathToFileURL(path.resolve(here, '..', '..', '..', '_shared', 'libraries', 'static-http.mjs')).href;
const { serveStatic } = await import(STATIC_HTTP);

const server = await serveStatic(dist, null);
const reportPath = out + '.raw.json';
try {
  const child = spawn(process.execPath, [
    cliPath, server.origin + route,
    '--output=json', '--output-path', reportPath, '--quiet',
    '--only-categories=performance',
    '--chrome-flags=--headless=new --no-sandbox',
  ], { env: { ...process.env, CHROME_PATH: chromePath } });
  let stderr = '';
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (c) => { stderr += c; });
  const status = await new Promise((res) => child.on('close', res));
  if (status !== 0) {
    console.error('lighthouse exit ' + status + '\n' + stderr);
    process.exit(1);
  }
  const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
  const scriptRel = path.relative(process.cwd(), new URL(import.meta.url).pathname);
  const command = 'bun ' + scriptRel + ' --dist <dist built per captured.distRecipe>'
    + ' --route ' + route + ' --out ' + path.relative(process.cwd(), out)
    + ' --page <page description> --dist-recipe <recipe text>';
  fs.writeFileSync(out, JSON.stringify({
    captured: {
      page,
      distRecipe,
      lighthouseVersion: report.lighthouseVersion,
      date: report.fetchTime,
      command,
    },
    report,
  }, null, 2));
  console.log('wrote ' + out + ' score=' + Math.round(report.categories.performance.score * 100));
} finally {
  fs.rmSync(reportPath, { force: true });
  await server.close();
}
