import type { IntegrationModule } from '../_internal/types';
import doctor from './commands/doctor';
import mintKey from './commands/mint-key';
import project from './commands/project';
import pull from './commands/pull';
import resolve from './commands/resolve';
import rotateKey from './commands/rotate-key';
import { buildLensExchangePayload, resolveLensArtifactId } from './shared';

const lens: IntegrationModule = {
  integration: 'lens',
  commands: {
    doctor,
    'mint-key': mintKey,
    project,
    pull,
    resolve,
    'rotate-key': rotateKey
  },
  writeCommands: ['resolve', 'rotate-key'],
  artifactScopedCommands: ['pull'],
  credentialTolerantCommands: ['mint-key', 'rotate-key'],
  buildExchangePayload: buildLensExchangePayload,
  resolveArtifactId: resolveLensArtifactId
};

export default lens;
