// Type surface for page-measure.mjs (sibling). Prep imports capturePage; the
// records test plus review-variants.mjs both import this module.
import type { ChildProcess } from "node:child_process";

export interface IsolatedBrowser {
  runtimeDir: string;
  binaryPath: string;
  port: number;
  child: ChildProcess;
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
}

export const VIEWPORTS: readonly number[];
export const PROBE_SNIPPET: string;
export class BrowserUnavailableError extends Error {
  binary: string | null;
  diagnostic: string;
  constructor(binary: string | null, diagnostic: string);
}
export function managedChromiumPath(): string | null;
export function realChromeBinary(): string | null;
export function preferRealChrome(env?: Record<string, string | undefined>): string | null;
export function resolveBrowserBinary(env: Record<string, string | undefined>): string | null;
export function bcOk(runtimeDir: string, args: string[]): Promise<void>;
export function launchIsolatedBrowser(): Promise<IsolatedBrowser>; // throws BrowserUnavailableError when no usable browser
export function closeBrowser(browser: IsolatedBrowser): Promise<void>;
export function activateTab(port: number, targetPrefix: string): Promise<void>;
export function openBlankTab(browser: IsolatedBrowser): Promise<string>;
export function navigateTab(browser: IsolatedBrowser, target: string, url: string): Promise<void>;
export function openPage(browser: IsolatedBrowser, url: string): Promise<string>;
export function closePage(browser: IsolatedBrowser, target: string): Promise<void>;
export function setViewport(browser: IsolatedBrowser, target: string, width: number, height?: number): Promise<void>;
export function evalOnPage(browser: IsolatedBrowser, target: string, expr: string): Promise<unknown>;
export function measurePage(browser: IsolatedBrowser, url: string, width: number): Promise<MeasuredPage>;
export function capturePage(browser: IsolatedBrowser, url: string, width: number, pngPath: string): Promise<MeasuredPage>;

// Nav-chrome capture ops (site-nav plan D8); pngPath null skips the PNG.
export interface MenuOpenMeasure { open: boolean; controls: number; last_link_visible: boolean }
export interface ScrolledMeasure { scroll_y: number; pinned_visible: boolean; anchor_covered: boolean }
export interface AnchorMeasure { target_visible: boolean; covered_by_pinned: boolean }
export interface HeaderFitMeasure { rows: number; overflow_px: number }
export function captureMenuOpen(browser: IsolatedBrowser, url: string, width: number, height: number, pngPath: string | null): Promise<MenuOpenMeasure>;
export function captureScrolled(browser: IsolatedBrowser, url: string, width: number, height: number, pngPath: string | null): Promise<ScrolledMeasure>;
export function captureAnchor(browser: IsolatedBrowser, url: string, anchorId: string, width: number, height: number, pngPath: string | null): Promise<AnchorMeasure>;
export function measureHeaderFit(browser: IsolatedBrowser, url: string, width: number, height: number, pngPath: string | null): Promise<HeaderFitMeasure>;

export function probeTransform(html: string): string;
