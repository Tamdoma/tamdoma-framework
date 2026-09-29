// chrome-plan.ts: per-site 03-ia/chrome-plan.json contract and network
// allocation (plan D1 + D2). Pure module: no ledger or filesystem imports.
// N = full config site count. Static quota is 0 when N < 3 else
// min(max(1, round(N/5)), floor((N-1)/2)); the rest splits evenly pinned /
// pinned-bar with the odd seat to pinned. Menus take floor(N/3) each with the
// remainder going to drawer, overlay, sheet in that fixed order. Peers
// reserve first: each non-affected site's recorded plan is read once up front
// in config order; a peer set exceeding any quota halts CHROME_MIX_IMPOSSIBLE.
// Affected sites fill the remaining seats in config order: statics first,
// then pinned/pinned-bar alternating from pinned, menus cycling drawer,
// overlay, sheet. No hash rotation or clock input, so identical inputs write
// byte-identical files.

export interface ChromePlan {
  _schema_version: "1.0.0";
  site_id: string;
  header_behaviour: "pinned" | "pinned-bar" | "static";
  mobile_menu: "drawer" | "overlay" | "sheet";
}

export type ChromePlanHaltCode = "CHROME_MIX_IMPOSSIBLE" | "CHROME_PLAN_INVALID";

export class ChromePlanHalt extends Error {
  readonly code: ChromePlanHaltCode;
  // Naming follows ChromeCopyHalt: the site the failure is about. Mix halts
  // scope to the whole run, so they carry the network id here.
  readonly siteId: string;

  constructor(code: ChromePlanHaltCode, siteId: string, message: string) {
    super(code + ": " + siteId + ": " + message);
    this.name = "ChromePlanHalt";
    this.code = code;
    this.siteId = siteId;
  }
}

const HEADER_BEHAVIOURS = ["pinned", "pinned-bar", "static"] as const;
type HeaderBehaviour = ChromePlan["header_behaviour"];
const MENU_ORDER = ["drawer", "overlay", "sheet"] as const;
type MobileMenu = ChromePlan["mobile_menu"];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

export function parseChromePlan(value: unknown, siteId: string): ChromePlan {
  if (!isRecord(value)) {
    throw new ChromePlanHalt("CHROME_PLAN_INVALID", siteId, "root: expected object");
  }
  if (value._schema_version !== "1.0.0") {
    throw new ChromePlanHalt("CHROME_PLAN_INVALID", siteId,
      "_schema_version: expected 1.0.0, got " + JSON.stringify(value._schema_version));
  }
  const site_id = value.site_id;
  if (typeof site_id !== "string" || site_id.trim().length === 0) {
    throw new ChromePlanHalt("CHROME_PLAN_INVALID", siteId, "site_id: expected non-empty string");
  }
  // Peer files reserve seats under the directory's site id: a copied or
  // corrupted file naming another site must halt, not silently charge quotas
  // (mirrors the renderer-side site-dist.ts check).
  if (site_id !== siteId) {
    throw new ChromePlanHalt("CHROME_PLAN_INVALID", siteId,
      "site_id: " + JSON.stringify(site_id) + " does not match " + siteId);
  }
  const header_behaviour = value.header_behaviour;
  if (!HEADER_BEHAVIOURS.includes(header_behaviour as HeaderBehaviour)) {
    throw new ChromePlanHalt("CHROME_PLAN_INVALID", siteId,
      "header_behaviour: expected pinned|pinned-bar|static, got " + JSON.stringify(header_behaviour));
  }
  const mobile_menu = value.mobile_menu;
  if (!MENU_ORDER.includes(mobile_menu as MobileMenu)) {
    throw new ChromePlanHalt("CHROME_PLAN_INVALID", siteId,
      "mobile_menu: expected drawer|overlay|sheet, got " + JSON.stringify(mobile_menu));
  }
  return {
    _schema_version: "1.0.0",
    site_id,
    header_behaviour: header_behaviour as HeaderBehaviour,
    mobile_menu: mobile_menu as MobileMenu
  };
}

export function planChrome(
  networkId: string,
  configSiteIds: string[],
  readPeerPlan: (siteId: string) => ChromePlan | null,
  isAffected: (siteId: string) => boolean
): Map<string, ChromePlan> {
  const n = configSiteIds.length;
  const staticSeats = n < 3 ? 0 : Math.min(Math.max(1, Math.round(n / 5)), Math.floor((n - 1) / 2));
  const pinnedHalf = Math.ceil((n - staticSeats) / 2);
  const header: Record<HeaderBehaviour, number> = {
    pinned: pinnedHalf,
    "pinned-bar": n - staticSeats - pinnedHalf,
    static: staticSeats
  };
  const menuSeats = Math.floor(n / 3);
  const menu: Record<MobileMenu, number> = {
    drawer: menuSeats + (n % 3 >= 1 ? 1 : 0),
    overlay: menuSeats + (n % 3 >= 2 ? 1 : 0),
    sheet: menuSeats
  };

  // Peers reserve seats first, in config order. A peer with no recorded plan
  // reserves nothing; a peer set that exhausts a quota halts before any site
  // work, naming the value, the quota and every peer holding it.
  const holders: Record<HeaderBehaviour | MobileMenu, string[]> = {
    pinned: [], "pinned-bar": [], static: [], drawer: [], overlay: [], sheet: []
  };
  for (const siteId of configSiteIds) {
    if (isAffected(siteId)) continue;
    const peer = readPeerPlan(siteId);
    if (peer === null) continue;
    header[peer.header_behaviour] -= 1;
    menu[peer.mobile_menu] -= 1;
    holders[peer.header_behaviour].push(siteId);
    holders[peer.mobile_menu].push(siteId);
  }
  for (const key of HEADER_BEHAVIOURS) {
    if (header[key] < 0) {
      const quota = header[key] + holders[key].length;
      throw new ChromePlanHalt("CHROME_MIX_IMPOSSIBLE", networkId,
        "header_behaviour " + key + " quota " + String(quota) + " exceeded by peers " + holders[key].join(", "));
    }
  }
  for (const key of MENU_ORDER) {
    if (menu[key] < 0) {
      const quota = menu[key] + holders[key].length;
      throw new ChromePlanHalt("CHROME_MIX_IMPOSSIBLE", networkId,
        "mobile_menu " + key + " quota " + String(quota) + " exceeded by peers " + holders[key].join(", "));
    }
  }

  const take = <K extends string>(quota: Record<K, number>, keys: readonly K[], offset: number): K => {
    for (let i = 0; i < keys.length; i += 1) {
      const key = keys[(offset + i) % keys.length] as K;
      if (quota[key] > 0) {
        quota[key] -= 1;
        return key;
      }
    }
    throw new ChromePlanHalt("CHROME_MIX_IMPOSSIBLE", networkId, "seat accounting underflow");
  };

  const plans = new Map<string, ChromePlan>();
  let menuCursor = 0;
  let nonStaticCount = 0;
  for (const siteId of configSiteIds) {
    if (!isAffected(siteId)) continue;
    let behaviour: HeaderBehaviour;
    if (header.static > 0) {
      header.static -= 1;
      behaviour = "static";
    } else {
      behaviour = take(header, ["pinned", "pinned-bar"], nonStaticCount);
      nonStaticCount += 1;
    }
    plans.set(siteId, {
      _schema_version: "1.0.0",
      site_id: siteId,
      header_behaviour: behaviour,
      mobile_menu: take(menu, MENU_ORDER, menuCursor++)
    });
  }
  return plans;
}
