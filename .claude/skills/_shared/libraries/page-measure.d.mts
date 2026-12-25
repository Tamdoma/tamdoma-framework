// Type surface for page-measure.mjs (sibling). Prep imports capturePage; the
// records test plus review-variants.mjs both import this module.
import type { ChildProcess } from "node:child_process";

export interface IsolatedBrowser {
  runtimeDir: string;
  realDir: string;
  binaryPath: string;
  port: number;
  child: ChildProcess;
}

// One isolated CDP browser context per case on a shared IsolatedBrowser
// (shared-test-browser); tab ops accept either handle shape.
export interface CaseBrowser extends IsolatedBrowser {
  browserContextId: string;
}

export interface MeasuredPage {
  overflow_x_px: number;
  console_errors: string[];
  request_hosts: string[];
  failed_requests: string[]; // page-observed; merge server-side logs at the caller
  fonts_rendered: { status: string; fonts: unknown[] };
  focus_order: unknown[];
  contrast_pairs: unknown[];
  reduced_motion_visibility: { hidden_count: number; newly_hidden: string[] };
  js_off_visibility: { text_chars: number; text_chars_delta: number };
  motion_observed: string[];
  root_absolute_refs: unknown[];
  structure_signature: { section_order: (string | null)[]; sections: unknown[] };
  // Computed design-profile axes (review-profile-teeth); null when the page
  // exposes none of the four. Default-state captures only.
  design_profile: {
    heading_family: string;
    body_family: string;
    spacing: string;
    radius: string;
  } | null;
  timings?: { core_ms: number; evidence_ms: number };
  [key: string]: unknown; // caller evidence fields merged in via MeasureEvidence
}

// Evidence probes run inside capturePage's single visit: afterScreenshot
// while the page is still at scroll 0, beforeScriptOff before the
// JavaScript-disabled reload. Results merge into MeasuredPage; supplying the
// argument records timings. review-capture-by-unit: holdAnimationsMs > 0
// pauses looping document-timeline animations at that time before each
// screenshot; tiles(i) names the screenshot file at scrollY i*800 (stop on
// null), recorded as scrolled_tiles.
export interface MeasureEvidence {
  afterScreenshot?: (browser: IsolatedBrowser | CaseBrowser, target: string) => Promise<Record<string, unknown>>;
  beforeScriptOff?: (browser: IsolatedBrowser | CaseBrowser, target: string) => Promise<Record<string, unknown>>;
  holdAnimationsMs?: number;
  tiles?: (index: number) => string | null;
}

// review-capture-by-unit light pass: the structural fields the selection
// engine reads, minus price candidates (judgment evidence, not selection).
export interface LightActionBounds {
  top: number;
  left: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}
export interface LightAction {
  tag: string;
  label: string;
  href: string | null;
  clipped_away: boolean;
  bounds: LightActionBounds;
  positioning: string;
}
export interface LightFirstScreen {
  scroll_y: number;
  vw: number;
  vh: number;
  actions: LightAction[];
  status?: string;
  [key: string]: unknown;
}
export interface LightMeasurement {
  structure_signature: { section_order: (string | null)[]; sections: { section: string | null; layout_shape: string; state?: string }[] };
  overflow_x_px: number;
  first_screen: LightFirstScreen;
}
export const EXPR_FIRST_SCREEN: string;
export function measurePageLight(browser: IsolatedBrowser | CaseBrowser, url: string, width: number, holdAnimationsMs?: number): Promise<LightMeasurement>;

export const VIEWPORTS: readonly number[];
export const PROBE_SNIPPET: string;
// satellite-test-waits: the real default bounds. Tests assert these values
// while injecting a short bound through the optional parameters below; every
// caller that passes no options runs with the defaults unchanged.
export const OP_TIMEOUT_MS: number;
export const LAUNCH_TIMEOUT_MS: number;
export interface OperationBoundOptions { opTimeoutMs?: number }
export interface LaunchBoundOptions { launchTimeoutMs?: number }
export class BrowserUnavailableError extends Error {
  binary: string | null;
  diagnostic: string;
  constructor(binary: string | null, diagnostic: string);
}
export function managedChromiumPath(): string | null;
export function realChromeBinary(): string | null;
export function preferRealChrome(env?: Record<string, string | undefined>): string | null;
export function resolveBrowserBinary(env: Record<string, string | undefined>): string | null;
export function bcOk(runtimeDir: string, args: string[], opts?: OperationBoundOptions): Promise<string>;
export const launchStats: { launches: number };
export function launchIsolatedBrowser(opts?: LaunchBoundOptions): Promise<IsolatedBrowser>; // throws BrowserUnavailableError when no usable browser
export function readBrowserVersion(browser: IsolatedBrowser): Promise<{
  protocolVersion: string;
  product: string;
  revision: string;
  userAgent: string;
  jsVersion: string;
}>;
export function openCaseBrowser(browser: IsolatedBrowser): Promise<CaseBrowser>;
export function closeCaseBrowser(caseBrowser: CaseBrowser): Promise<void>;
export function closeBrowser(browser: IsolatedBrowser): Promise<void>;
export function activateTab(port: number, targetPrefix: string): Promise<void>;
export function openBlankTab(browser: IsolatedBrowser | CaseBrowser): Promise<string>;
export function navigateTab(browser: IsolatedBrowser | CaseBrowser, target: string, url: string): Promise<void>;
export function openPage(browser: IsolatedBrowser | CaseBrowser, url: string): Promise<string>;
export function closePage(browser: IsolatedBrowser | CaseBrowser, target: string): Promise<void>;
export function setViewport(browser: IsolatedBrowser | CaseBrowser, target: string, width: number, height?: number): Promise<void>;
export const JS_FINISH_ANIMATIONS: string;
export function readPseudoElementRects(browser: IsolatedBrowser, target: string): Promise<Map<string, { left: number; top: number; width: number; height: number; right: number; bottom: number }>>;
export function evalOnPage(browser: IsolatedBrowser | CaseBrowser, target: string, expr: string): Promise<unknown>;
export function measurePage(browser: IsolatedBrowser | CaseBrowser, url: string, width: number, evidence?: MeasureEvidence): Promise<MeasuredPage>;
export function capturePage(browser: IsolatedBrowser | CaseBrowser, url: string, width: number, pngPath: string, evidence?: MeasureEvidence): Promise<MeasuredPage>;

