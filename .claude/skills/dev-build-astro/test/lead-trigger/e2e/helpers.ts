import type { Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const gtmStubPath = path.join(here, '..', 'projects', 'shared-gtm', 'gtm-stub.js');

export type Lead = { event: string; form_name: string; form_location: string };

/** Serve gtm-stub.js for every gtm.js request; returns the request URLs seen. */
export async function routeGtmStub(page: Page): Promise<string[]> {
  const stubBody = fs.readFileSync(gtmStubPath, 'utf-8');
  const hits: string[] = [];
  await page.route('**googletagmanager.com/gtm.js**', async (route) => {
    hits.push(route.request().url());
    await route.fulfill({ contentType: 'application/javascript', body: stubBody });
  });
  return hits;
}

export const getLeads = (page: Page): Promise<Lead[]> =>
  page.evaluate(() => (window as unknown as { __leads?: Lead[] }).__leads ?? []);

export const waitLeads = (page: Page): Promise<unknown> =>
  page.waitForFunction(() => Array.isArray((window as unknown as Record<string, unknown>).__leads));

type DataLayerEntry = { 0?: unknown; 1?: unknown; 2?: { form_name?: string; form_location?: string } };

/** Raw dataLayer reads: every gtag() call queues an arguments object. */
export const getGenerateLeads = (page: Page): Promise<{ form_name?: string; form_location?: string }[]> =>
  page.evaluate(() => {
    const dl = ((window as unknown as { dataLayer?: DataLayerEntry[] }).dataLayer ?? []);
    return dl
      .filter((e) => e && e[0] === 'event' && e[1] === 'generate_lead')
      .map((e) => e[2] ?? {});
  });
