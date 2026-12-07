import { expect, test } from 'bun:test';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { consumerPaths, runDesignPhase, type ConsumerPaths, type PhaseEvent } from '../../../workflow/scripts/run-satellite-live-replay';
import type { ReplayConsumer } from '../../../workflow/scripts/lib/satellite-replay-consumer';
import type { SessionRecord } from '../../../workflow/scripts/lib/session-trace';

test('F8: default replay enters build without preparing or launching new designs', async (): Promise<void> => {
	const root: string = mkdtempSync(join(tmpdir(), 'replay-no-design-'));
	const repo: string = resolve(import.meta.dir, '../../../..');
	try {
		const paths: ConsumerPaths = consumerPaths(root, 'no-design-network');
		mkdirSync(paths.controlRoot, { recursive: true });
		mkdirSync(paths.artifactRoot, { recursive: true });
		writeFileSync(paths.configPath, JSON.stringify({ sites: [{ site_id: 'site-1' }] }));
		for (const relative of [
			'.claude/skills/design-satellite-homepage/SKILL.md',
			'.claude/skills/write-satellite-content/SKILL.md',
			'.claude/skills/_shared/constants/batch-slot-pool.json',
		]) {
			mkdirSync(dirname(join(root, relative)), { recursive: true });
			copyFileSync(join(repo, relative), join(root, relative));
		}
		const prepPath: string = join(root, '.claude/skills/design-satellite-homepage/scripts/design-prep.ts');
		mkdirSync(dirname(prepPath), { recursive: true });
		writeFileSync(prepPath, "throw new Error('unexpected design prep on an unrequested fixture');");
		const enterPath: string = join(root, '.claude/workflow/scripts/enter-blueprint.ts');
		mkdirSync(dirname(enterPath), { recursive: true });
		writeFileSync(enterPath, "import {writeFileSync} from 'node:fs'; writeFileSync('entered.json', JSON.stringify(process.argv.slice(2)));");
		const consumer: ReplayConsumer = { root, revision: 'fixture', env: {}, trap_log_path: join(root, 'trap.log'), trap_preload_flag: '', tracked_bytes: [] };
		const events: PhaseEvent[] = [];
		const sessions: SessionRecord[] = [];
		await runDesignPhase(consumer, paths, 'no-design-network', events, sessions);
		expect(JSON.parse(readFileSync(join(root, 'entered.json'), 'utf8')) as string[]).toEqual([
			'satellite-network-v2', '--bind', 'network_id=no-design-network', '--at', 'network-build',
		]);
		expect(sessions).toEqual([]);
		expect(events.at(-1)?.event).toBe('completed');
		expect(existsSync(join(paths.artifactRoot, '00-network/homepage-design-handoffs'))).toBe(false);
	} finally {
		rmSync(root, { recursive: true });
	}
});

// site-design-producer criterion 5: a saved homepage-only design is never
// treated as a package. Seeding only 05-design-system/homepage-design/
// (manifest_version 1) must still enter build without invoking design prep —
// the probe reads the site-design package manifest, not the legacy dir.
test('F8b: a homepage-only manifest does not count as a design package', async (): Promise<void> => {
	const root: string = mkdtempSync(join(tmpdir(), 'replay-homepage-only-'));
	const repo: string = resolve(import.meta.dir, '../../../..');
	try {
		const paths: ConsumerPaths = consumerPaths(root, 'homepage-only-network');
		mkdirSync(paths.controlRoot, { recursive: true });
		mkdirSync(paths.artifactRoot, { recursive: true });
		writeFileSync(paths.configPath, JSON.stringify({ sites: [{ site_id: 'site-1' }] }));
		mkdirSync(join(paths.artifactRoot, 'site-1', '05-design-system', 'homepage-design'), { recursive: true });
		writeFileSync(
			join(paths.artifactRoot, 'site-1', '05-design-system', 'homepage-design', 'manifest.json'),
			JSON.stringify({ manifest_version: 1, revision: 1, repairs_used: 0 })
		);
		for (const relative of [
			'.claude/skills/design-satellite-homepage/SKILL.md',
			'.claude/skills/write-satellite-content/SKILL.md',
			'.claude/skills/_shared/constants/batch-slot-pool.json',
		]) {
			mkdirSync(dirname(join(root, relative)), { recursive: true });
			copyFileSync(join(repo, relative), join(root, relative));
		}
		const prepPath: string = join(root, '.claude/skills/design-satellite-homepage/scripts/design-prep.ts');
		mkdirSync(dirname(prepPath), { recursive: true });
		writeFileSync(prepPath, "throw new Error('unexpected design prep for a homepage-only site');");
		const enterPath: string = join(root, '.claude/workflow/scripts/enter-blueprint.ts');
		mkdirSync(dirname(enterPath), { recursive: true });
		writeFileSync(enterPath, "import {writeFileSync} from 'node:fs'; writeFileSync('entered.json', JSON.stringify(process.argv.slice(2)));");
		const consumer: ReplayConsumer = { root, revision: 'fixture', env: {}, trap_log_path: join(root, 'trap.log'), trap_preload_flag: '', tracked_bytes: [] };
		const events: PhaseEvent[] = [];
		const sessions: SessionRecord[] = [];
		await runDesignPhase(consumer, paths, 'homepage-only-network', events, sessions);
		expect(JSON.parse(readFileSync(join(root, 'entered.json'), 'utf8')) as string[]).toEqual([
			'satellite-network-v2', '--bind', 'network_id=homepage-only-network', '--at', 'network-build',
		]);
		expect(sessions).toEqual([]);
	} finally {
		rmSync(root, { recursive: true });
	}
});
