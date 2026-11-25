/**
 * link-states-stay-readable C8: the state-contrast reader is a kept second
 * copy of blepsis extract_text_style_evidence. On one static page at rest
 * both readers must return the same records for the same elements.
 */

import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as pageMeasure from './page-measure.mjs';
import { serveStatic } from './static-http.mjs';
import type { TextStyleEvidence } from '../../test-audit-satellite-network/scripts/contrast-core';

const PAGE = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>reader agreement</title><style>
body { margin: 0; font: 16px/1.4 sans-serif; color: #222222; background: #ffffff; }
h2 { font-size: 24px; font-weight: 700; }
.panel { background: rgba(0, 0, 80, 0.4); padding: 8px; }
.grad { background-image: linear-gradient(#ffffff, #eeeeee); }
.faint { opacity: 0.6; }
.blend { mix-blend-mode: multiply; }
.gone { display: none; }
</style></head><body><main>
<h2 id="title">Heading text</h2>
<p>Plain text with <strong>bold words</strong> and <a href="#x">a link</a>.</p>
<div class="panel"><p>Text on a translucent panel</p></div>
<div class="grad"><p>Text on a gradient</p></div>
<p class="faint">Faint text</p>
<p class="blend">Blended text</p>
<p class="gone">Hidden text</p>
</main></body></html>
`;

const blepsisRecords = (url: string): Promise<TextStyleEvidence[]> =>
	new Promise((resolvePromise, reject) => {
		const child = spawn('blepsis', ['extract_text_style_evidence', url, '--color-scheme', 'light']);
		const out: Buffer[] = [];
		const err: Buffer[] = [];
		child.stdout.on('data', (chunk: Buffer) => out.push(chunk));
		child.stderr.on('data', (chunk: Buffer) => err.push(chunk));
		child.on('error', reject);
		child.on('close', (code) => {
			if (code !== 0) {
				reject(new Error('blepsis extract_text_style_evidence exited ' + code + ': ' + Buffer.concat(err).toString('utf8')));
				return;
			}
			resolvePromise((JSON.parse(Buffer.concat(out).toString('utf8')) as { records: TextStyleEvidence[] }).records);
		});
	});

const bySelector = (records: TextStyleEvidence[]): Record<string, TextStyleEvidence> =>
	Object.fromEntries(records.map((record) => [record.selector, record]));

let dir = '';
let server: { origin: string; close: () => Promise<void> };

beforeAll(async () => {
	dir = mkdtempSync(join(tmpdir(), 'reader-agreement-'));
	writeFileSync(join(dir, 'index.html'), PAGE);
	server = await serveStatic(dir, null);
});

afterAll(async () => {
	await server.close();
	rmSync(dir, { recursive: true, force: true });
});

describe('textStyleEvidenceExpression agrees with blepsis', () => {
	test('same records for the same elements on a static page at rest', async () => {
		const url = server.origin + '/index.html';
		const expected = await blepsisRecords(url);
		const browser = await pageMeasure.launchIsolatedBrowser();
		let actual: TextStyleEvidence[];
		try {
			const caseBrowser = await pageMeasure.openCaseBrowser(browser);
			try {
				const target = await pageMeasure.openPage(caseBrowser, url);
				actual = (await pageMeasure.evalOnPage(
					caseBrowser,
					target,
					pageMeasure.textStyleEvidenceExpression('document.body'),
				)) as TextStyleEvidence[];
			} finally {
				await pageMeasure.closeCaseBrowser(caseBrowser);
			}
		} finally {
			await pageMeasure.closeBrowser(browser);
		}
		expect(expected.length).toBeGreaterThan(6);
		expect(expected.some((record) => record.excerpt.includes('Hidden'))).toBe(false);
		expect(bySelector(actual)).toEqual(bySelector(expected));
	}, 120000);
});
