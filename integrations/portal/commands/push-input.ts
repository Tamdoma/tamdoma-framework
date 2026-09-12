import fs from 'node:fs/promises';
import path from 'node:path';

export class PortalPushInputError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'PortalPushInputError';
    this.code = code;
  }
}

export async function resolvePushInput(args: Record<string, string | boolean>): Promise<unknown> {
  const inputArgument = typeof args.input === 'string' ? args.input.trim() : '';
  if (!inputArgument) {
    throw new PortalPushInputError(
      'PORTAL_INPUT_REQUIRED',
      'Push commands require --input <path> naming the JSON payload file.'
    );
  }
  const inputPath = path.resolve(inputArgument);
  let raw: string;
  try {
    raw = await fs.readFile(inputPath, 'utf8');
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new PortalPushInputError(
      'PORTAL_INPUT_UNREADABLE',
      `Cannot read --input file "${inputPath}": ${message}`
    );
  }
  try {
    return JSON.parse(raw) as unknown;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new PortalPushInputError(
      'PORTAL_INPUT_INVALID_JSON',
      `Cannot parse --input file "${inputPath}" as JSON: ${message}`
    );
  }
}
