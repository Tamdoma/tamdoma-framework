import type { IntegrationCommand, IntegrationCommandResult } from '../../_internal/types';

const doctor: IntegrationCommand = async (ctx): Promise<IntegrationCommandResult> => {
  const envName = ctx.missingCredentialEnv ?? ctx.apiKeyEnv ?? 'PAGESPEED_API_KEY';
  const present = ctx.apiKey !== null;
  return {
    ok: present,
    action: 'doctor',
    integration: ctx.integration,
    profile: ctx.profile,
    steps: [
      {
        name: 'credential',
        ok: present,
        required: true,
        detail: present
          ? `${envName} is set and will be sent to the PageSpeed Insights and Chrome UX Report APIs.`
          : `Set ${envName} in .env: create a Google Cloud API key restricted to the PageSpeed Insights API and the Chrome UX Report API.`
      }
    ]
  };
};

export default doctor;
