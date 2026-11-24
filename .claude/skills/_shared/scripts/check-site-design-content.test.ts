import { expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeHomeDisplay } from '../../dev-render-satellite/test/fixture-ctx';

const REPO: string = resolve(fileURLToPath(new URL('.', import.meta.url)), '../../../..');
const CHAIN: string = join(REPO, '.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain');
const CLI: string = join(REPO, '.claude/skills/_shared/scripts/check-site-design.ts');

test('the save check rejects a design that fails the carrier rule on real body content', (): void => {
	const root: string = mkdtempSync(join(tmpdir(), 'site-design-content-'));
	const siteRoot: string = join(root, 'site-1');
	try {
		// network-design-draw: the save check resolves network_id here.
		writeFileSync(join(root, 'network.json'), JSON.stringify({ network_id: 'homepage-chain-2026-q4' }));
		cpSync(join(CHAIN, 'seed/sites/site-1'), siteRoot, { recursive: true });
		cpSync(join(CHAIN, 'site-packages/site-1'), join(siteRoot, '05-design-system/site-design'), { recursive: true });
		writeHomeDisplay(siteRoot, 'Home site-1');
		writeFileSync(
			join(siteRoot, '05-design-system/site-design/templates/about.html'),
			'<main>{{page.title}}<section class="text-red-500">{{{body}}}</section>{{site.name}}</main>',
		);
		const result: ReturnType<typeof spawnSync> = spawnSync('bun', [CLI, siteRoot], { encoding: 'utf8', env: { ...process.env, SATELLITE_REVIEW_CAPTURE_STUB: '1' } });
		expect(result.status).toBe(1);
		expect(String(result.stdout)).toContain('SITE_PACKAGE_CARRIER');
		expect(String(result.stdout)).toContain('awards-and-recognition');
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});
