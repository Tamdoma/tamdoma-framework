import type { IntegrationModule } from '../_internal/types';
import doctor from './commands/doctor';
import provision from './commands/provision';

const formspark: IntegrationModule = {
  integration: 'formspark',
  commands: {
    doctor,
    provision
  },
  writeCommands: ['provision']
};

export default formspark;
