// Refuses an IA file in which two distinct routes hold the same normalized primary keyword.
//
// Usage: bun check-keyword-duplicates.ts <ia_path>
// Exit 0 with no output when every keyword part belongs to one route. Exit 1 with one
// stderr line per shared phrase: `KEYWORD_DUPLICATE "<phrase>" | <route> | <route>...`, or
// `check-keyword-duplicates: IA_TREE_INVALID: <detail>` when the ## Page Hierarchy tree does not parse.
// Exit 2 with usage.
import { readFileSync } from 'fs';
import { decodeHtml } from '../../../../shared/html-entities';
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';
import { IaTreeError, parseIaRows, type IaRow } from './ia-tree';

export type KeywordDuplicate = { phrase: string; routes: string[] };

export function keywordParts(cell: string): string[] {
  return decodeHtml(cell)
    .normalize('NFC')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .split(' / ')
    .map((part: string): string => part.replace(/^["'“”„‘’]+|["'“”„‘’]+$/g, '').trim())
    .filter((part: string): boolean => part !== '' && part !== '-');
}

export function findKeywordDuplicates(rows: readonly IaRow[]): KeywordDuplicate[] {
  const owners: Map<string, Set<string>> = new Map();
  for (const row of rows) {
    for (const phrase of keywordParts(row.keyword)) {
      owners.set(phrase, (owners.get(phrase) ?? new Set<string>()).add(row.route));
    }
  }
  return [...owners]
    .filter(([, routes]: [string, Set<string>]): boolean => routes.size > 1)
    .map(([phrase, routes]: [string, Set<string>]): KeywordDuplicate => ({ phrase, routes: [...routes] }));
}

const USAGE = 'usage: check-keyword-duplicates.ts <ia_path>';

if (import.meta.main) {
  const iaArg: string | undefined = process.argv[2];
  if (iaArg === undefined) {
    console.error(`check-keyword-duplicates: ${USAGE}`);
    process.exit(2);
  }
  const rows: IaRow[] = ((): IaRow[] => {
    try {
      return parseIaRows(readFileSync(resolveRepoPathField(iaArg), 'utf8'));
    } catch (error) {
      if (!(error instanceof IaTreeError)) throw error;
      console.error(`check-keyword-duplicates: ${error.message}`);
      return process.exit(1);
    }
  })();
  const duplicates: KeywordDuplicate[] = findKeywordDuplicates(rows);
  for (const duplicate of duplicates) {
    console.error(`KEYWORD_DUPLICATE "${duplicate.phrase}" | ${duplicate.routes.join(' | ')}`);
  }
  process.exit(duplicates.length === 0 ? 0 : 1);
}
