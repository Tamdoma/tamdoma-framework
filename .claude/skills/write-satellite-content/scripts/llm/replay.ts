import * as fs from "node:fs";
import * as path from "node:path";
import { canonicalJson, sha256 } from "../content-weaver-contract";
import { generateAnthropic } from "./anthropic";
import type { GenerationEvidence, GenerationRequest, GenerationResult } from "./provider";

type ReplayEntry = {
  text: string;
  model_id: string;
  model_version_snapshot: string;
  wall_clock_seconds: number;
  evidence: GenerationEvidence;
};

type ReplayCache = Record<string, ReplayEntry>;

export function replayKey(request: GenerationRequest): string {
  return sha256(canonicalJson({
    prompt: request.prompt,
    system: request.system,
    seed: request.seed,
    max_tokens: request.max_tokens,
    banned_tokens: request.banned_tokens
  }));
}

export async function generateReplay(request: GenerationRequest): Promise<GenerationResult> {
  const cachePath = process.env.LLM_REPLAY_CACHE_PATH ?? ".claude/skills/write-satellite-content/test/fixtures/llm/replay-cache.json";
  const cache = JSON.parse(fs.readFileSync(cachePath, "utf8")) as ReplayCache;
  const key = replayKey(request);
  const entry = cache[key];
  if (entry === undefined && process.env.LLM_CAPTURE === "1") {
    return captureReplayResponse(cachePath, request);
  }
  if (entry === undefined) {
    throw new Error(`LLM_REPLAY_CACHE_MISS key=${key} prompt=${request.prompt}`);
  }
  return entry;
}

export async function captureReplayResponse(
  cachePath: string,
  request: GenerationRequest,
  liveGenerate: (request: GenerationRequest) => Promise<GenerationResult> = generateAnthropic
): Promise<GenerationResult> {
  const response = await liveGenerate(request);
  writeReplayResponse(cachePath, request, response);
  return response;
}

export function writeReplayResponse(cachePath: string, request: GenerationRequest, response: ReplayEntry): void {
  const absolute = path.resolve(cachePath);
  const cache = fs.existsSync(absolute) ? JSON.parse(fs.readFileSync(absolute, "utf8")) as ReplayCache : {};
  cache[replayKey(request)] = response;
  fs.mkdirSync(path.dirname(absolute), { recursive: true });
  fs.writeFileSync(absolute, `${JSON.stringify(cache, null, 2)}\n`);
}

async function main(): Promise<void> {
  const requestPath = process.argv[2];
  const cachePath = process.argv[3] ?? process.env.LLM_REPLAY_CACHE_PATH ?? ".claude/skills/write-satellite-content/test/fixtures/llm/replay-cache.json";
  const capture = process.argv.includes("--capture") || process.env.LLM_CAPTURE === "1";
  if (requestPath === undefined) {
    throw new Error("MISSING_INPUT: request_json_path");
  }
  const request = JSON.parse(fs.readFileSync(requestPath, "utf8")) as GenerationRequest;
  const result = capture
    ? await captureReplayResponse(cachePath, request)
    : await generateReplay(request);
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
}

if (require.main === module) {
  void main();
}
