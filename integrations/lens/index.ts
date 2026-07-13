import type { IntegrationModule } from '../_internal/types';
import doctor from './commands/doctor';
import ensureDomain from './commands/ensure-domain';
import ensureMockupHost from './commands/ensure-mockup-host';
import ensureProject from './commands/ensure-project';
import ensureReviewLink from './commands/ensure-review-link';
import mintKey from './commands/mint-key';
import partner from './commands/partner';
import project from './commands/project';
import pull from './commands/pull';
import refreshMockupHost from './commands/refresh-mockup-host';
import resolve from './commands/resolve';
import rotateKey from './commands/rotate-key';
import upload, { prepareUpload } from './commands/upload';
import { buildLensExchangePayload, resolveLensArtifactId } from './shared';

const lens: IntegrationModule = {
  integration: 'lens',
  commands: {
    doctor,
    'ensure-domain': ensureDomain,
    'ensure-mockup-host': ensureMockupHost,
    'ensure-project': ensureProject,
    'ensure-review-link': ensureReviewLink,
    'mint-key': mintKey,
    partner,
    project,
    pull,
    'refresh-mockup-host': refreshMockupHost,
    resolve,
    'rotate-key': rotateKey,
    upload
  },
  writeCommands: ['resolve', 'rotate-key', 'ensure-project', 'ensure-domain', 'ensure-mockup-host', 'ensure-review-link', 'upload', 'refresh-mockup-host'],
  artifactScopedCommands: ['pull'],
  preSessionCommandPreparers: { upload: prepareUpload },
  credentialTolerantCommands: ['mint-key', 'rotate-key', 'ensure-project', 'ensure-domain', 'ensure-mockup-host', 'ensure-review-link', 'partner', 'refresh-mockup-host'],
  buildExchangePayload: buildLensExchangePayload,
  resolveArtifactId: resolveLensArtifactId
};

export default lens;
