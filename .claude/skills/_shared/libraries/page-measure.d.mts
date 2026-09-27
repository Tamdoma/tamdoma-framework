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
export function launchIsolatedBrowser(): Promise<IsolatedBrowser>; // exits 3 on BROWSER_UNAVAILABLE
export function closeBrowser(browser: IsolatedBrowser): Promise<void>;
export function openPage(browser: IsolatedBrowser, url: string): Promise<string>;
export function closePage(browser: IsolatedBrowser, target: string): Promise<void>;
export function setViewport(browser: IsolatedBrowser, target: string, width: number, height?: number): Promise<void>;
export function evalOnPage(browser: IsolatedBrowser, target: string, expr: string): Promise<unknown>;
export function measurePage(browser: IsolatedBrowser, url: string, width: number): Promise<MeasuredPage>;
export function capturePage(browser: IsolatedBrowser, url: string, width: number, pngPath: string): Promise<MeasuredPage>;
export function probeTransform(html: string): string;
