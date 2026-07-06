export interface PurchaseInvocation {
  siteId: string;
  domain: string;
}

export function recordPurchase(invocation: PurchaseInvocation): PurchaseInvocation {
  return invocation;
}
