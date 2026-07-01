import type { IntegrationModule } from '../_internal/types';
import doctor from './commands/doctor';
import project from './commands/project';
import pull from './commands/pull';
import resolve from './commands/resolve';

const seoSpider: IntegrationModule = {
  integration: 'seo-spider',
  commands: {
    doctor,
    project,
    pull,
    resolve
  },
  writeCommands: ['resolve']
};

export default seoSpider;
