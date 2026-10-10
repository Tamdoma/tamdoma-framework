import type { IntegrationCommand } from '../../_internal/types';
import '../settings';

const doctor: IntegrationCommand = async () => ({
  ok: false,
  status: 'action-needed',
  problems: [{ type: 'not-implemented' }]
});

export default doctor;
