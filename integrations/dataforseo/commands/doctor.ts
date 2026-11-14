import type { IntegrationCommand, IntegrationCommandResult } from '../../_internal/types';
import { dataforseoFetch } from '../shared';

interface UserDataBody {
  status_code?: number;
  tasks?: { result?: { money?: { balance?: number; limits?: { day?: { total?: number } } } }[] }[];
}

const doctor: IntegrationCommand = async (ctx): Promise<IntegrationCommandResult> => {
  const loginName = 'DATAFORSEO_LOGIN';
  const passwordName = ctx.apiKeyEnv ?? 'DATAFORSEO_PASSWORD';
  const login = ctx.envValues[loginName]?.trim() ?? null;
  const password = (ctx.apiKey ?? ctx.envValues[passwordName]?.trim()) ?? null;

  const steps = [
    {
      name: loginName,
      ok: login !== null,
      required: true,
      detail:
        login !== null
          ? `${loginName} is set and sent as the API login half of Basic auth.`
          : `Set ${loginName} in .env: app.dataforseo.com -> API Access, copy the API login.`
    },
    {
      name: passwordName,
      ok: password !== null,
      required: true,
      detail:
        password !== null
          ? `${passwordName} is set and sent as the API password half of Basic auth.`
          : `Set ${passwordName} in .env: app.dataforseo.com -> API Access, copy the API password (not the sign-in password).`
    }
  ];

  if (login === null || password === null) {
    return {
      ok: false,
      action: 'doctor',
      integration: ctx.integration,
      profile: ctx.profile,
      steps
    };
  }

  const { status, body } = await dataforseoFetch(ctx, 'GET', 'appendix/user_data');
  if (status !== 200) {
    steps.push({
      name: 'account',
      ok: false,
      required: true,
      detail: `appendix/user_data answered HTTP ${status}; expected 200 with status_code 20000.`
    });
    return {
      ok: false,
      action: 'doctor',
      integration: ctx.integration,
      profile: ctx.profile,
      steps
    };
  }
  let parsed: UserDataBody;
  try {
    parsed = JSON.parse(body) as UserDataBody;
  } catch (error) {
    throw new Error(`dataforseo doctor: appendix/user_data returned unparseable JSON: ${(error as Error).message}`);
  }
  const money = parsed.tasks?.[0]?.result?.[0]?.money;
  const balance = typeof money?.balance === 'number' ? money.balance : null;
  const daily = typeof money?.limits?.day?.total === 'number' ? money.limits.day.total : null;
  if (balance === null || daily === null) {
    steps.push({
      name: 'account',
      ok: false,
      required: true,
      detail: 'appendix/user_data response lacks money.balance or money.limits.day.total.'
    });
    return {
      ok: false,
      action: 'doctor',
      integration: ctx.integration,
      profile: ctx.profile,
      steps
    };
  }
  steps.push({
    name: 'account',
    ok: true,
    required: true,
    detail: `Account balance $${balance}; daily money limit $${daily}.`
  });
  return {
    ok: true,
    action: 'doctor',
    integration: ctx.integration,
    profile: ctx.profile,
    balance,
    daily_money_limit: daily,
    steps
  };
};

export default doctor;
