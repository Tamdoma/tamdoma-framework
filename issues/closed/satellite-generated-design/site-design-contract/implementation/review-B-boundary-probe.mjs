import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const repo = process.cwd();
const { parseSitePackage, sitePackageToTokensYaml } = await import(join(repo, '.claude/skills/_shared/libraries/site-design.ts'));
const { loadSatelliteTokens } = await import(join(repo, '.claude/workspaces/seo/satellite-network/lib/satellite-tokens.mjs'));
const fixtures = join(repo, '.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages');
const dark = parseSitePackage(readFileSync(join(fixtures, 'site-2/manifest.json'), 'utf8'));
try {
  console.log('dark package -> tokens -> loader:', JSON.stringify(loadSatelliteTokens(sitePackageToTokensYaml(dark), 'committed site-2 package')));
} catch (error) {
  console.log('dark package -> tokens -> loader:', error.message);
}
const root = mkdtempSync(join(tmpdir(), 'site-design-review-input-'));
try {
  const packageDir = join(root, '05-design-system/site-design');
  cpSync(join(fixtures, 'site-1'), packageDir, { recursive: true });
  const manifest = JSON.parse(readFileSync(join(packageDir, 'manifest.json'), 'utf8'));
  mkdirSync(join(root, '03-ia'), { recursive: true });
  writeFileSync(join(root, '03-ia/sitemap.json'), JSON.stringify({ pages: Object.keys(manifest.templates).map(page_kind => ({ page_kind })) }));
  const home = join(packageDir, manifest.templates.home);
  const contact = join(packageDir, manifest.templates.contact);
  const originalHome = readFileSync(home, 'utf8');
  const originalContact = readFileSync(contact, 'utf8');
  const check = label => {
    const run = Bun.spawnSync(['bun', join(repo, '.claude/skills/_shared/scripts/check-site-design.ts'), root]);
    console.log(JSON.stringify({ label, exit: run.exitCode, output: new TextDecoder().decode(run.stdout).trim(), stderr: new TextDecoder().decode(run.stderr).trim() }));
  };
  check('committed light package baseline');
  writeFileSync(home, originalHome + '<img srcset="https://external.invalid/photo.png 1x">');
  check('external reference in srcset');
  writeFileSync(home, originalHome + '<a href="java&#x09;script:alert(1)">Open</a>');
  check('javascript URL with a browser-ignored tab');
  writeFileSync(home, originalHome + '<iframe srcdoc="&lt;script&gt;alert(1)&lt;/script&gt;"></iframe>');
  check('script in iframe srcdoc');
  writeFileSync(home, originalHome);
  writeFileSync(contact, originalContact.replace('<form>', '<form action="https://external.invalid/submit">'));
  check('contact action to external endpoint');
  writeFileSync(contact, originalContact);
} finally {
  rmSync(root, { recursive: true, force: true });
}
