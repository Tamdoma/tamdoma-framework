import { generateAnthropic } from "./anthropic";
import { generateReplay } from "./replay";

export type GenerationRequest = {
  prompt: string;
  system: string;
  seed: string;
  temperature: number;
  max_tokens: number;
  banned_tokens: string[];
  logit_bias: Record<string, number>;
};

export type GenerationResult = {
  text: string;
  model_id: string;
  model_version_snapshot: string;
  wall_clock_seconds: number;
};

export type ProviderName = "anthropic" | "replay";

export async function generate(request: GenerationRequest, provider: ProviderName = providerFromEnv()): Promise<GenerationResult> {
  return provider === "replay"
    ? generateReplay(request)
    : generateAnthropic(request);
}

export function providerFromEnv(): ProviderName {
  return process.env.LLM_PROVIDER === "replay" ? "replay" : "anthropic";
}
