export type IntegrationStatus = 'active' | 'planned' | 'disabled';

export interface IntegrationProfileConfig {
  env_file?: string;
  credentials: {
    api_key_env: string;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface IntegrationAuthConfig {
  base_path: string;
  required_scopes: string[];
  base_urls: Record<string, string>;
  exchange_path?: string;
  token_field?: string;
}

export interface IntegrationCliConfig {
  package: string;
  binary: string;
  pinned_version: string;
  setup_doc: 'SETUP.md';
}

export interface IntegrationConfig {
  integration: string;
  status: IntegrationStatus;
  profiles?: Record<string, IntegrationProfileConfig>;
  auth?: IntegrationAuthConfig;
  commands?: string[];
  cli?: IntegrationCliConfig;
  settings?: Record<string, unknown>;
}

export interface ResolvedProfile {
  name: string;
  apiKey: string | null;
  apiKeyEnv: string;
  envValues: Record<string, string>;
  missingCredentialEnv: string | null;
  config: IntegrationProfileConfig;
}

export interface IntegrationContext {
  integration: string;
  profile: string;
  args: Record<string, string | boolean>;
  artifactDir: string;
  apiKey: string | null;
  apiKeyEnv?: string;
  envValues: Record<string, string>;
  settings: Record<string, unknown>;
  missingCredentialEnv: string | null;
  baseUrl?: string;
  basePath?: string;
  requiredScopes?: string[];
  agentToken?: string;
  grantedScopes?: string[];
  config: IntegrationConfig;
}

export interface ExchangePayloadBuilderInput {
  apiKey: string;
  scopes: string[];
  settings: Record<string, unknown>;
  profile: string;
  envValues: Record<string, string>;
  config: IntegrationConfig;
}

export interface ResolveArtifactIdInput {
  settings: Record<string, unknown>;
  profile: string;
  envValues: Record<string, string>;
  config: IntegrationConfig;
}

export type IntegrationCommandResult = Record<string, unknown>;
export type IntegrationCommand = (ctx: IntegrationContext) => Promise<IntegrationCommandResult>;
export type IntegrationCommandPreparer = (ctx: IntegrationContext) => Promise<IntegrationCommand>;

export interface IntegrationModule {
  integration: string;
  commands: Record<string, IntegrationCommand>;
  writeCommands: string[];
  artifactScopedCommands?: string[];
  credentialTolerantCommands?: string[];
  preSessionCommandPreparers?: Record<string, IntegrationCommandPreparer>;
  buildExchangePayload?: (input: ExchangePayloadBuilderInput) => Record<string, unknown>;
  resolveArtifactId?: (input: ResolveArtifactIdInput) => string;
}

export interface IntegrationRegistryEntry {
  config: IntegrationConfig;
  module: IntegrationModule | null;
}
