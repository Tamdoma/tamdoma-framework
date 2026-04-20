/**
 * STATE TRANSITION VALIDATOR
 *
 * Ensures state changes follow valid paths.
 */

import * as fs from 'fs';
import * as path from 'path';
import { resolveInClaude } from '../infrastructure/paths';
import { normalizeNewlines } from '../infrastructure/frontmatter-utils';

// Try to load js-yaml, fall back to basic parsing if not available
let yaml: { load: (str: string) => unknown } | null = null;
try {
  yaml = require('js-yaml');
} catch (e) {
  yaml = {
    load: function(content: string): Record<string, unknown> {
      const result: Record<string, unknown> = {};
      const lines = content.split('\n');
      for (const line of lines) {
        const match = line.match(/^([^:]+):\s*(.*)$/);
        if (match) {
          let value: unknown = match[2].trim();
          if (value === 'true') value = true;
          else if (value === 'false') value = false;
          else if (value === 'null' || value === '') value = null;
          result[match[1].trim()] = value;
        }
      }
      return result;
    }
  };
}

interface StateMachineDef {
  states: Record<string, StateDef>;
  [key: string]: unknown;
}

interface StateDef {
  can_transition_to?: string[];
  [key: string]: unknown;
}

interface TransitionResult {
  allowed: boolean;
  message: string;
}

/**
 * Load state machine definition
 */
export function loadStateMachine(): StateMachineDef | null {
  const smPath = resolveInClaude('workflow', 'state-machine.json');
  try {
    return JSON.parse(fs.readFileSync(smPath, 'utf8')) as StateMachineDef;
  } catch (e) {
    return null;
  }
}

/**
 * Extract workflow_state from state content
 * Note: workflow_state tracks state machine states (ready, phase_active, etc.)
 *       while phase tracks blueprint phase names (wireframes, content-writing, etc.)
 */
function extractWorkflowState(content: string): string | null {
  const normalized = normalizeNewlines(content);
  const match = normalized.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return null;

  try {
    const frontmatter = yaml!.load(match[1]) as Record<string, unknown>;
    // Use workflow_state for state machine validation
    // Fall back to phase for backwards compatibility
    return (frontmatter.workflow_state as string) || (frontmatter.phase as string);
  } catch (e) {
    return null;
  }
}

/**
 * Extract phase from state content (for blueprint phase tracking)
 * @deprecated Use extractWorkflowState for state machine validation
 */
function extractPhase(content: string): string | null {
  const normalized = normalizeNewlines(content);
  const match = normalized.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return null;

  try {
    const frontmatter = yaml!.load(match[1]) as Record<string, unknown>;
    return frontmatter.phase as string;
  } catch (e) {
    return null;
  }
}

/**
 * Validate state transition
 * Uses workflow_state field for state machine validation (ready, phase_active, etc.)
 * Blueprint phase names are validated separately by validate-phase-sequence.js
 */
export function validateStateTransition(previousContent: string, newContent: string): TransitionResult {
  const sm = loadStateMachine();

  // If no state machine defined, allow all transitions
  if (!sm) {
    return { allowed: true, message: 'No state machine defined - allowing' };
  }

  const prevState = extractWorkflowState(previousContent);
  const newState = extractWorkflowState(newContent);

  // If state unchanged, allow
  if (prevState === newState) {
    return { allowed: true, message: 'Workflow state unchanged' };
  }

  // If no previous state (new file or null), allow
  if (!prevState) {
    return { allowed: true, message: 'Initial state' };
  }

  // Check if transition is valid
  const prevStateDef = sm.states[prevState];
  if (!prevStateDef) {
    return { allowed: true, message: 'Unknown previous state - allowing' };
  }

  const allowed = prevStateDef.can_transition_to || [];
  if (!allowed.includes(newState!)) {
    return {
      allowed: false,
      message: `BLOCKED: Invalid transition "${prevState}" → "${newState}"\n` +
               `Valid transitions from "${prevState}": ${allowed.join(', ')}`
    };
  }

  return {
    allowed: true,
    message: `Valid transition: "${prevState}" → "${newState}"`
  };
}

/**
 * Get valid next states
 */
export function getValidNextStates(currentPhase: string): string[] {
  const sm = loadStateMachine();
  if (!sm) return [];
  const state = sm.states[currentPhase];
  return state ? state.can_transition_to || [] : [];
}
