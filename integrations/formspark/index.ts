import type { IntegrationModule } from '../_internal/types';
import doctor from './commands/doctor';
import provision from './commands/provision';
import update from './commands/update';

const formspark: IntegrationModule = {
  integration: 'formspark',
  commands: {
    doctor,
    provision,
    update
  },
  writeCommands: ['provision', 'update']
};

export default formspark;
