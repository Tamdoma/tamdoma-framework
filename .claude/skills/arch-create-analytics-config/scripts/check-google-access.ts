#!/usr/bin/env bun
// Preflight for the analytics API path. Reports which GOOGLE_OAUTH_* names
// are missing from the project-root .env (names only, never values). When all
// three are present it signs in, checks the refresh token carries every scope
// the apply run needs, and reads, without changing anything, the GTM container
// and the GA4 web stream the apply run will configure. Read access does not
// prove Publish permission on the container or Editor on the property.
//
//   bun check-google-access.ts --gtm-container GTM-XXXX --ga4-property 123 --ga4-measurement G-XXXX
//
// stdout: one JSON line {oauth_present, missing_env, access, container_path, stream_id}
// exit 1: sign-in or read failure, with Google's status and response body.

import { parseArgs } from "node:util";
import { createGoogleClient, GOOGLE_OAUTH_ENV_NAMES, GoogleApiHalt } from "../../_shared/libraries/google-api";
import { readSecret } from "../../_shared/libraries/secret-env";
import { missingScopes, resolveTargets, TargetHalt } from "./google-targets";

export type AccessReport = {
  oauth_present: boolean;
  missing_env: string[];
  access: "ok" | "not_checked";
  container_path: string | null;
  stream_id: string | null;
};

const main = async (): Promise<void> => {
  const { values } = parseArgs({
    options: {
      "gtm-container": { type: "string" },
      "ga4-property": { type: "string" },
      "ga4-measurement": { type: "string" },
    },
    strict: true,
  });
  const gtmContainerPublicId = values["gtm-container"];
  const ga4PropertyId = values["ga4-property"];
  const ga4MeasurementId = values["ga4-measurement"];
  if (gtmContainerPublicId === undefined || ga4PropertyId === undefined || ga4MeasurementId === undefined) {
    throw new Error("usage: check-google-access.ts --gtm-container <GTM-ID> --ga4-property <id> --ga4-measurement <G-ID>");
  }

  const missing = GOOGLE_OAUTH_ENV_NAMES.filter((name) => !readSecret(name).ok);
  const report: AccessReport = missing.length > 0
    ? { oauth_present: false, missing_env: missing, access: "not_checked", container_path: null, stream_id: null }
    : await createGoogleClient()
      .then((client) => {
        const missingScope = missingScopes(client.scopes);
        if (missingScope.length > 0) {
          throw new TargetHalt("SCOPE_MISSING", `the refresh token lacks ${missingScope.join(", ")}; mint a new one with all five scopes in connectors/setup/google-oauth.md`);
        }
        return resolveTargets(client, { gtmContainerPublicId, ga4PropertyId, ga4MeasurementId });
      })
      .then((targets) => ({ oauth_present: true, missing_env: [], access: "ok", container_path: targets.containerPath, stream_id: targets.streamId }));
  console.log(JSON.stringify(report));
};

if (import.meta.main) {
  main().catch((error: Error) => {
    if (!(error instanceof GoogleApiHalt) && !(error instanceof TargetHalt)) throw error;
    console.error(error.message);
    process.exit(1);
  });
}
