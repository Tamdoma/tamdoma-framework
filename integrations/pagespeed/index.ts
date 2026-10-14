import type { IntegrationModule } from '../_internal/types';
import collect from './commands/collect';
import doctor from './commands/doctor';

const pagespeed: IntegrationModule = {
  integration: 'pagespeed',
  commands: {
    doctor,
    collect
  },
  writeCommands: []
};

export default pagespeed;
