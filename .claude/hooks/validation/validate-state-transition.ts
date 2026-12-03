/**
 * STATE TRANSITION VALIDATOR
 *
 * Ensures state changes follow valid paths.
 */

import * as fs from 'fs';
import { resolveInClaude } from '../infrastructure/paths';
import { extractFrontmatter, isFrontmatterError } from '../infrastructure/frontmatter-utils';
import { emitFrontmatterParseWarning } from '../infrastructure/hook-logger';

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
  } catch {
    return null;
  }
}

/**
 * Extract workflow_state from state content
 * Note: workflow_state tracks state machine states (ready, phase_active, etc.)
 *       while phase tracks blueprint phase names (wireframes, content-writing, etc.)
 */
function extractWorkflowState(content: string, source: string): string | null {
  const frontmatter = extractFrontmatter(content);
  if (!frontmatter || isFrontmatterError(frontmatter)) {
    emitFrontmatterParseWarning(
      source,
      frontmatter ? frontmatter._error : 'missing frontmatter fence'
    );
    return null;
  }
  // workflow_state drives state machine validation; phase is the backwards-compatible fallback
  return (frontmatter.workflow_state as string) || (frontmatter.phase as string);
}

/**
 * Validate state transition
 * Uses workflow_state field for state machine validation (ready, phase_active, etc.)
 * Blueprint phase names are validated separately by validate-phase-sequence.js
 */
export function validateStateTransition(
  previousContent: string,
  newContent: string,
  statePath: string
): TransitionResult {
  const sm = loadStateMachine();

  if (!sm) {
    return { allowed: true, message: 'No state machine defined - allowing' };
  }

  const prevState = extractWorkflowState(previousContent, statePath);
  const newState = extractWorkflowState(newContent, statePath);

  if (prevState === newState) {
    return { allowed: true, message: 'Workflow state unchanged' };
  }

  if (!prevState) {
    return { allowed: true, message: 'Initial state' };
  }

  const prevStateDef = sm.states[prevState];
  if (!prevStateDef) {
    return { allowed: true, message: 'Unknown previous state - allowing' };
  }

  const allowed = prevStateDef.can_transition_to || [];
  if (!allowed.includes(newState!)) {
    return {
      allowed: false,
      message: `[tamdoma][BLOCK][state-transition] BLOCKED: Invalid transition "${prevState}" → "${newState}"\n` +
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
