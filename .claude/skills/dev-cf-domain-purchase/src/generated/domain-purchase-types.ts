export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };

export type SlugType = 'exact' | 'partial' | 'branded' | 'operator-supplied';

export interface DomainCandidate {
  domain: string;
  slugType: SlugType;
  source: 'generated' | 'operator-supplied' | 'expired';
}

export interface AvailabilityResult {
  name: string;
  registrable: boolean;
  reason: string | null;
  premium: boolean;
  pricing: {
    registration_cost: number;
    renewal_cost: number;
    currency: string;
  } | null;
}

export interface PurchaseSelection {
  site_id: string;
  account_id: string;
  domain: string;
  registration_cost: number;
  currency: string;
}
