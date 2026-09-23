import { GenerationModelMismatchError } from "./provider";
import type { GenerationRequest, GenerationResult } from "./provider";

const ANTHROPIC_MODEL = "claude-opus-5-5";
const ANTHROPIC_EFFORT = "low";

export const RETURNED_MODEL_PATTERN = /^claude-opus-5-5(-\d{8})?$/;

export function isCompatibleReturnedModel(model: string): boolean {
  return RETURNED_MODEL_PATTERN.test(model);
}

export type AnthropicRequestBody = {
  model: "claude-opus-5-5";
  max_tokens: number;
  system: string;
  messages: [{ role: "user"; content: string }];
  output_config: { effort: "low" };
};

export function buildAnthropicRequestBody(request: GenerationRequest): AnthropicRequestBody {
  return {
    model: ANTHROPIC_MODEL,
    max_tokens: request.max_tokens,
    system: request.system,
    messages: [
      {
        role: "user",
        content: request.prompt
      }
    ],
    output_config: { effort: ANTHROPIC_EFFORT }
  };
}

type AnthropicMessage = {
  content: Array<{ type: string; text?: string }>;
  model: string;
};

export function mapAnthropicText(message: AnthropicMessage): string {
  const textBlocks = message.content.filter((block) => block.type === "text");
  if (textBlocks.length === 0) {
    throw new Error(`ANTHROPIC_NO_TEXT_BLOCKS model=${message.model} block_types=${message.content.map((block) => block.type).join(",")}`);
  }
  return textBlocks.map((block) => block.text ?? "").join("");
}

export async function generateAnthropic(request: GenerationRequest): Promise<GenerationResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (apiKey === undefined || apiKey.length === 0) {
    throw new Error("ANTHROPIC_API_KEY_MISSING");
  }

  const started = Date.now();
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
      "x-api-key": apiKey
    },
    body: JSON.stringify(buildAnthropicRequestBody(request))
  });
  const body = await response.text();
  if (!response.ok) {
    throw new Error(`ANTHROPIC_GENERATE_FAILED status=${response.status} body=${body}`);
  }

  const parsed = JSON.parse(body) as AnthropicMessage;
  const text = mapAnthropicText(parsed);
  if (!isCompatibleReturnedModel(parsed.model)) {
    throw new GenerationModelMismatchError(ANTHROPIC_MODEL, ANTHROPIC_EFFORT, parsed.model);
  }
  return {
    text,
    model_id: parsed.model,
    model_version_snapshot: parsed.model,
    wall_clock_seconds: (Date.now() - started) / 1000,
    evidence: {
      source: "anthropic",
      requested_model: ANTHROPIC_MODEL,
      requested_effort: ANTHROPIC_EFFORT,
      returned_model: parsed.model
    }
  };
}
