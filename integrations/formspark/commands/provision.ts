import type { IntegrationCommand } from '../../_internal/types';
import '../input';
import '../settings';

const provision: IntegrationCommand = async () => ({
  ok: false,
  status: 'action-needed',
  problems: [{ type: 'not-implemented' }]
});

export default provision;
