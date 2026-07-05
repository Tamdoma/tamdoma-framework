import type { IntegrationCommand } from '../../_internal/types';
import {
  exchangeLensPartnerSession,
  getProjectIdEnvName,
  lensProvisioningRequestJson,
  parseLensProjectCreateReveal,
  parseLensProvisionedProject,
  printLensKeyReveal,
  writeLensCommandArtifact
} from '../shared';
import type { LensProvisionedProjectResponse } from '../shared';

const ensureProject: IntegrationCommand = async (ctx) => {
  const name = typeof ctx.args.name === 'string' ? ctx.args.name.trim() : '';
  if (!name) {
    throw new Error('ensure-project requires --name <project-name>');
  }

  const agentToken = await exchangeLensPartnerSession(ctx, ['projects.read', 'projects.write']);
  const session = { baseUrl: ctx.baseUrl, basePath: ctx.basePath, agentToken };

  const listed = await lensProvisioningRequestJson<{ projects: LensProvisionedProjectResponse[] }>(
    session,
    'GET',
    '/projects'
  );
  const existing = listed.projects
    .map(parseLensProvisionedProject)
    .find((candidate) => candidate.name === name || candidate.clientSlug === name);

  if (existing) {
    console.log(
      `Lens project "${existing.name}" already exists (${existing.id}); no project was created and no key material is revealed.`
    );
    const result = {
      ok: true,
      action: 'ensure-project',
      created: false,
      projectId: existing.id,
      clientSlug: existing.clientSlug
    };
    const { jsonPath } = await writeLensCommandArtifact(ctx.artifactDir, 'ensure-project', result);
    return { ...result, artifact: jsonPath };
  }

  const created = await lensProvisioningRequestJson<{ project: LensProvisionedProjectResponse; apiKey: unknown }>(
    session,
    'POST',
    '/projects',
    { name }
  );
  const project = parseLensProvisionedProject(created.project);
  const reveal = parseLensProjectCreateReveal(created.apiKey, '/projects');

  printLensKeyReveal(reveal.oneTimeApiKey, ctx.apiKeyEnv!);
  console.log(
    `Store the project id ${project.id} as ${getProjectIdEnvName(ctx.profile, ctx.settings)} in the root .env now.`
  );

  const result = {
    ok: true,
    action: 'ensure-project',
    created: true,
    projectId: project.id,
    clientSlug: project.clientSlug,
    keyPrefix: reveal.keyPrefix,
    keyLast4: reveal.keyLast4
  };
  const { jsonPath } = await writeLensCommandArtifact(ctx.artifactDir, 'ensure-project', result);
  return { ...result, artifact: jsonPath };
};

export default ensureProject;
