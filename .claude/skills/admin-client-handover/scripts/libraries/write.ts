import * as fs from 'node:fs';
import * as path from 'node:path';
import { mkdirp, run, walkFiles } from './util';

export const utcStamp = (): string => {
  const override = process.env.HANDOVER_NOW;
  if (override !== undefined && override !== '') return override;
  return new Date().toISOString().slice(0, 19).replace('T', '-').replace(/:/g, '-') + 'Z';
};

// Create .temp/client-handover/<commit>-<stamp> exclusively; -2, -3... on
// collision. Never writes into an existing folder (plan D13).
export const createPackageDir = (base: string, commit: string, stamp: string): string => {
  mkdirp(base);
  for (let suffix = 0; ; suffix++) {
    const name = commit + '-' + stamp + (suffix === 0 ? '' : '-' + (suffix + 1));
    const dir = path.join(base, name);
    try {
      fs.mkdirSync(dir);
      return dir;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    }
  }
};

// zip -qr -X with zip root = contents of rootDir (plan D13). The output file
// lives outside rootDir so it cannot include itself.
export const zipTree = (rootDir: string, zipPath: string): void => {
  const res = run('zip', ['-qr', '-X', zipPath, '.'], { cwd: rootDir });
  if (res.status !== 0) {
    throw new Error('zip failed for ' + rootDir + ': ' + res.stderr.trim());
  }
};

export interface ReportFacts {
  commit: string;
  project: string;
  site: string;
  changeList: string[];
  droppedFiles: string[];
  symlinks: { rel: string; target: string }[];
  compareListed: string[];
  residue: string[];
  unlisted: string[];
  newFindings: string[];
  distZipHits: string[];
}

export const renderReport = (facts: ReportFacts): string => {
  const section = (title: string, lines: string[]): string[] =>
    ['', '## ' + title, '', ...(lines.length === 0 ? ['none'] : lines)];
  const lines = ['# Client handover export report', '', '- commit: ' + facts.commit, '- project: ' + facts.project, '- site: ' + facts.site];
  lines.push(...section('Change list', facts.changeList));
  lines.push(...section('Dropped files', facts.droppedFiles));
  lines.push(...section('Dropped symlinks', facts.symlinks.map((l) => l.rel + ' -> ' + l.target)));
  lines.push(...section('Compare result (listed dist differences)', facts.compareListed));
  lines.push(...section('Remaining scan hits', facts.residue));
  lines.push(...section('Unlisted differences', facts.unlisted));
  lines.push(...section('New CSP findings', facts.newFindings));
  lines.push(...section('dist.zip scan hits', facts.distZipHits));
  lines.push('');
  return lines.join('\n');
};
