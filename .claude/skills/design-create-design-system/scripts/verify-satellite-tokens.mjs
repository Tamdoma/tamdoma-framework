import { readFile, realpath } from 'node:fs/promises';

import { loadSatelliteTokens } from '../../../workspaces/seo/satellite-network/lib/satellite-tokens.mjs';

function pathFromArgs(args, flag) {
  const flagIndex = args.indexOf(flag);
  if (flagIndex < 0 || typeof args[flagIndex + 1] !== 'string' || args[flagIndex + 1].length === 0) {
    const code = flag === '--canonical-path' ? 'SATELLITE_TOKEN_PATH_DIVERGENCE' : 'SATELLITE_TOKEN_SCHEMA_DRIFT';
    throw new Error(`HALT: ${code}: missing ${flag}`);
  }
  return args[flagIndex + 1];
}

async function assertSameFileIdentity(tokensPath, canonicalPath) {
  const identities = await Promise.allSettled([realpath(tokensPath), realpath(canonicalPath)]);
  if (identities[0].status !== 'fulfilled' || identities[1].status !== 'fulfilled' || identities[0].value !== identities[1].value) {
    throw new Error(`HALT: SATELLITE_TOKEN_PATH_DIVERGENCE: ${tokensPath} != ${canonicalPath}`);
  }
}

async function main() {
  const args = process.argv.slice(2);
  const tokensPath = pathFromArgs(args, '--tokens-path');
  const canonicalPath = pathFromArgs(args, '--canonical-path');
  await assertSameFileIdentity(tokensPath, canonicalPath);
  const yamlText = await readFile(tokensPath, 'utf8');
  loadSatelliteTokens(yamlText, tokensPath);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
