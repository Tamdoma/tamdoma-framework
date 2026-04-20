import type { IntegrationCommand } from '../../_internal/types';
import { runDoctorChecks } from '../shared';

const doctor: IntegrationCommand = async (ctx) => runDoctorChecks(ctx);

export default doctor;
