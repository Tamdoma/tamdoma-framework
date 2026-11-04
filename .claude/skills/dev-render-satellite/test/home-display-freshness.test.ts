import { expect, test } from 'bun:test';
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import {
	currentBuildInputHashes,
	parseBuildRecord,
	staleBuildInputs,
	writeBuildRecord,
	type BuildInputHashes,
	type BuildRecord,
} from '../../_shared/libraries/build-record';
import { treeHash } from '../../_shared/libraries/tree-hash';
import { assertRendererBuildFresh } from '../../dev-cf-pages-deploy/subroutines/validation/preflight';
import { chainEvidenceInputs } from '../../../workspaces/seo/satellite-network/test/chain-evidence';
import {
	CHAIN_NETWORK_ID,
	chainRoot,
	seedChain,
} from '../../../workspaces/seo/satellite-network/test/run-fixture-network';
import { RENDERER_VERSION } from '../scripts/render-sites';
import { renderSiteDist } from '../scripts/site-dist';
import { linkOrSandboxClaude, makeRunRoot } from './fixture-ctx';

const REPO: string = resolve(import.meta.dir, '../../../..');
const CHAIN: string = join(REPO, '.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain');

test('sidecar-only edits refuse the old package build at deploy preflight and change audit evidence', async (): Promise<void> => {
	const root: string = mkdtempSync(join(tmpdir(), 'home-display-freshness-'));
	try {
		const ctx = { ...makeRunRoot(root), report: [] as string[] };
		linkOrSandboxClaude(ctx, REPO, null);
		seedChain(ctx);
		const siteRoot: string = join(chainRoot(ctx), 'site-1');
		cpSync(join(CHAIN, 'site-packages/site-1'), join(siteRoot, '05-design-system/site-design'), { recursive: true });
		const sidecar: string = join(siteRoot, '04-content/home-display.json');
		cpSync(join(CHAIN, 'recordings/s1-display-copy/site-1/04-content/home-display.json'), sidecar);
		const siteUrl: string = 'https://site-1.fixture.test';
		await renderSiteDist({ siteId: 'site-1', siteRoot, siteUrl, seed: 'site-1', rendererVersion: RENDERER_VERSION });
		const dist: string = join(siteRoot, '07-build/dist');
		const oldHtml: string = readFileSync(join(dist, 'index.html'), 'utf8');
		const oldHash: string = await treeHash(dist, []);
		const hashes: BuildInputHashes = await currentBuildInputHashes(siteRoot);
		const record: BuildRecord = {
			_schema_version: '1.0.0',
			site_id: 'site-1',
			renderer_version: RENDERER_VERSION,
			site_url: siteUrl,
			dist_tree_hash: oldHash,
			input_hashes: hashes,
			built_at: '2026-11-04T15:00:00.000Z',
		};
		await writeBuildRecord(siteRoot, record);
		expect(await assertRendererBuildFresh(siteRoot, oldHash, siteUrl)).toBe(oldHash);
		const evidenceContext = {
			chainRoot: chainRoot(ctx),
			controlRoot: join(root, '.spec/workspaces/seo/satellite-network', CHAIN_NETWORK_ID),
			siteIds: ['site-1'],
			frozenTimeIso: '2026-05-10T12:00:00.000Z',
		};
		const beforeEvidence: Record<string, Record<string, string>> = await chainEvidenceInputs(evidenceContext);
		cpSync(join(CHAIN, 'recordings/s1-display-copy/site-2/04-content/home-display.json'), sidecar);
		await expect(assertRendererBuildFresh(siteRoot, oldHash, siteUrl)).rejects.toThrow(/STALE_BUILD_DETECTED.*home_display/);
		expect(await staleBuildInputs(siteRoot, await parseBuildRecord(siteRoot), siteUrl)).toEqual(['home_display']);
		const afterEvidence: Record<string, Record<string, string>> = await chainEvidenceInputs(evidenceContext);
		expect(afterEvidence['site-1']['build_input_hashes.home_display']).not.toBe(beforeEvidence['site-1']['build_input_hashes.home_display']);

		const legacyHashes: BuildInputHashes = { ...hashes };
		delete legacyHashes.home_display;
		await writeBuildRecord(siteRoot, { ...record, renderer_version: '1.15.0', input_hashes: legacyHashes });
		expect(await assertRendererBuildFresh(siteRoot, oldHash, siteUrl)).toBe(oldHash);
		await writeBuildRecord(siteRoot, { ...record, input_hashes: legacyHashes });
		await expect(assertRendererBuildFresh(siteRoot, oldHash, siteUrl)).rejects.toThrow(/STALE_BUILD_DETECTED.*home_display/);

		await renderSiteDist({ siteId: 'site-1', siteRoot, siteUrl, seed: 'site-1', rendererVersion: RENDERER_VERSION });
		expect(readFileSync(join(dist, 'index.html'), 'utf8')).not.toBe(oldHtml);
		const rebuiltHash: string = await treeHash(dist, []);
		await writeBuildRecord(siteRoot, { ...record, dist_tree_hash: rebuiltHash, input_hashes: await currentBuildInputHashes(siteRoot) });
		expect(await assertRendererBuildFresh(siteRoot, rebuiltHash, siteUrl)).toBe(rebuiltHash);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});
