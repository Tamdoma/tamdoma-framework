import { generateAnthropic } from "./anthropic";
import { generateReplay } from "./replay";

export type GenerationRequest = {
  prompt: string;
  system: string;
  seed: string;
  max_tokens: number;
  banned_tokens: string[];
};

export type GenerationEvidence =
  | { source: "anthropic"; requested_model: "claude-opus-5-5"; requested_effort: "low"; returned_model: string }
  | { source: "replay-fixture" };

export type GenerationResult = {
  text: string;
  model_id: string;
  model_version_snapshot: string;
  wall_clock_seconds: number;
  evidence: GenerationEvidence;
};

export class GenerationModelMismatchError extends Error {
  requested_model: "claude-opus-5-5";
  requested_effort: "low";
  returned_model: string;

  constructor(requested_model: "claude-opus-5-5", requested_effort: "low", returned_model: string) {
    super(`ANTHROPIC_MODEL_MISMATCH requested_model=${requested_model} requested_effort=${requested_effort} returned_model=${returned_model}`);
    this.name = "GenerationModelMismatchError";
    this.requested_model = requested_model;
    this.requested_effort = requested_effort;
    this.returned_model = returned_model;
  }
}

export type ProviderName = "anthropic" | "replay";

export async function generate(request: GenerationRequest, provider: ProviderName = providerFromEnv()): Promise<GenerationResult> {
  return provider === "replay"
    ? generateReplay(request)
    : generateAnthropic(request);
}

export function providerFromEnv(): ProviderName {
  return process.env.LLM_PROVIDER === "replay" ? "replay" : "anthropic";
}
