import * as fs from 'fs';
import * as path from 'path';
import { extractFrontmatter, isFrontmatterError } from '../infrastructure/frontmatter-utils';
import { resolveInClaude } from '../infrastructure/paths';
import { canonicalSubroutineMarkdownFiles } from '../infrastructure/subroutine-registry';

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

export function scanLiveSubroutineOutputPostures(resolutionRoot?: string): SubroutineOutputPostureFinding[] {
  return canonicalSubroutineMarkdownFiles(resolutionRoot).flatMap((entry): SubroutineOutputPostureFinding[] => {
    const frontmatter = extractFrontmatter(fs.readFileSync(entry.path, 'utf8'));
    if (!frontmatter || isFrontmatterError(frontmatter)) return [];
    return checkSubroutineOutputPosture({
      skill: entry.skill,
      subroutine: entry.subroutine,
      outputMode: frontmatter.handoff_output_mode,
      outputs: frontmatter.outputs
    });
  });
}
