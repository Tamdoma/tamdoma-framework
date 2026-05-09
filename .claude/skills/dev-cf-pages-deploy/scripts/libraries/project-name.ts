import { createHash } from "crypto";

export const renderProjectName = (template: string, networkId: string, siteId: string): string => {
  const raw = template.replaceAll("<network_id>", networkId).replaceAll("<site_id>", siteId).toLowerCase();
  const normalized = raw.replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
  if (normalized.length <= 58) return normalized;
  const normalizedNetwork = networkId.toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
  const normalizedSite = siteId.toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
  const hash = createHash("sha256").update(networkId).digest("hex").slice(0, 7);
  const networkBudget = Math.max(1, 58 - normalizedSite.length - hash.length - 2);
  const networkPart = normalizedNetwork.slice(0, networkBudget).replace(/-+$/g, "");
  return `${networkPart}-${hash}-${normalizedSite}`;
};
