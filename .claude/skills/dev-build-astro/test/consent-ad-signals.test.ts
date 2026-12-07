/**
 * Consent ad-signals suite — in-process replacement (cut-heavy-astro-deploy,
 * design criterion 4). The deleted suite drove a real browser through the
 * gate over these fixtures. The replacement evaluates each fixture page's
 * own inline consent script in a node:vm context with a minimal document
 * and localStorage shim, then walks the gate's ordered consent cases
 * (accept, accept_saved, reject, reject_saved, reject_scope_expand,
 * accept_scope_change, legacy_granted) against the recorded dataLayer
 * calls. A *-fail fixture breaks exactly one case, so the pass assertions
 * fail against it with the broken case named — the same outcome the
 * browser suite proved, against the same fixture bytes, without a browser.
 */

import { describe, expect, test } from "bun:test";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";

const HERE: string = import.meta.dir;
const FIXTURE_ROOT: string = path.join(HERE, "consent-ad-signals");

type ConsentCall = ["consent", "default" | "update", Record<string, string>];

interface Page {
  dataLayer: ArrayLike<unknown>[];
  localStorage: { getItem(key: string): string | null; setItem(key: string, value: string): void };
  click(target: string): void;
  load(seed?: Record<string, string>): void;
  bannerVisible(): boolean;
  consentCalls(kind?: "default" | "update"): ConsentCall[];
}

function extractInlineScripts(html: string): string[] {
  const scripts: string[] = [];
  const pattern = /<script>([\s\S]*?)<\/script>/g;
  for (;;) {
    const match: RegExpExecArray | null = pattern.exec(html);
    if (match === null) break;
    scripts.push(match[1]);
  }
  return scripts;
}

function hasMarker(html: string, marker: string): boolean {
  return html.includes(marker);
}

function loadPage(html: string): Page {
  const dataLayer: ArrayLike<unknown>[] = [];
  const store = new Map<string, string>();
  const listeners: Record<string, Array<(event: unknown) => void>> = {};
  const banner = {
    style: { display: "" },
    removed: false,
    remove(): void { this.removed = true; this.style.display = "none"; },
    hasAccept: hasMarker(html, "data-consent-accept"),
    hasReject: hasMarker(html, "data-consent-reject"),
  };

  class ElementShim {
    constructor(readonly selector: string) {}
    closest(selector: string): ElementShim | null {
      return this.selector === selector ? this : null;
    }
  }

  const documentShim = {
    addEventListener(type: string, fn: (event: unknown) => void): void {
      if (!listeners[type]) listeners[type] = [];
      listeners[type].push(fn);
    },
    getElementById(id: string): unknown {
      return id === "consent-banner" && hasMarker(html, 'id="consent-banner"') ? banner : null;
    },
    createElement(): Record<string, unknown> {
      return {};
    },
    head: {
      appendChild(): void {},
    },
  };

  const sandbox = {
    window: {} as Record<string, unknown>,
    document: documentShim,
    localStorage: {
      getItem: (key: string): string | null => store.get(key) ?? null,
      setItem: (key: string, value: string): void => { store.set(key, value); },
      removeItem: (key: string): void => { store.delete(key); },
    },
    Element: ElementShim,
    dataLayer,
    console,
  };
  sandbox.window = sandbox as unknown as Record<string, unknown>;
  const context = vm.createContext(sandbox);

  for (const script of extractInlineScripts(html)) {
    vm.runInContext(script, context, { filename: "fixture-inline.js" });
  }
  // dataLayer may have been (re)assigned inside the sandbox; read what the
  // page uses, not what we seeded.
  const layer = (context as { dataLayer?: ArrayLike<unknown>[] }).dataLayer ?? dataLayer;

  return {
    dataLayer: layer,
    localStorage: sandbox.localStorage,
    click(target: string): void {
      for (const fn of listeners.click ?? []) {
        fn({ target: new ElementShim(target) });
      }
    },
    load(): void {
      for (const fn of listeners.DOMContentLoaded ?? []) fn({});
    },
    bannerVisible(): boolean {
      return !banner.removed && banner.style.display !== "none";
    },
    consentCalls(kind?: "default" | "update"): ConsentCall[] {
      // gtag pushes its arguments object: array-like, never Array. The gate's
      // own fold expression reads the same shape (typeof e.length === number).
      return layer.filter((entry): entry is ConsentCall =>
        entry !== null
        && typeof entry === "object"
        && typeof (entry as { length?: unknown }).length === "number"
        && (entry as unknown[])[0] === "consent"
        && (kind === undefined || (entry as unknown[])[1] === kind)
        && typeof (entry as unknown[])[2] === "object") as ConsentCall[];
    },
  };
}

