/**
 * Reads `data.hasChanges` from an EmDash content `/compare` response body.
 * The cache-purge publish in the first-boot and go-live verifiers promotes
 * a saved draft, so both refuse to publish while this is true.
 */

export const PENDING_DRAFT_DETAIL = "home entry has a pending draft; cache purge publish skipped. Publish or discard the draft, then rerun";

export function parseHasChanges(body: string, apiPath: string): boolean {
  const envelope = JSON.parse(body) as { data?: { hasChanges?: unknown } };
  const hasChanges: unknown = envelope.data?.hasChanges;
  if (typeof hasChanges !== "boolean") throw new Error("EMDASH_ENVELOPE_DRIFT: " + apiPath + " has no hasChanges boolean");
  return hasChanges;
}
