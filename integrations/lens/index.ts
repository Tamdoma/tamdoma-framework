import type { IntegrationModule } from '../_internal/types';
import doctor from './commands/doctor';
import ensureDomain from './commands/ensure-domain';
import ensureMockupHost from './commands/ensure-mockup-host';
import ensureProject from './commands/ensure-project';
import ensureReviewLink from './commands/ensure-review-link';
import ensureSiteDomain from './commands/ensure-site-domain';
import mintKey from './commands/mint-key';
import partner from './commands/partner';
import project from './commands/project';
import pull, { preparePull } from './commands/pull';
import refreshMockupHost from './commands/refresh-mockup-host';
import resolve from './commands/resolve';
import rotateKey from './commands/rotate-key';
import upload, { prepareUpload } from './commands/upload';
import verifyClosures from './commands/verify-closures';
import { buildLensExchangePayload, resolveLensArtifactId } from './shared';
import { LENS_WRITE_COMMANDS } from './write-commands';

const lens: IntegrationModule = {
  integration: 'lens',
  commands: {
    doctor,
    'ensure-domain': ensureDomain,
    'ensure-mockup-host': ensureMockupHost,
    'ensure-project': ensureProject,
    'ensure-review-link': ensureReviewLink,
    'ensure-site-domain': ensureSiteDomain,
    'mint-key': mintKey,
    partner,
    project,
    pull,
    'refresh-mockup-host': refreshMockupHost,
    resolve,
    'rotate-key': rotateKey,
    upload,
    'verify-closures': verifyClosures
  },
  writeCommands: [...LENS_WRITE_COMMANDS],
  artifactScopedCommands: ['pull', 'verify-closures'],
  preSessionCommandPreparers: { pull: preparePull, upload: prepareUpload },
  credentialTolerantCommands: ['mint-key', 'rotate-key', 'ensure-project', 'ensure-domain', 'ensure-mockup-host', 'ensure-review-link', 'ensure-site-domain', 'partner', 'refresh-mockup-host'],
  buildExchangePayload: buildLensExchangePayload,
  resolveArtifactId: resolveLensArtifactId
};

export default lens;
