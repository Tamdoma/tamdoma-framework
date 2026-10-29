// Pure peer-dedupe detection over flattened chrome strings (chrome-copy plan
// D1, D2). Reports each site's own fields whose normalized string repeats on
// another site under the shared field-aware rule in compareChromeStrings —
// label fields at any word count, prose at four or more words; U2 consumes
// the rows to attribute findings per site.

import { compareChromeStrings } from "../../test-audit-satellite-network/scripts/chrome-repeat";
import {
  chromeStrings,
  type ChromeJson
} from "../../_shared/libraries/chrome-copy";

export interface ChromeCollision {
  siteId: string;
  field: string;
  value: string;
  peerSiteId: string;
  peerField: string;
}

export function findChromeCollisions(
  sites: { siteId: string; chrome: ChromeJson }[]
): ChromeCollision[] {
  const flattened = sites.map((site) => ({
    siteId: site.siteId,
    strings: chromeStrings(site.chrome)
  }));
  const collisions: ChromeCollision[] = [];
  const seen = new Set<string>();
  for (const site of flattened) {
    for (const peer of flattened) {
      if (peer.siteId === site.siteId) continue;
      const left = [...site.strings];
      const right = [...peer.strings];
      for (;;) {
        const hit = compareChromeStrings(left, right);
        if (hit === null) break;
        const key = site.siteId + " " + hit.leftField + " " + peer.siteId + " " + hit.rightField;
        if (!seen.has(key)) {
          seen.add(key);
          collisions.push({
            siteId: site.siteId,
            field: hit.leftField,
            value: hit.value,
            peerSiteId: peer.siteId,
            peerField: hit.rightField
          });
        }
        left.splice(left.findIndex((entry) => entry.field === hit.leftField), 1);
      }
    }
  }
  return collisions;
}
