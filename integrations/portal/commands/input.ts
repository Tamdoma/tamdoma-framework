import fs from 'node:fs/promises';
import path from 'node:path';

export class PortalInputError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'PortalInputError';
    this.code = code;
  }
}

export function requireArg(args: Record<string, string | boolean>, name: string): string {
  const raw = args[name];
  const value = typeof raw === 'string' ? raw.trim() : '';
  if (!value) {
    throw new PortalInputError('PORTAL_ARG_REQUIRED', `Missing required argument --${name}`);
  }
  return value;
}

export async function readJsonInput(args: Record<string, string | boolean>): Promise<unknown> {
  const inputArg = typeof args.input === 'string' ? args.input.trim() : '';
  if (!inputArg) {
    throw new PortalInputError('PORTAL_INPUT_REQUIRED', 'Missing required argument --input <path>');
  }
  const inputPath = path.resolve(inputArg);
  let text: string;
  try {
    text = await fs.readFile(inputPath, 'utf8');
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new PortalInputError('PORTAL_INPUT_UNREADABLE', `Cannot read --input file "${inputPath}": ${message}`);
  }
  try {
    return JSON.parse(text);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new PortalInputError('PORTAL_INPUT_INVALID_JSON', `--input file "${inputPath}" is not valid JSON: ${message}`);
  }
}
