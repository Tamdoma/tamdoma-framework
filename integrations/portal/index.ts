import type { IntegrationModule } from '../_internal/types';
import createInfoRequest from './commands/create-info-request';
import doctor from './commands/doctor';
import listModules from './commands/list-modules';
import pullClientCredentials from './commands/pull-client-credentials';
import pullRequestResponses from './commands/pull-request-responses';
import pushReport from './commands/push-report';
import pushResource from './commands/push-resource';
import pushUpdate from './commands/push-update';
import { buildPortalExchangePayload } from './shared';

const portal: IntegrationModule = {
  integration: 'portal',
  commands: {
    doctor,
    'push-report': pushReport,
    'push-update': pushUpdate,
    'push-resource': pushResource,
    'create-info-request': createInfoRequest,
    'pull-request-responses': pullRequestResponses,
    'pull-client-credentials': pullClientCredentials,
    'list-modules': listModules
  },
  writeCommands: ['push-report', 'push-update', 'push-resource', 'create-info-request'],
  credentialTolerantCommands: ['create-info-request', 'list-modules'],
  buildExchangePayload: buildPortalExchangePayload
};

export default portal;
