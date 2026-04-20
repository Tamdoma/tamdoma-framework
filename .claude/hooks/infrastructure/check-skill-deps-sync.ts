/**
 * SKILL DEPENDENCIES SYNC CHECKER
 *
 * CLI utility to verify skill-dependencies.yaml stays in sync with actual skills.
 * Run manually before releases to detect stale entries.
 *
 * Usage: bun .claude/hooks/infrastructure/check-skill-deps-sync.ts
 */

import * as fs from 'fs';
import * as path from 'path';
import { repoRoot, resolveInClaude } from './paths';

// Try to load js-yaml
interface YamlLoader {
  load(content: string): Record<string, unknown>;
}

let yaml: YamlLoader | null;
try {
  yaml = require('js-yaml');
} catch {
  console.error('Warning: js-yaml not available. Install with: bun add js-yaml');
  console.error('Falling back to basic checks only.');
  yaml = null;
}

const DEPS_FILE = resolveInClaude('workflow', 'skill-dependencies.yaml');
const SKILLS_DIR = resolveInClaude('skills');
const AGENTS_DIR = resolveInClaude('agents');

function findSkills(): Set<string> {
  const skills = new Set<string>();

  function scanDir(dir: string): void {
    if (!fs.existsSync(dir)) return;

    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isDirectory()) {
        const skillPath = path.join(dir, entry.name, 'SKILL.md');
        if (fs.existsSync(skillPath)) {
          skills.add(entry.name);
        }
        scanDir(path.join(dir, entry.name));
      }
    }
  }

  scanDir(SKILLS_DIR);
  return skills;
}

function findAgents(): Set<string> {
  const agents = new Set<string>();

  function scanDir(dir: string): void {
    if (!fs.existsSync(dir)) return;

    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isDirectory()) {
        const agentPath = path.join(dir, entry.name, 'agent.md');
        if (fs.existsSync(agentPath)) {
          agents.add(entry.name);
        }
        scanDir(path.join(dir, entry.name));
      }
    }
  }

  scanDir(AGENTS_DIR);
  return agents;
}

interface DepsFile {
  input_producers?: Record<string, {
    producer_agent?: string;
    producer_skill?: string | string[];
    prerequisite?: string;
  }>;
  version?: string;
  last_updated?: string;
}

export function checkSync(): number {
  console.log('Skill Dependencies Sync Check');
  console.log('=============================\n');

  if (!fs.existsSync(DEPS_FILE)) {
    console.log('INFO: skill-dependencies.yaml not found. Nothing to check.');
    return 0;
  }

  let deps: DepsFile;
  if (yaml) {
    try {
      const content = fs.readFileSync(DEPS_FILE, 'utf8');
      deps = yaml.load(content) as DepsFile;
    } catch (e) {
      console.error(`ERROR: Failed to parse skill-dependencies.yaml: ${(e as Error).message}`);
      return 1;
    }
  } else {
    console.log('Skipping detailed checks (js-yaml not available)');
    return 0;
  }

  const existingSkills = findSkills();
  const existingAgents = findAgents();

  console.log(`Found ${existingSkills.size} skills`);
  console.log(`Found ${existingAgents.size} agents\n`);

  const warnings: string[] = [];
  const errors: string[] = [];

  if (deps.input_producers) {
    for (const [inputName, entry] of Object.entries(deps.input_producers)) {
      if (entry.producer_agent && !existingAgents.has(entry.producer_agent)) {
        errors.push(`${inputName}: producer_agent '${entry.producer_agent}' not found`);
      }

      if (entry.producer_skill) {
        const skills = Array.isArray(entry.producer_skill)
          ? entry.producer_skill
          : [entry.producer_skill];

        for (const skill of skills) {
          if (!existingSkills.has(skill)) {
            errors.push(`${inputName}: producer_skill '${skill}' not found`);
          }
        }
      }

      if (entry.prerequisite) {
        if (!deps.input_producers![entry.prerequisite]) {
          warnings.push(`${inputName}: prerequisite '${entry.prerequisite}' not defined in registry`);
        }
      }
    }
  }

  if (errors.length > 0) {
    console.log('ERRORS (missing references):');
    for (const error of errors) {
      console.log(`  - ${error}`);
    }
    console.log('');
  }

  if (warnings.length > 0) {
    console.log('WARNINGS:');
    for (const warning of warnings) {
      console.log(`  - ${warning}`);
    }
    console.log('');
  }

  if (errors.length === 0 && warnings.length === 0) {
    console.log('All references valid. Registry in sync.');
  }

  if (deps.version && deps.last_updated) {
    console.log(`\nRegistry version: ${deps.version}`);
    console.log(`Last updated: ${deps.last_updated}`);
  }

  return errors.length > 0 ? 1 : 0;
}

if (require.main === module) {
  const exitCode = checkSync();
  process.exit(exitCode);
}