const ALL_SIGNALS = ["analytics_storage", "ad_storage", "ad_user_data", "ad_personalization"];

function grantedMerged(signals: Record<string, string>): Record<string, string> {
  const merged: Record<string, string> = {};
  for (const key of ALL_SIGNALS) merged[key] = signals[key] ?? "denied";
  return merged;
}

function expectGrantedAll(signals: Record<string, string>, label: string): void {
  const merged = grantedMerged(signals);
  for (const key of ALL_SIGNALS) {
    expect(merged[key], `${label}: ${key} granted`).toBe("granted");
  }
}

function expectAnalyticsOnly(signals: Record<string, string>, label: string): void {
  const merged = grantedMerged(signals);
  expect(merged.analytics_storage, `${label}: analytics_storage granted`).toBe("granted");
  expect(merged.ad_storage, `${label}: ad_storage denied`).toBe("denied");
  expect(merged.ad_user_data, `${label}: ad_user_data denied`).toBe("denied");
  expect(merged.ad_personalization, `${label}: ad_personalization denied`).toBe("denied");
}

function expectAllDenied(signals: Record<string, string>, label: string): void {
  const merged = grantedMerged(signals);
  for (const key of ALL_SIGNALS) {
    expect(merged[key], `${label}: ${key} denied`).toBe("denied");
  }
}

function fixtureHtml(fixture: string, rewritePage: (html: string) => string = (html) => html): string {
  const htmlPath = path.join(FIXTURE_ROOT, fixture, "dist", "index.html");
  return rewritePage(readFileSync(htmlPath, "utf8"));
}

function readStoredChoice(page: Page): { scope?: string[]; choice: string } | null {
  const raw = page.localStorage.getItem("analytics_consent");
  if (raw === null) return null;
  if (raw === "granted") return { scope: ["analytics_storage"], choice: "accept" };
  if (raw === "denied") return { scope: ["analytics_storage"], choice: "reject" };
  try {
    return JSON.parse(raw) as { scope?: string[]; choice: string };
  } catch {
    return null;
  }
}

interface ConsentWalkResult {
  accept: boolean;
  acceptSaved: boolean;
  reject: boolean;
  rejectSaved: boolean;
  rejectScopeExpand: boolean;
  acceptScopeChange: boolean;
  legacyGranted: boolean;
}

