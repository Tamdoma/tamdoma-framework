import * as fs from 'fs';
import * as path from 'path';
import { resolveInClaude } from '../infrastructure/paths';
import {
  createHandoffValidationContext,
  validateHandoffSchema,
  type HandoffValidationResult
} from './validate-handoff-schema';

export type HandoffFixtureFindingCode =
  | 'HANDOFF_FIXTURE_JSON_INVALID'
  | 'HANDOFF_FIXTURE_CANONICAL_INVALID'
  | 'HANDOFF_INVALID_FIXTURE_CANONICAL_VALID';

interface HandoffFixtureObservationBase {
  filePath: string;
  skill: string;
  expectedInvalid: boolean;
}

export type HandoffFixtureObservation =
  | (HandoffFixtureObservationBase & { status: 'parsed'; validation: HandoffValidationResult })
  | (HandoffFixtureObservationBase & { status: 'json-invalid'; parseError: string });

export interface HandoffFixtureFinding {
  code: HandoffFixtureFindingCode;
  severity: 'error' | 'warning';
  filePath: string;
  skill: string;
  details: string[];
}

function findingSeverity(skill: string): 'error' | 'warning' {
  return skill === 'dev-lens-connector' || skill === 'admin-activate-partner' ? 'error' : 'warning';
}

export function checkHandoffFixtures(observations: HandoffFixtureObservation[]): HandoffFixtureFinding[] {
  return observations.flatMap((observation): HandoffFixtureFinding[] => {
    const base = {
      severity: findingSeverity(observation.skill),
      filePath: observation.filePath,
      skill: observation.skill
    };
    if (observation.status === 'json-invalid') {
      return [{
        ...base,
        code: 'HANDOFF_FIXTURE_JSON_INVALID',
        details: [observation.parseError]
      }];
    }
    const validation = observation.validation;
    if (!observation.expectedInvalid && !validation.valid) {
      return [{
        ...base,
        code: 'HANDOFF_FIXTURE_CANONICAL_INVALID',
        details: validation.errors
      }];
    }
    if (observation.expectedInvalid && validation.valid) {
      return [{
        ...base,
        code: 'HANDOFF_INVALID_FIXTURE_CANONICAL_VALID',
        details: []
      }];
    }
    return [];
  });
}

function discoverHandoffFixturePaths(): string[] {
  const skillsRoot = resolveInClaude('skills');
  return fs.readdirSync(skillsRoot, { withFileTypes: true }).flatMap((skillEntry): string[] => {
    if (!skillEntry.isDirectory() || skillEntry.name.startsWith('_')) return [];
    const fixtureRoot = path.join(skillsRoot, skillEntry.name, 'fixtures', 'handoffs');
    if (!fs.existsSync(fixtureRoot)) return [];
    return fs.readdirSync(fixtureRoot, { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
      .map((entry) => path.join(fixtureRoot, entry.name));
  }).sort();
}

export function scanLiveHandoffFixtures(): HandoffFixtureFinding[] {
  const skillsRoot = resolveInClaude('skills');
  const context = createHandoffValidationContext();
  const observations = discoverHandoffFixturePaths().map((fixturePath): HandoffFixtureObservation => {
    const relative = path.relative(skillsRoot, fixturePath).split(path.sep).join('/');
    const skill = relative.split('/')[0];
    let value: unknown;
    try {
      value = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      return {
        filePath: `.claude/skills/${relative}`,
        skill,
        expectedInvalid: path.basename(fixturePath).startsWith('invalid-'),
        status: 'json-invalid',
        parseError: error.message
      };
    }
    return {
      filePath: `.claude/skills/${relative}`,
      skill,
      expectedInvalid: path.basename(fixturePath).startsWith('invalid-'),
      status: 'parsed',
      validation: validateHandoffSchema(value, skill, context),
    };
  });
  return checkHandoffFixtures(observations);
}
