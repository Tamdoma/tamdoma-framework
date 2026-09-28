// Ambient declarations for untyped .mjs neighbors this skill imports.
declare module '*run-bootstrap.mjs' {
  export interface BootstrapInputs {
    persona_path: string;
    page_schema_path: string;
    design_tokens_path: string;
    geography: string;
    output_path: string;
    svg_only?: boolean;
  }
  export function runBootstrap(inputs: BootstrapInputs): Promise<void>;
  export function runBootstrapFromHandoff(handoffPath: string): Promise<void>;
}
declare module '*satellite-tokens.mjs' {
  export function loadSatelliteTokens(yamlText: string, sourcePath: string): unknown;
}
