// Link plan and dilutors loaders: the one reader and pre-write check for
// 04-content/link-plan.json (this skill's schema) and 04-content/dilutors.json
// (write-network-link-plan/dilutors.schema.json).

import { loadJsonArtifact, parseWithSchema } from '../../_shared/libraries/artifact-contract';
import { validateDilutors, validateLinkPlan, type DilutorsFile, type LinkPlanFile } from './link-allocator';

export function parseLinkPlan(value: unknown, file: string): LinkPlanFile {
  return parseWithSchema(value, file, 'LINK_PLAN', validateLinkPlan);
}

export function loadLinkPlan(file: string): LinkPlanFile {
  return loadJsonArtifact(file, 'LINK_PLAN', parseLinkPlan);
}

export function parseDilutors(value: unknown, file: string): DilutorsFile {
  return parseWithSchema(value, file, 'DILUTORS', validateDilutors);
}

export function loadDilutors(file: string): DilutorsFile {
  return loadJsonArtifact(file, 'DILUTORS', parseDilutors);
}