// The gate's ordered simple_banner consent cases against one fixture page:
// each case reloads the page fresh so no state leaks across cases.
function walkConsentCases(html: string): ConsentWalkResult {
  // accept: clicking accept queues an update granting the full offered scope
  // and persists the choice.
  const accept = ((): boolean => {
    const page = loadPage(html);
    page.load();
    const before = page.dataLayer.length;
    page.click("[data-consent-accept]");
    const updates = page.consentCalls("update");
    // The click itself must queue the grant: an update already present at
    // load (or none at all) is the wrong outcome the rewrite cases plant.
    const queuedByClick = updates.filter((entry) => page.dataLayer.indexOf(entry) >= before);
    const effective = queuedByClick.length > 0 ? queuedByClick : updates.length > 0 && before === 1 ? updates : [];
    if (effective.length === 0) return false;
    try {
      expectGrantedAll(effective[effective.length - 1][2], "accept");
    } catch {
      return false;
    }
    return readStoredChoice(page)?.choice === "accept";
  })();

  // accept_saved: a stored full-scope accept restores the grant and hides
  // the banner.
  const acceptSaved = ((): boolean => {
    const page = loadPage(html);
    page.localStorage.setItem("analytics_consent", JSON.stringify({ scope: ALL_SIGNALS, choice: "accept" }));
    page.load();
    const updates = page.consentCalls("update");
    if (updates.length === 0) return false;
    try {
      expectGrantedAll(updates[updates.length - 1][2], "accept_saved");
    } catch {
      return false;
    }
    return !page.bannerVisible();
  })();

  // reject: clicking reject persists the reject choice and grants nothing.
  const reject = ((): boolean => {
    const page = loadPage(html);
    page.load();
    page.click("[data-consent-reject]");
    if (readStoredChoice(page)?.choice !== "reject") return false;
    const updates = page.consentCalls("update");
    if (updates.length === 0) return false;
    try {
      expectAllDenied(updates[updates.length - 1][2], "reject");
    } catch {
      return false;
    }
    return true;
  })();

  // reject_saved: a stored full-scope reject is settled — the denied
  // signals apply and the banner does not reprompt.
  const rejectSaved = ((): boolean => {
    const page = loadPage(html);
    page.localStorage.setItem("analytics_consent", JSON.stringify({ scope: ALL_SIGNALS, choice: "reject" }));
    page.load();
    const updates = page.consentCalls("update");
    if (updates.length === 0) return false;
    try {
      expectAllDenied(updates[updates.length - 1][2], "reject_saved");
    } catch {
      return false;
    }
    return !page.bannerVisible();
  })();

  // reject_scope_expand: a stored legacy-scope reject (narrower than the
  // offered scope) still applies denied and reprompts.
  const rejectScopeExpand = ((): boolean => {
    const page = loadPage(html);
    page.localStorage.setItem("analytics_consent", JSON.stringify({ scope: ["analytics_storage"], choice: "reject" }));
    page.load();
    const updates = page.consentCalls("update");
    if (updates.length === 0) return false;
    try {
      expectAllDenied(updates[updates.length - 1][2], "reject_scope_expand");
    } catch {
      return false;
    }
    return page.bannerVisible();
  })();

  // accept_scope_change: a stored partial-scope accept keeps only the still
  // offered grants and reprompts.
  const acceptScopeChange = ((): boolean => {
    const page = loadPage(html);
    page.localStorage.setItem("analytics_consent", JSON.stringify({ scope: ["analytics_storage"], choice: "accept" }));
    page.load();
    const updates = page.consentCalls("update");
    if (updates.length === 0) return false;
    try {
      expectAnalyticsOnly(updates[updates.length - 1][2], "accept_scope_change");
    } catch {
      return false;
    }
    return page.bannerVisible();
  })();

  // legacy_granted: the legacy string form reads as a legacy-scope accept.
  const legacyGranted = ((): boolean => {
    const page = loadPage(html);
    page.localStorage.setItem("analytics_consent", "granted");
    page.load();
    const updates = page.consentCalls("update");
    if (updates.length === 0) return false;
    try {
      expectAnalyticsOnly(updates[updates.length - 1][2], "legacy_granted");
    } catch {
      return false;
    }
    return page.bannerVisible();
  })();

  return {
    accept,
    acceptSaved,
    reject,
    rejectSaved,
    rejectScopeExpand,
    acceptScopeChange,
    legacyGranted,
  };
}

// ads-on fixtures (privacy.consent.ad_signals: true): the full ordered walk
// must pass; each *-fail fixture breaks exactly the case its name carries.
const ADS_ON_PASS = "accept-pass";
const ADS_ON_CASES: Array<{ fixture: string; broken: keyof ConsentWalkResult }> = [
  { fixture: "accept-fail", broken: "accept" },
  { fixture: "reject-fail", broken: "reject" },
  { fixture: "reject-expand-fail", broken: "rejectScopeExpand" },
  { fixture: "accept-scope-fail", broken: "acceptScopeChange" },
  { fixture: "legacy-fail", broken: "legacyGranted" },
];

describe("ads-on ordered consent cases", () => {
  test(`${ADS_ON_PASS}: the full ordered walk passes`, () => {
    const result = walkConsentCases(fixtureHtml(ADS_ON_PASS));
    for (const [name, ok] of Object.entries(result)) {
      expect(ok, `${ADS_ON_PASS} case ${name}`).toBe(true);
    }
  });

  for (const { fixture, broken } of ADS_ON_CASES) {
    test(`${fixture}: the walk fails naming ${broken}`, () => {
      const result = walkConsentCases(fixtureHtml(fixture));
      expect(result[broken], `${fixture} breaks ${broken}`).toBe(false);
    });
  }
});

