import * as fs from 'fs';
import * as path from 'path';
import { extractFrontmatter, isFrontmatterError } from '../infrastructure/frontmatter-utils';
import { resolveInClaude } from '../infrastructure/paths';

export type SubroutineOutputPostureFindingCode =
  | 'HANDOFF_OUTPUT_MODE_INVALID'
  | 'LOG_ONLY_ENVELOPE_DELIVERABLE_DECLARED';

export interface SubroutineOutputPostureContract {
  skill: string;
  subroutine: string;
  outputMode: unknown;
  outputs: unknown;
}

export interface SubroutineOutputPostureFinding {
  code: SubroutineOutputPostureFindingCode;
  skill: string;
  subroutine: string;
  outputKey?: string;
}

export function checkSubroutineOutputPosture(
  contract: SubroutineOutputPostureContract
): SubroutineOutputPostureFinding[] {
  if (contract.outputMode === undefined) return [];
  if (contract.outputMode !== 'log-only') {
    return [{
      code: 'HANDOFF_OUTPUT_MODE_INVALID',
      skill: contract.skill,
      subroutine: contract.subroutine
    }];
  }
  if (!Array.isArray(contract.outputs)) return [];
  return contract.outputs.flatMap((output): SubroutineOutputPostureFinding[] => {
    if (typeof output !== 'object' || output === null || Array.isArray(output)) return [];
    const key = (output as Record<string, unknown>).key;
    return key === 'deliverable_path' || key === 'deliverable_dir'
      ? [{
          code: 'LOG_ONLY_ENVELOPE_DELIVERABLE_DECLARED',
          skill: contract.skill,
          subroutine: contract.subroutine,
          outputKey: key
        }]
      : [];
  });
}

function subroutineFiles(): string[] {
  const skillsRoot = resolveInClaude('skills');
  return fs.readdirSync(skillsRoot, { withFileTypes: true }).flatMap((skillEntry): string[] => {
    if (!skillEntry.isDirectory() || skillEntry.name.startsWith('_')) return [];
    const subroutinesRoot = path.join(skillsRoot, skillEntry.name, 'subroutines');
    if (!fs.existsSync(subroutinesRoot)) return [];
    const pending = [subroutinesRoot];
    const files: string[] = [];
    while (pending.length > 0) {
      const directory = pending.pop() as string;
      for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        const entryPath = path.join(directory, entry.name);
        if (entry.isDirectory()) pending.push(entryPath);
        else if (entry.isFile() && entry.name.endsWith('.md')) files.push(entryPath);
      }
    }
    return files;
  }).sort();
}

export function scanLiveSubroutineOutputPostures(): SubroutineOutputPostureFinding[] {
  return subroutineFiles().flatMap((filePath): SubroutineOutputPostureFinding[] => {
    const relative = path.relative(resolveInClaude('skills'), filePath).split(path.sep).join('/');
    const [skill, ...subroutineParts] = relative.replace(/\.md$/, '').split('/');
    const subroutine = subroutineParts.slice(1).join('/');
    const frontmatter = extractFrontmatter(fs.readFileSync(filePath, 'utf8'));
    if (!frontmatter || isFrontmatterError(frontmatter)) return [];
    return checkSubroutineOutputPosture({
      skill,
      subroutine,
      outputMode: frontmatter.handoff_output_mode,
      outputs: frontmatter.outputs
    });
  });
}
