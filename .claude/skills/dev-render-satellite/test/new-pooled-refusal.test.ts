import { expect, test } from 'bun:test';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderSites } from '../scripts/render-sites';
import {
	buildFixtureSites,
	linkOrSandboxClaude,
	makeRunRoot,
	NETWORK_ID,
	siteRootOf,
	type RunRoot,
} from './fixture-ctx';

const REPO: string = resolve(fileURLToPath(new URL('.', import.meta.url)), '../../../..');

test('a new site pinned to a pooled renderer refuses before writing dist', async (): Promise<void> => {
	const root: string = mkdtempSync(join(tmpdir(), 'new-pooled-refusal-'));
	const ctx: RunRoot = makeRunRoot(root);
	try {
		linkOrSandboxClaude(ctx, REPO, null);
		await buildFixtureSites(ctx, REPO, ['site-1']);
		const siteRoot: string = siteRootOf(ctx, 'site-1');
		expect(existsSync(join(siteRoot, '07-build/build-record.json'))).toBe(false);
		await expect(renderSites(NETWORK_ID, ['site-1'], {
			dev_source: true,
			renderer_upgrade: { to_version: '1.11.3', site_ids: ['site-1'] },
		})).rejects.toMatchObject({ code: 'SITE_PACKAGE_VERSION_UNSUPPORTED', siteId: 'site-1' });
		expect(existsSync(join(siteRoot, '07-build/dist'))).toBe(false);
	} finally {
		process.chdir(REPO);
		rmSync(root, { recursive: true, force: true });
	}
});
