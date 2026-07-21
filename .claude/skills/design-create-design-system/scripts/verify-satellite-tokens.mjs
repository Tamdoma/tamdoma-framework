import { readFile } from 'node:fs/promises';

import { loadSatelliteTokens } from '../../../workspaces/seo/satellite-network/lib/satellite-tokens.mjs';

function tokensPathFromArgs(args) {
  const flagIndex = args.indexOf('--tokens-path');
  if (flagIndex < 0 || typeof args[flagIndex + 1] !== 'string' || args[flagIndex + 1].length === 0) {
    throw new Error('HALT: SATELLITE_TOKEN_SCHEMA_DRIFT: missing --tokens-path');
  }
  return args[flagIndex + 1];
}

async function main() {
  const tokensPath = tokensPathFromArgs(process.argv.slice(2));
  const yamlText = await readFile(tokensPath, 'utf8');
  loadSatelliteTokens(yamlText, tokensPath);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
