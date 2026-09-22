import { readFileSync } from "node:fs";
import { bannedWordSystemPrompt } from "./content-weaver-contract";

function readStringArray(filePath: string, key: string): string[] {
  let raw: string;
  try {
    raw = readFileSync(filePath, "utf8");
  } catch {
    throw new Error(`HALT: BANNED_WORD_LIST_NOT_FOUND: [${filePath}]`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(`HALT: BANNED_WORD_LIST_INVALID: [${filePath}] invalid JSON`);
  }
  const record = parsed as Record<string, unknown>;
  if (typeof record !== 'object' || record === null || Array.isArray(record)) {
    throw new Error(`HALT: BANNED_WORD_LIST_INVALID: [${filePath}] missing key [${key}]`);
  }
  if (!(key in record)) {
    throw new Error(`HALT: BANNED_WORD_LIST_INVALID: [${filePath}] missing key [${key}]`);
  }
  const value = record[key];
  if (!Array.isArray(value) || !value.every((item) => typeof item === "string")) {
    throw new Error(`HALT: BANNED_WORD_LIST_INVALID: [${filePath}] invalid key [${key}] (expected string[])`);
  }
  return value;
}

export function buildBannedWordFragment(bannedTokenPath: string, universalVoiceBansPath: string): { tokens: string[]; fragment: string } {
  const bannedTokens = readStringArray(bannedTokenPath, "banned_tokens");
  const universalPhrases = readStringArray(universalVoiceBansPath, "phrases");
  const tokens = Array.from(new Set([...bannedTokens, ...universalPhrases].map((token) => token.trim()).filter((token) => token.length > 0))).sort();
  return { tokens, fragment: bannedWordSystemPrompt(tokens, []) };
}

function main(): void {
  const [bannedTokenPath, universalVoiceBansPath] = process.argv.slice(2);
  if (!bannedTokenPath || !universalVoiceBansPath) {
    throw new Error("Usage: banned-word-fragment.ts <bannedTokenPath> <universalVoiceBansPath>");
  }
  try {
    process.stdout.write(`${JSON.stringify(buildBannedWordFragment(bannedTokenPath, universalVoiceBansPath))}\n`);
  } catch (error) {
    process.stderr.write(`${(error as Error).message}\n`);
    process.exit(1);
  }
}

if (require.main === module) {
  void main();
}
