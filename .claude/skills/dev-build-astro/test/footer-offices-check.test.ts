import { describe, expect, test } from 'bun:test';
import { mkdtempSync, cpSync, copyFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const REPO = join(import.meta.dir, '../../../..');
const ARCH = join(REPO, '.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js');
const FIXTURES = join(import.meta.dir, 'fixtures', 'footer-offices');
const ARCH_BASELINE = join(import.meta.dir, '../scripts/fixtures/raster-gate/project');
const KIT = join(import.meta.dir, '../kit');

// Each fixture case holds `project/` beside `business/`; materialize renames
// the business lane to `.spec/shared/business/` (`.spec/` is gitignored at the
// repo root), so the check's lane resolution walks the same ancestor layout a
// live consumer repo presents.
function materialize(name: string): { lane: string; project: string } {
	const lane = mkdtempSync(join(tmpdir(), `footer-offices-${name}-`));
	cpSync(join(FIXTURES, name), lane, { recursive: true });
	const project = join(lane, 'project');
	// Reuse the passing architecture scaffold so only the office check can block.
	cpSync(join(ARCH_BASELINE, 'src'), join(project, 'src'), { recursive: true });
	for (const file of ['astro.config.mjs', 'font-delivery.json', 'package.json']) {
		copyFileSync(join(ARCH_BASELINE, file), join(project, file));
	}
	for (const file of ['build-origin.cjs', 'sitemap-finalizer.cjs', 'page-map-writer.cjs', 'site-url.cjs']) {
		copyFileSync(join(KIT, `pattern-${file}`), join(project, file));
	}
	const business = join(lane, 'business');
	if (existsSync(business)) cpSync(business, join(lane, '.spec', 'shared', 'business'), { recursive: true });
	return { lane, project };
}

function run(project: string): { status: number; output: string; block: string } {
	const result = spawnSync('node', [
		ARCH, project,
		'--dist-root', join(project, 'dist'),
	], { encoding: 'utf8' });
	const output = `${result.stdout ?? ''}${result.stderr ?? ''}`;
	const start = output.indexOf('--- Check 31');
	const end = start < 0 ? -1 : output.indexOf('--- ', start + 4);
	const block = start < 0
		? output
		: output.slice(start, end < 0 ? output.indexOf('PASSED', start) : end);
	return { status: result.status ?? -1, output, block };
}

describe('footer offices in built HTML', () => {
	test('recorded office addresses inside <footer> pass', () => {
		const { project } = materialize('with-business');
		const result = run(project);
		expect(result.status, result.output).toBe(0);
		expect(result.block).toContain('--- Check 31');
		expect(result.block).toContain('[PASS]');
		expect(result.block).not.toContain('[FAIL]');
	});

	test('a recorded address missing from every footer fails and names the office', () => {
		const { project } = materialize('missing-address');
		const result = run(project);
		expect(result.status, result.output).toBe(1);
		expect(result.block).toContain('[FAIL]');
		expect(result.block).toContain('niagara-falls-ny');
	});

	test('a corrected address bullet alongside the stale one checks the corrected address', () => {
		const { project } = materialize('corrected-address');
		const result = run(project);
		expect(result.status, result.output).toBe(0);
		expect(result.block).toContain('[PASS]');
	});

	test('a resolved business lane with no locations passes with zero recorded addresses', () => {
		const { project } = materialize('empty-lane');
		const result = run(project);
		expect(result.status, result.output).toBe(0);
		expect(result.block).toContain('[PASS]');
	});

	test('no business lane resolves to a counted skip', () => {
		const { project } = materialize('no-lane');
		const result = run(project);
		expect(result.block).toContain('[SKIP]');
	});
});
