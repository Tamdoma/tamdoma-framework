import { expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { load } from 'js-yaml';

const SCRIPT: string = join(import.meta.dir, '..', 'scripts', 'design-prep.ts');

interface Prep {
	design_handoffs: string[];
	display_copy_handoffs: string[];
	needs_photo_gate: string[];
	blocked: string[];
}

interface Spec {
	home_body_path: string;
	photos_path: string;
	repair?: { revision: number; repairs_used: number; reasons: string[] };
}

interface Handoff {
	id: string;
	inputs: { repair?: { kind: string; items: string[] } };
	outputs: { log_path: string };
}

function writeJson<T>(root: string, path: string, value: T): void {
	const file: string = join(root, path);
	mkdirSync(dirname(file), { recursive: true });
	writeFileSync(file, JSON.stringify(value));
}

function readJson<T>(root: string, path: string): T {
	return JSON.parse(readFileSync(join(root, path), 'utf8')) as T;
}

function withNetwork(check: (root: string) => void): void {
	const root: string = mkdtempSync(join(tmpdir(), 'design-repair-regression-'));
	try {
		writeJson(root, 'network.json', { client: { industry: 'HVAC' }, sites: [{ site_id: 'site-1' }] });
		writeJson(root, '00-network/homepage-directions.json', [{ site_id: 'site-1', direction: 'airflow and precision' }]);
		writeJson(root, 'site-1/04-content/home-display.json', { headline: { text: 'Comfort', claims: [] }, lines: [] });
		writeJson(root, 'site-1/06-images/photos.json', { _schema_version: '1.0.0', entries: [], _content_hashes: {} });
		mkdirSync(join(root, 'site-1/04-content/pages'), { recursive: true });
		writeFileSync(join(root, 'site-1/04-content/pages/home.md'), 'Verified home body', { flag: 'w' });
		check(root);
	} finally {
		rmSync(root, { recursive: true });
	}
}

function prep(root: string): Prep {
	const result: ReturnType<typeof spawnSync> = spawnSync('bun', [SCRIPT, 'repair-network', '--root', root], { encoding: 'utf8' });
	expect(result.status, String(result.stderr)).toBe(0);
	return readJson<Prep>(root, '00-network/homepage-design-prep.json');
}

function spec(root: string): Spec {
	return load(readFileSync(join(root, '00-network/homepage-design-specs/site-1.yaml'), 'utf8')) as Spec;
}

test('F1: design specs read the content finalizer and photo gate outputs', () => {
	withNetwork((root: string): void => {
		prep(root);
		const emitted: Spec = spec(root);
		expect(existsSync(join(root, 'site-1', emitted.home_body_path))).toBe(true);
		expect(existsSync(join(root, 'site-1', emitted.photos_path))).toBe(true);
	});
});

test('F2: review repair gets the next revision handoff after initial design', () => {
	withNetwork((root: string): void => {
		prep(root);
		const initial: Handoff = readJson(root, '00-network/homepage-design-handoffs/site-1.json');
		writeJson(root, 'site-1/05-design-system/homepage-design/manifest.json', { revision: 1, repairs_used: 0 });
		writeJson(root, 'site-1/05-design-system/design-review-request.json', { reasons: ['same composition as site-2'] });
		prep(root);
		const repair: Handoff = readJson(root, '00-network/homepage-design-handoffs/site-1.json');
		expect(repair.id).not.toBe(initial.id);
		expect(repair.inputs.repair).toEqual({ kind: 'design', items: ['same composition as site-2'] });
		expect(repair.outputs.log_path).not.toBe(initial.outputs.log_path);
		expect(spec(root).repair?.revision).toBe(2);
	});
});

test('F3: a pending repair survives resume and its display-copy prerequisite', () => {
	withNetwork((root: string): void => {
		writeJson(root, 'site-1/05-design-system/homepage-design/manifest.json', { revision: 1, repairs_used: 0 });
		writeJson(root, 'site-1/05-design-system/homepage-design/binding-repair.json', {
			site: 'site-1', binding: '{{display.headline}}', evidence: 'missing headline', missing: 'copy',
		});
		rmSync(join(root, 'site-1/04-content/home-display.json'));
		expect(prep(root).display_copy_handoffs).toEqual(['site-1.json']);
		writeJson(root, 'site-1/04-content/home-display.json', { headline: { text: 'Comfort', claims: [] }, lines: [] });
		expect(prep(root).design_handoffs).toEqual(['site-1.json']);
		const pending: Handoff = readJson(root, '00-network/homepage-design-handoffs/site-1.json');
		expect(prep(root).design_handoffs).toEqual(['site-1.json']);
		expect(spec(root).repair?.revision).toBe(2);
		expect(readJson<Handoff>(root, '00-network/homepage-design-handoffs/site-1.json')).toEqual(pending);
		writeJson(root, 'site-1/05-design-system/homepage-design/manifest.json', { revision: 2, repairs_used: 1 });
		expect(prep(root).design_handoffs).toEqual([]);
	});
});

test('F5: operator redesign supersedes the exhausted review request', () => {
	withNetwork((root: string): void => {
		writeJson(root, 'site-1/05-design-system/homepage-design/manifest.json', { revision: 2, repairs_used: 1 });
		writeJson(root, 'site-1/05-design-system/design-review-request.json', { reasons: ['still matches site-2'] });
		writeJson(root, '00-network/homepage-design-request.json', { operator_named_sites: ['site-1'] });
		expect(prep(root).blocked).toEqual([]);
		expect(prep(root).design_handoffs).toEqual(['site-1.json']);
		expect(spec(root).repair).toBeUndefined();
		expect(readJson<Handoff>(root, '00-network/homepage-design-handoffs/site-1.json').inputs.repair).toBeUndefined();
		writeJson(root, 'site-1/05-design-system/homepage-design/manifest.json', { revision: 3, repairs_used: 0 });
		expect(prep(root).design_handoffs).toEqual([]);
		writeJson(root, 'site-1/05-design-system/design-review-request.json', { reasons: ['new review finding'] });
		expect(prep(root).design_handoffs).toEqual(['site-1.json']);
		expect(spec(root).repair?.revision).toBe(4);
	});
});
