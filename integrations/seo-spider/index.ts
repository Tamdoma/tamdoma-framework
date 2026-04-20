import type { IntegrationModule } from '../_internal/types';
import doctor from './commands/doctor';
import project from './commands/project';
import pull from './commands/pull';
import resolve from './commands/resolve';
import { buildSeoSpiderExchangePayload, resolveSeoSpiderArtifactId } from './shared';

const seoSpider: IntegrationModule = {
  integration: 'seo-spider',
  commands: {
    doctor,
    project,
    pull,
    resolve
  },
  writeCommands: ['resolve'],
  degradedCommands: ['doctor', 'project', 'pull', 'resolve'],
  artifactScopedCommands: [],
  buildExchangePayload: buildSeoSpiderExchangePayload,
  resolveArtifactId: resolveSeoSpiderArtifactId
};

export default seoSpider;
