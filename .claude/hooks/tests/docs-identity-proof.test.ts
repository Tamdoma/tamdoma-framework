import * as fs from 'fs';
import * as path from 'path';
import { expect, test } from 'bun:test';
import { evaluate, parseLogRows, scanTranscript } from '../../workflow/scripts/run-docs-identity-proof';

// Captured 2026-10-07 by bun .claude/workflow/scripts/run-docs-identity-proof.ts.
// Source: .temp/docs-identity-proof/8f19295-20261007T171236Z, WebFetch tool_use
// and matching tool_result records copied verbatim, plus the complete worker log.
const fixtures: string = path.join(import.meta.dir, 'fixtures/docs-identity-proof');

test('a recorded fetch-only lookup does not prove the required web search', (): void => {
  const scan: ReturnType<typeof scanTranscript> = scanTranscript(path.join(fixtures, 'webfetch-only.jsonl'));
  const rows: ReturnType<typeof parseLogRows> = parseLogRows(fs.readFileSync(path.join(fixtures, 'worker-log.md'), 'utf8'));
  const result: Parameters<typeof evaluate>[0] = {
    launchError: null, record: null, dispatch: null, parentTranscriptPath: null,
    calls: scan.calls, denials: scan.denials, fetchedIds: [], tier: null,
    ...rows, logPath: null, checks: [], pass: false,
  };
  expect(scan.calls.map((call) => call.kind)).toEqual(['webfetch']);
  evaluate(result, '5.13.0');
  expect(result.checks.find((check) => check.id === 'c3c4-tailwind-resolution')?.pass).toBe(false);
});
