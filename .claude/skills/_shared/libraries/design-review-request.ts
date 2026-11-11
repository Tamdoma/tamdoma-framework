// The shared design-review-request shape and merge (network-text-gates D8):
// one merge for the design check and the gate so design-prep's repair handoff
// sees the same file whichever pass wrote it.

export interface ReviewRequest {
  reasons?: unknown;
  pairs?: unknown;
  consumed_at?: unknown;
  [key: string]: unknown;
}

export const REVIEW_REQUEST_SCHEMA = {
  type: 'object',
  required: ['reasons', 'pairs', 'source'],
  properties: {
    reasons: { type: 'array' },
    pairs: { type: 'array' },
    source: { type: 'string' },
  },
};

// A refusal joins an unconsumed request (its pending reasons survive) but
// replaces a consumed one: design-prep's isConsumed keys on
// design_revisions[siteId] >= revision, so merging into a consumed request
// would eat the new refusal and no repair handoff would ever emit.
export const mergeReviewRequest = (existing: ReviewRequest | null, reasons: string[], pairs: string[][]): ReviewRequest => {
  if (existing === null || existing.consumed_at !== undefined) {
    return { reasons, pairs, source: 'package-text-repeat' };
  }
  const mergedReasons = [...(Array.isArray(existing.reasons) ? existing.reasons : []), ...reasons];
  const mergedPairs = [...(Array.isArray(existing.pairs) ? existing.pairs : []), ...pairs];
  return {
    ...existing,
    reasons: [...new Set(mergedReasons)],
    pairs: [...new Set(mergedPairs)],
    source: existing.source ?? 'package-text-repeat',
  };
};
