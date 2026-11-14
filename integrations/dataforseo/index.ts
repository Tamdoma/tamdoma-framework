import type { IntegrationModule } from '../_internal/types';
import businessInfo from './commands/business-info';
import contentParsing from './commands/content-parsing';
import doctor from './commands/doctor';
import locations from './commands/locations';
import serp from './commands/serp';

const dataforseo: IntegrationModule = {
  integration: 'dataforseo',
  commands: {
    doctor,
    serp,
    'content-parsing': contentParsing,
    'business-info': businessInfo,
    locations
  },
  writeCommands: []
};

export default dataforseo;
