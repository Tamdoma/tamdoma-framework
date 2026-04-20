import type { IntegrationModule } from '../_internal/types';
import doctor from './commands/doctor';
import project from './commands/project';
import pull from './commands/pull';
import resolve from './commands/resolve';
import { buildLensExchangePayload, resolveLensArtifactId } from './shared';

const lens: IntegrationModule = {
  integration: 'lens',
  commands: {
    doctor,
    project,
    pull,
    resolve
  },
  writeCommands: ['resolve'],
  degradedCommands: ['doctor'],
  artifactScopedCommands: ['pull'],
  buildExchangePayload: buildLensExchangePayload,
  resolveArtifactId: resolveLensArtifactId
};

export default lens;