// Nav-chrome capture ops (site-nav plan D8); pngPath null skips the PNG.
export interface MenuOpenMeasure {
  open: boolean;
  controls: number;
  last_link_visible: boolean;
  // phone-chrome-fit: tap-close on the open toggle and the JS-off cycle.
  closes: { tap: { closed: boolean; focus_on_toggle: boolean } };
  js_off: { opens: boolean; closes: boolean };
}
export interface ScrolledMeasure { scroll_y: number; pinned_visible: boolean; anchor_covered: boolean }
export interface AnchorMeasure { target_visible: boolean; covered_by_pinned: boolean }
// package-desktop-nav: the desktop nav form the page shows at >=1024.
// inline/collapsed pass the review rule; none/both fail it; wrapped,
// broken_labels and overflow_px judge an inline form; rows and links are
// unjudged diagnostics.
export interface HeaderFitMeasure {
  form: 'inline' | 'collapsed' | 'none' | 'both';
  wrapped: boolean;
  broken_labels: number;
  // label-lines: each measured control whose label takes more than one line.
  label_lines: Array<{ text: string; lines: number }>;
  overflow_px: number;
  links: number;
  rows: number;
}
// grouped-site-nav D5: open-panel measure for details.site-nav-group at
// desktop widths; the zero shape reports a page with no groups.
export interface NavGroupsMeasure {
  groups: number;
  overflow_px: number;
  hidden_links: number;
}
// header_fit is width-polymorphic (phone-chrome-fit D7): this shape at
// widths under 70rem, HeaderFitMeasure at 1024 and 1440.
export interface PhoneHeaderMeasure {
  brand_clipped: boolean;
  brand_text: string;
  broken_labels: number;
  clip_ancestors: string[];
  // label-lines: each measured control whose label takes more than one line.
  label_lines: Array<{ text: string; lines: number }>;
  overflow_x_px: number;
  toggle_visible: boolean;
}
export function captureMenuOpen(browser: IsolatedBrowser | CaseBrowser, url: string, width: number, height: number, pngPath: string | null): Promise<MenuOpenMeasure>;
export function captureNavGroupsOpen(browser: IsolatedBrowser | CaseBrowser, url: string, width: number, height: number, pngPath: string | null): Promise<NavGroupsMeasure>;
export function captureScrolled(browser: IsolatedBrowser | CaseBrowser, url: string, width: number, height: number, pngPath: string | null): Promise<ScrolledMeasure>;
export function captureAnchor(browser: IsolatedBrowser | CaseBrowser, url: string, anchorId: string, width: number, height: number, pngPath: string | null): Promise<AnchorMeasure>;
export function measureHeaderFit(browser: IsolatedBrowser | CaseBrowser, url: string, width: number, height: number, pngPath: string | null): Promise<HeaderFitMeasure>;
export function measurePhoneHeader(browser: IsolatedBrowser | CaseBrowser, url: string, width: number, height: number, pngPath: string | null): Promise<PhoneHeaderMeasure>;

export function probeTransform(html: string): string;

// link-states-stay-readable D4-D9: structural copy of contrast-core
// TextStyleEvidence (this file imports no .ts).
export interface TextStyleEvidence {
  selector: string;
  excerpt: string;
  foreground: string;
  fontSizePx: number;
  fontWeight: number;
  opacity: number;
  backgrounds: Array<{ selector: string; color: string; image: string; opacity: number }>;
  unresolvedReason?: string;
}
export interface StateContrastMeasure {
  measured: Array<{ width: number; scheme: 'light' | 'dark'; state: 'hover' | 'focus'; menu: string; records: TextStyleEvidence[] }>;
  unmeasured: Array<{ width: number; scheme: 'light' | 'dark'; state: 'hover' | 'focus'; selector: string; reason: string }>;
}
export function textStyleEvidenceExpression(rootExpr: string): string;
export function measureStateContrast(caseBrowser: CaseBrowser, url: string, options: { widths: number[]; height?: number; scheme: 'light' | 'dark' }): Promise<StateContrastMeasure>;
