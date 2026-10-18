import type { IntegrationCommand } from '../../_internal/types';
import { repoRootFromContext } from '../receipt';
import { runUpdate } from '../update-run';

const update: IntegrationCommand = async (ctx) => runUpdate(repoRootFromContext(ctx), ctx);

export default update;
