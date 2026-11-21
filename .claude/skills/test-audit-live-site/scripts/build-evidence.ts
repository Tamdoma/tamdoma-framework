// Writes <run>/evidence.json for one live-site-audit run folder: one row per
// one-right-answer fact (pack, listing, record, page, page-field,
// phrase-on-page, route, office-service, charges). No outside call.
//
// Usage: bun build-evidence.ts --run <run>
// Exit 1 `build-evidence: <CODE>: <detail>` on a refusal; exit 2 on bad usage.

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { buildEvidenceRows } from './evidence/index';
import { BuildEvidenceError } from './evidence/load';

export function writeEvidence(runDir: string): { file: string; rows: number } {
	const rows = buildEvidenceRows(runDir);
	const file = join(runDir, 'evidence.json');
	writeFileSync(file, `${JSON.stringify({ rows }, null, 2)}\n`);
	return { file, rows: rows.length };
}

if (import.meta.main) {
	const values = (() => {
		try {
			return parseArgs({ options: { run: { type: 'string' } }, strict: true }).values;
		} catch (error) {
			console.error(`build-evidence: usage: ${(error as Error).message}; expected --run <dir>`);
			process.exit(2);
		}
	})();
	if (typeof values.run !== 'string') {
		console.error('build-evidence: usage: missing --run <dir>');
		process.exit(2);
	}
	try {
		const { file, rows } = writeEvidence(values.run);
		console.log(`evidence: ${rows} rows -> ${file}`);
	} catch (error) {
		if (error instanceof BuildEvidenceError) {
			console.error(`build-evidence: ${error.message}`);
			process.exit(1);
		}
		throw error;
	}
}
