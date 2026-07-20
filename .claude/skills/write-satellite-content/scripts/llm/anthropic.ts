import type { GenerationRequest, GenerationResult } from "./provider";

type AnthropicMessage = {
  content: Array<{ text: string }>;
  model: string;
};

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
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL_ID ?? "claude-opus-4-7",
      max_tokens: request.max_tokens,
      temperature: request.temperature,
      system: request.system,
      messages: [
        {
          role: "user",
          content: request.prompt
        }
      ]
    })
  });
  const body = await response.text();
  if (!response.ok) {
    throw new Error(`ANTHROPIC_GENERATE_FAILED status=${response.status} body=${body}`);
  }

  const parsed = JSON.parse(body) as AnthropicMessage;
  return {
    text: parsed.content.map((item) => item.text).join(""),
    model_id: parsed.model,
    model_version_snapshot: parsed.model,
    wall_clock_seconds: (Date.now() - started) / 1000
  };
}
