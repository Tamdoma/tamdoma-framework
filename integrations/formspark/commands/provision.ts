import type { IntegrationCommand } from '../../_internal/types';
import { repoRootFromContext } from '../receipt';
import { runProvision } from '../provision-run';

const provision: IntegrationCommand = async (ctx) => runProvision(repoRootFromContext(ctx), ctx);

export default provision;
