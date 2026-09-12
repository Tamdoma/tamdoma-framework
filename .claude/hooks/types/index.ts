/**
 * SHARED TYPE DEFINITIONS
 *
 * Central type definitions for the Tamdoma hook system.
 * All hook modules should import types from here.
 */

// ============================================================================
// Hook Protocol Types
// ============================================================================

export type LogLevel = 'NOTICE' | 'WARN' | 'BLOCK' | 'INFO' | 'ERROR';
export type HookEventName = 'PreToolUse' | 'PostToolUse' | 'SubagentStart' | 'UserPromptSubmit';

export interface HookStdinData {
  toolName: string;
  toolInput: Record<string, unknown>;
  toolOutput: string;
  sessionId: string | null;
  raw: Record<string, unknown>;
}

export interface HookSpecificOutput {
  hookEventName: HookEventName;
  permissionDecision?: string;
  updatedInput?: Record<string, unknown>;
  additionalContext?: string;
}

export interface HookOutput {
  systemMessage?: string;
  hookSpecificOutput: HookSpecificOutput;
}

// ============================================================================
// Enforcement Types
// ============================================================================

export interface DiagnosticEntry {
  code: string;
  message: string;
  meta?: Record<string, unknown>;
}

export interface RuleResult {
  blocks: DiagnosticEntry[];
  warnings: DiagnosticEntry[];
  notices: DiagnosticEntry[];
  updatedInput: Record<string, unknown> | null;
  continueOnBlock?: boolean;
}

export interface EnforcementResult {
  allowed: boolean;
  blocks: DiagnosticEntry[];
  warnings: DiagnosticEntry[];
  notices: DiagnosticEntry[];
  updatedInput: Record<string, unknown> | null;
}

export interface RuleAppliesTo {
  tools?: string[];
  phase?: 'pre' | 'post' | '*';
}

export interface Rule {
  id: string;
  appliesTo: RuleAppliesTo;
  run: (invocation: NormalizedInvocation, ctx: EnforcementContext) => RuleResult | null | Promise<RuleResult | null>;
}

export interface EnforcementContext {
  phase: 'pre' | 'post';
  sessionId: string | null;
  state?: HookState;
}

// ============================================================================
// Invocation Types
// ============================================================================

export interface NormalizedInvocation {
  tool: string;
  skillName: string | null;
  skillNameFromText: string | null;
  subagentType: string | null;
  taskPrompt: string | null;
  handoffPath: string | null;
  handoff: ParsedHandoff | null;
  skillPath: string | null;
  filePath: string | null;
  content: string | null;
  model: string | null;
  command: string | null;
  raw: Record<string, unknown>;
}

// ============================================================================
// Gate Types
// ============================================================================

export type GateType =
  | 'spawn_gate'
  | 'checkpoint_gate'
  | 'pending_halt'
  | 'parallel_override'
  | 'pending_log_read';

export type GateClearOn = 'consumed' | 'expired' | 'manual';

export type GateStatusValue = 'active' | 'pending' | 'consumed' | 'expired' | 'cleared';

export interface GateTypeDef {
  clearOn: GateClearOn;
  ttlKey: string | null;
  description: string;
}

export interface Gate {
  type: GateType;
  status: GateStatusValue;
  clearOn: GateClearOn;
  createdAt: number;
  expiresAt: number | null;
  metadata: Record<string, unknown>;
  consumedAt?: number;
  clearedAt?: number;
  clearReason?: string;
  updatedAt?: number;
}

// ============================================================================
// Skill Registry Types
// ============================================================================

export interface SkillEntry {
  name: string;
  path: string;
  prefix: string;
  aliases?: string[];
  triggers?: string[];
  terms?: string[];
  inputs?: SkillInput[];
  libraries?: SkillLibrary[];
}

export interface SkillInput {
  name: string;
  required: boolean;
  source?: string;
}

export interface SkillLibrary {
  name: string;
  path: string;
}

export interface SkillRegistry {
  skills: SkillEntry[];
  byName: Map<string, SkillEntry>;
  byAlias: Map<string, SkillEntry>;
}

// ============================================================================
// Hook State Types
// ============================================================================

export interface HookState {
  toolCallCount: number;
  pendingLogRead: PendingLogRead | null;
  lastTaskArtifact: string | null;
  spawnGate: Gate | null;
  checkpointGate: Gate | null;
  pendingHalt: Gate | null;
  parallelOverride: Gate | null;
  intentGates: Record<string, IntentGate>;
  noticeStats: Record<string, NoticeStats>;
  [key: string]: unknown;
}

export interface PendingLogRead {
  logPath: string;
  setAt: number;
  toolCallsAtSet: number;
}

export interface IntentGate {
  gateId: string;
  skill: string;
  issuedAt: number;
  confirmedAt?: number;
}

export interface NoticeStats {
  count: number;
  lastEmitted: number;
}

// ============================================================================
// Handoff Types
// ============================================================================

export interface HandoffDelta {
  enabled: boolean;
  reason: 'revision' | 'followup' | 'retry';
  base_handoff_id: string;
  revision_id?: string | null;
  items_in_scope: string[];
  items_excluded?: string[];
  apply_to: string;
  selection_reason: string;
  generated_at: string;
  context_sources?: string[];
}

export interface ParallelOverride {
  reason: string;
  authorized_by: string;
  applies_to_round: string;
}

export interface HandoffOptions {
  parallel_override?: ParallelOverride;
}

export interface ParsedHandoff {
  id: string;
  skill: string;
  mode?: string;
  blueprint?: string;
  phase?: string;
  scope?: string;
  subroutines?: string[];
  inputs: Record<string, string>;
  outputs: HandoffOutputs;
  options?: HandoffOptions;
  user_confirmation?: {
    proceed: boolean;
    confirmed_at?: string;
    [key: string]: unknown;
  };
  delta?: HandoffDelta;
  [key: string]: unknown;
}

export interface HandoffOutputs {
  log_path: string;
  deliverable_path?: string;
  deliverable_dir?: string;
  ownership?: 'workspace' | 'shared';
}

// ============================================================================
// Frontmatter Types
// ============================================================================

export interface Frontmatter {
  [key: string]: unknown;
  _error?: string;
}

// ============================================================================
// Validation Types
// ============================================================================

export interface ValidationResult {
  allowed: boolean;
  message: string;
}

// ============================================================================
// Safe Require Types
// ============================================================================

export type SafeRequireErrorType =
  | 'SYNTAX_ERROR'
  | 'REFERENCE_ERROR'
  | 'MODULE_NOT_FOUND'
  | 'TYPE_ERROR'
  | 'RUNTIME_ERROR';

export interface SafeRequireResult {
  success: boolean;
  module: unknown;
  error: Error | null;
  errorType: SafeRequireErrorType | null;
  message: string | null;
}

export interface SafeRequireOptions {
  clearCache?: boolean;
  silent?: boolean;
}

