import type { IntegrationModule } from '../_internal/types';
import businessInfo from './commands/business-info';
import contentParsing from './commands/content-parsing';
import doctor from './commands/doctor';
import keywordIdeas from './commands/keyword-ideas';
import locations from './commands/locations';
import maps from './commands/maps';
import searchVolume from './commands/search-volume';
import serp from './commands/serp';

const dataforseo: IntegrationModule = {
  integration: 'dataforseo',
  commands: {
    doctor,
    serp,
    'content-parsing': contentParsing,
    'business-info': businessInfo,
    locations,
    maps,
    'keyword-ideas': keywordIdeas,
    'search-volume': searchVolume
  },
  writeCommands: []
};

export default dataforseo;
