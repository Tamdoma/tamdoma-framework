// Proof aid for claims-need-a-record B/F2: every business record line reached the model in each finalize pass.
// Usage: bun check-record-reads.ts --business <dir> <transcript-child.jsonl>...
// A record counts as read in a pass when every non-blank line of it appears in that pass's tool results.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

type Block = { type: string; content?: string | { type: string; text?: string }[] };
type Entry = { type: string; message?: { content?: string | Block[] } };

const argv: string[] = process.argv.slice(2);
const at: number = argv.indexOf('--business');
const business: string = argv[at + 1]!;
const transcripts: string[] = argv.filter((_arg: string, index: number) => index !== at && index !== at + 1);

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name: string): string[] => {
    const file: string = path.join(dir, name);
    return statSync(file).isDirectory() ? walk(file) : [file];
  });
const records: string[] = walk(business)
  .map((file: string): string => path.relative(business, file))
  .filter((rel: string): boolean => /\.(md|ya?ml)$/.test(rel) && !/^(voc|brand)\//.test(rel))
  .sort();

const resultText = (file: string): string =>
  readFileSync(file, 'utf8')
    .split('\n')
    .filter((line: string): boolean => line.trim() !== '')
    .map((line: string): Entry => JSON.parse(line) as Entry)
    .filter((entry: Entry): boolean => entry.type === 'user' && Array.isArray(entry.message?.content))
    .flatMap((entry: Entry): Block[] => entry.message!.content as Block[])
    .filter((block: Block): boolean => block.type === 'tool_result')
    .map((block: Block): string => (typeof block.content === 'string' ? block.content : (block.content ?? []).map((part) => part.text ?? '').join('\n')))
    .join('\n');

let failed = false;
for (const transcript of transcripts) {
  const seen: string = resultText(transcript);
  for (const rel of records) {
    const lines: string[] = readFileSync(path.join(business, rel), 'utf8').split('\n').map((line: string): string => line.trim()).filter((line: string): boolean => line !== '');
    const missing: number[] = lines.flatMap((line: string, index: number): number[] => (seen.includes(line) ? [] : [index]));
    const status: string = missing.length === 0 ? 'READ' : 'PARTIAL';
    if (missing.length > 0) failed = true;
    console.log(`${status} ${path.basename(path.dirname(transcript))} ${rel} ${lines.length - missing.length}/${lines.length}${missing.length > 0 ? ` first-missing="${lines[missing[0]!]!.slice(0, 60)}"` : ''}`);
  }
}
process.exit(failed ? 1 : 0);
