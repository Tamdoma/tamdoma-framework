// purchase-command planning stub: runPurchase is implemented in the product
// commit; the criterion tests fail red here on its missing behavior.
export interface RunPurchaseOptions {
  configPath: string;
  ledgerPath: string;
  networkRoot: string;
  siteId?: string;
  fetcher?: unknown;
  resolveToken?: unknown;
  sleep?: (milliseconds: number) => Promise<void>;
  now?: () => string;
}

export async function runPurchase(_options: RunPurchaseOptions): Promise<{ ok: true; unready: string[] }> {
  throw new Error('runPurchase not implemented');
}