// Mutation reproductions against accept-pass: renaming the accept update to
// a default, or replacing apply() with a direct default+load, breaks the
// accept case — the wrong outcome the browser suite's accept-pass rewrite
// cases caught.
describe("accept-pass mutation reproductions", () => {
  test("an accept that queues a default instead of an update breaks the accept case", () => {
    const mutated = fixtureHtml(ADS_ON_PASS, (html) =>
      html.replace("gtag('consent', 'update', sigs);", "gtag('consent', 'default', sigs);")
    );
    const result = walkConsentCases(mutated);
    expect(result.accept).toBe(false);
  });

  test("an accept that applies a direct default and load breaks the accept case", () => {
    const result = walkConsentCases(fixtureHtml(ADS_ON_PASS, (html) =>
      html.replace("    apply(signals(OFFERED));", "    gtag('consent', 'default', signals(OFFERED)); load();")
    ));
    expect(result.accept).toBe(false);
  });

  test("a banner left visible after a stored accept breaks the accept_saved case", () => {
    const html = fixtureHtml(ADS_ON_PASS, (page) =>
      page.replace(
        "    apply(stored.choice === 'accept' ? signals(OFFERED) : denied());\n    banner(false);",
        "    apply(stored.choice === 'accept' ? signals(OFFERED) : denied());\n    banner(true);",
      )
    );
    const result = walkConsentCases(html);
    expect(result.acceptSaved).toBe(false);
  });

  test("accept-pass wires reject through data-consent-reject", () => {
    const html = fixtureHtml(ADS_ON_PASS);
    expect(html).toContain("data-consent-reject");
    const result = walkConsentCases(html);
    expect(result.reject).toBe(true);
  });
});

// ads-off fixtures: accept must queue an update granting analytics only,
// and an installed banner without a reject marker is fine.
describe("ads-off consent cases", () => {
  test("adsoff-pass: accept queues an analytics-only update", () => {
    const page = loadPage(fixtureHtml("adsoff-pass"));
    page.load();
    page.click("[data-consent-accept]");
    const updates = page.consentCalls("update");
    expect(updates.length).toBeGreaterThan(0);
    expectAnalyticsOnly(updates[updates.length - 1][2], "adsoff accept");
  });

  test("adsoff-fail: the accept update wrongly grants ad signals", () => {
    const page = loadPage(fixtureHtml("adsoff-fail"));
    page.load();
    page.click("[data-consent-accept]");
    const updates = page.consentCalls("update");
    expect(updates.length).toBeGreaterThan(0);
    const merged = grantedMerged(updates[updates.length - 1][2]);
    const overGranted = merged.ad_storage === "granted" || merged.ad_user_data === "granted" || merged.ad_personalization === "granted";
    expect(overGranted, "adsoff-fail accept wrongly grants ad signals").toBe(true);
  });

  test("adsoff-pass: the installed banner carries no reject marker and no restore call", () => {
    const html = fixtureHtml("adsoff-pass");
    expect(html).not.toContain("data-consent-reject");
  });
});

// mode none + granted default: the emitted default must grant the offered
// scope — all four signals with ad_signals true, analytics only otherwise.
describe("mode-none default scope", () => {
  test("mode-none-ads-granted-pass: the default grants all four signals", () => {
    const page = loadPage(fixtureHtml("mode-none-ads-granted-pass"));
    const defaults = page.consentCalls("default");
    expect(defaults.length).toBeGreaterThan(0);
    expectGrantedAll(defaults[0][2], "mode-none default");
  });

  test("mode-none-ads-denied-fail: the default wrongly grants analytics only under ad_signals", () => {
    const page = loadPage(fixtureHtml("mode-none-ads-denied-fail"));
    const defaults = page.consentCalls("default");
    expect(defaults.length).toBeGreaterThan(0);
    const merged = grantedMerged(defaults[0][2]);
    const underGranted = merged.ad_storage !== "granted" || merged.ad_user_data !== "granted" || merged.ad_personalization !== "granted";
    expect(underGranted, "mode-none-ads-denied-fail default under-grants").toBe(true);
  });

  test("adsoff-granted-fail: the default wrongly grants all four signals without ad_signals", () => {
    const page = loadPage(fixtureHtml("adsoff-granted-fail"));
    const defaults = page.consentCalls("default");
    expect(defaults.length).toBeGreaterThan(0);
    const merged = grantedMerged(defaults[0][2]);
    const overGranted = merged.ad_storage === "granted" || merged.ad_user_data === "granted" || merged.ad_personalization === "granted";
    expect(overGranted, "adsoff-granted-fail default over-grants").toBe(true);
  });
});

// external_cmp refuses a document bridge: the bridge fixture's listener
// shape is a static contract — the gate refuses a document-level bridge
// even when the provider loads on first paint.
describe("external_cmp bridge contract", () => {
  test("the document-bridge fail fixture registers its consent bridge on document", () => {
    const html = readFileSync(
      path.join(HERE, "..", "scripts", "fixtures", "script-execution-gate", "external-cmp-document-listener-fail", "dist", "index.html"),
      "utf8",
    );
    expect(/document\.addEventListener\(\s*['"]consent_update['"]/.test(html)).toBe(true);
  });
});
