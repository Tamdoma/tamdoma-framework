// Read-only resolution of the operator's existing GTM container and GA4 web
// stream. Shared by the preflight access check and the apply run.

import type { GoogleClient, JsonObject, JsonValue } from "../../_shared/libraries/google-api";

export const GTM_API = "https://tagmanager.googleapis.com/tagmanager/v2";
export const GA4_ADMIN_API = "https://analyticsadmin.googleapis.com/v1beta";

// Scopes the apply run needs; the refresh token must carry all of them.
export const APPLY_SCOPES = [
  "https://www.googleapis.com/auth/tagmanager.edit.containers",
  "https://www.googleapis.com/auth/tagmanager.edit.containerversions",
  "https://www.googleapis.com/auth/tagmanager.publish",
  "https://www.googleapis.com/auth/analytics.edit",
] as const;

export const missingScopes = (granted: readonly string[]): string[] => APPLY_SCOPES.filter((scope) => !granted.includes(scope));

export type TargetHaltCode = "TARGET_NOT_FOUND" | "STREAM_NOT_FOUND" | "SCOPE_MISSING";

export class TargetHalt extends Error {
  readonly code: TargetHaltCode;
  constructor(code: TargetHaltCode, message: string) {
    super(`${code}: ${message}`);
    this.name = "TargetHalt";
    this.code = code;
  }
}

export type PublicTargets = { gtmContainerPublicId: string; ga4PropertyId: string; ga4MeasurementId: string };

export type ResolvedTargets = {
  containerPath: string;
  containerId: string;
  publicContainerId: string;
  propertyName: string;
  propertyId: string;
  streamId: string;
  measurementId: string;
};

const text = (value: JsonValue | undefined): string => (typeof value === "string" ? value : "");

export const objects = (value: JsonValue | undefined): JsonObject[] =>
  Array.isArray(value)
    ? value.filter((entry): entry is JsonObject => entry !== null && typeof entry === "object" && !Array.isArray(entry))
    : [];

export const resolveTargets = async (client: GoogleClient, targets: PublicTargets): Promise<ResolvedTargets> => {
  const lookupUrl = `${GTM_API}/accounts/containers:lookup?tagId=${encodeURIComponent(targets.gtmContainerPublicId)}`;
  const container = (await client.request("GET", lookupUrl, undefined, [404])).json;
  const containerPath = text(container.path);
  if (containerPath === "") {
    throw new TargetHalt("TARGET_NOT_FOUND", `GTM container ${targets.gtmContainerPublicId} is not visible to the OAuth account; grant it access in Tag Manager admin`);
  }

  const propertyName = `properties/${targets.ga4PropertyId}`;
  const streams = (await client.request("GET", `${GA4_ADMIN_API}/${propertyName}/dataStreams?pageSize=200`)).json;
  const stream = objects(streams.dataStreams).find((entry) => {
    const web = entry.webStreamData;
    return web !== null && typeof web === "object" && !Array.isArray(web) && web.measurementId === targets.ga4MeasurementId;
  });
  if (stream === undefined) {
    throw new TargetHalt("STREAM_NOT_FOUND", `${propertyName} has no web stream with measurement ID ${targets.ga4MeasurementId}`);
  }

  return {
    containerPath,
    containerId: text(container.containerId),
    publicContainerId: text(container.publicId),
    propertyName,
    propertyId: targets.ga4PropertyId,
    streamId: text(stream.name).split("/").pop() ?? "",
    measurementId: targets.ga4MeasurementId,
  };
};
