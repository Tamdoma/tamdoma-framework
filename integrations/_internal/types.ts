export type IntegrationStatus = 'active' | 'planned' | 'disabled';

export interface IntegrationProfileConfig {
  base_url: string;
  env_file?: string;
  credentials: {
    api_key_env: string;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface IntegrationAgentApiConfig {
  base_path: string;
  required_scopes: string[];
}

export interface IntegrationConfig {
  integration: string;
  status: IntegrationStatus;
  profiles: Record<string, IntegrationProfileConfig>;
  agent_api: IntegrationAgentApiConfig;
  app: Record<string, unknown>;
}

export interface ResolvedProfile {
  name: string;
  baseUrl: string;
  apiKey: string | null;
  apiKeyEnv: string;
  envValues: Record<string, string>;
  missingCredentialEnv: string | null;
  config: IntegrationProfileConfig;
}

export interface IntegrationContext {
  integration: string;
  profile: string;
  baseUrl: string;
  basePath: string;
  args: Record<string, string | boolean>;
  artifactDir: string;
  requiredScopes: string[];
  apiKey: string | null;
  apiKeyEnv: string;
  envValues: Record<string, string>;
  appConfig: Record<string, unknown>;
  missingCredentialEnv: string | null;
  agentToken?: string;
  grantedScopes?: string[];
  config: IntegrationConfig;
}

export interface ExchangePayloadBuilderInput {
  apiKey: string;
  scopes: string[];
  appConfig: Record<string, unknown>;
  profile: string;
  envValues: Record<string, string>;
  config: IntegrationConfig;
}

export interface ResolveArtifactIdInput {
  appConfig: Record<string, unknown>;
  profile: string;
  envValues: Record<string, string>;
  config: IntegrationConfig;
}

export type IntegrationCommandResult = Record<string, unknown>;
export type IntegrationCommand = (ctx: IntegrationContext) => Promise<IntegrationCommandResult>;

export interface IntegrationModule {
  integration: string;
  commands: Record<string, IntegrationCommand>;
  writeCommands: string[];
  degradedCommands?: string[];
  artifactScopedCommands?: string[];
  buildExchangePayload: (input: ExchangePayloadBuilderInput) => Record<string, unknown>;
  resolveArtifactId?: (input: ResolveArtifactIdInput) => string;
}
