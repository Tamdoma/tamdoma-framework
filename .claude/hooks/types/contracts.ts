export const MANIFEST_INPUT_TYPES = ['string', 'path', 'boolean', 'number', 'integer', 'array', 'enum', 'object'] as const;
export const MANIFEST_PATH_CLASSES = ['workspace-artifact-root', 'write-destination'] as const;

export type ManifestInputType = (typeof MANIFEST_INPUT_TYPES)[number];
export type ManifestPathClass = (typeof MANIFEST_PATH_CLASSES)[number];

export interface ManifestEntry {
  key: string;
  type: ManifestInputType;
  description?: string;
  path_class?: ManifestPathClass;
  values?: string[];
  items_type?: string;
  source?: string;
  /** integer/number lower bound */
  minimum?: number;
  /** path or array-of-path items must exist and be non-empty files */
  nonempty?: boolean;
  /** declared fallback used to resolve cross-input bounds; never written back */
  default?: unknown;
  /** array key: its length is bounded by the resolved integer input it names */
  max_items_from?: string;
}

export interface ManifestVariant {
  when: Record<string, unknown>;
  required?: ManifestEntry[];
}

export interface OneOfGroup {
  mode: 'any_of' | 'exactly_one' | 'at_most_one';
  keys: string[];
  description?: string;
  when_mode?: string[];
}

export interface InputManifest {
  required?: ManifestEntry[];
  optional?: ManifestEntry[];
  variants?: ManifestVariant[];
  one_of?: OneOfGroup[];
}

export interface ProducesDeliverableConsumerBinding {
  skill: string;
  input: string;
  shared_state?: never;
}

export interface ProducesSharedStateConsumerBinding {
  skill: string;
  input?: never;
  shared_state: {
    stored_field: string;
    record_field: string;
  };
}

export type ProducesConsumerBinding = ProducesDeliverableConsumerBinding | ProducesSharedStateConsumerBinding;

export interface ProducesEntry {
  key: string;
  output_path_pattern?: string;
  format?: string;
  description?: string;
  consumers?: ProducesConsumerBinding[];
}

export type SkillOutputType = 'artifact' | 'log';

export interface SkillContract {
  name: string;
  category: string;
  outputType: SkillOutputType | null;
  inputs: InputManifest | null;
  produces: ProducesEntry[] | null;
  workspace: string | null;
  libraries: unknown;
}

interface OperatorInvariantDeclarationBase {
  id: string;
  declared_at: {
    phase: string;
    skill?: string;
    scope?: string;
  };
  applies_to?: {
    from_phase?: string;
    phases?: string[];
    skills?: string[];
    scopes?: string[];
  };
  verify_recipe:
    | {
      kind: 'artifact-matrix';
      targets: string[];
    }
    | {
      kind: 'artifact-presence';
      path: string;
    };
  path: string;
}

export type OperatorInvariantDeclaration =
  | (OperatorInvariantDeclarationBase & {
    status: 'active';
    superseded_by?: never;
  })
  | (OperatorInvariantDeclarationBase & {
    status: 'superseded';
    superseded_by: string;
  });

export interface HandoffObject {
  $schema?: string;
  id: string;
  skill?: string;
  mode?: string;
  objective?: string;
  blueprint?: string;
  phase?: string;
  scope?: string;
  route?: string;
  inputs?: Record<string, unknown>;
  outputs?: {
    log_path?: string;
    deliverable_dir?: string;
    scratch_dir?: string;
    business_paths?: string[];
    edit_evidence?: unknown;
  };
  operator_invariant_refs?: string[];
  fidelity_sources?: unknown;
  work?: {
    items?: unknown[];
    batchId?: string;
    parallel_max?: number;
  };
  options?: unknown;
  user_confirmation?: {
    proceed: boolean;
    confirmed_at?: string;
    [key: string]: unknown;
  };
  delta?: {
    enabled?: boolean;
    reason?: string;
    base_handoff_id?: string;
    revision_id?: string | null;
    items_in_scope?: unknown;
    items_excluded?: unknown;
    apply_to?: string;
    selection_reason?: string;
    generated_at?: string;
    context_sources?: unknown;
  };
  verified_inputs?: string[];
  skipped_phases?: string[];
  [key: string]: unknown;
}

export type ResolverStatus = 'RESOLVED' | 'AMBIGUOUS' | 'MISSING';

export type ResolverSource =
  | 'cli_arg'
  | 'existing_handoff'
  | 'blueprint_phase'
  | 'blueprint_binding'
  | 'user_overlay'
  | 'skill_manifest'
  | 'skill_dependencies'
  | 'canonical_path'
  | 'shared_business'
  | 'resolver_skip'
  | 'project_binding'
  | 'handoff_contract';

export type ResolverAmbiguityReason =
  | 'multiple_candidates'
  | 'invalid_overlay_missing_on_disk'
  | 'no_contract_for_shared_business_candidate'
  | 'invalid_overlay_path_security';

export interface ResolverField {
  key: string;
  status: ResolverStatus;
  source: ResolverSource;
  value?: unknown;
  verification_required: boolean;
  reason?: ResolverAmbiguityReason | string;
  candidates?: string[];
  producer_skill?: string | null;
}

export interface VerificationAction {
  key: string;
  action: string;
  target: string;
  reason: string;
}

export interface OrchestratorNextStep {
  type: string;
  field?: string;
  fields?: string[];
  producer_skill?: string | null;
  candidates?: string[];
  message?: string;
}

export interface UserOverlay {
  objective?: string;
  route?: string;
  inputs?: Record<string, unknown>;
  outputs?: HandoffObject['outputs'];
  libraries?: HandoffObject['libraries'];
  fidelity_sources?: unknown;
  work?: HandoffObject['work'];
  options?: unknown;
  delta?: HandoffObject['delta'];
}

export interface ResolverReport {
  status: ResolverStatus;
  draft_handoff: HandoffObject;
  resolved_fields: ResolverField[];
  ambiguous_fields: ResolverField[];
  missing_fields: ResolverField[];
  verification_actions: VerificationAction[];
  orchestrator_next_steps: OrchestratorNextStep[];
}
