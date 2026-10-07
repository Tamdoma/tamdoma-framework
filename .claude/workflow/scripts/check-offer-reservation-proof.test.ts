// CHECK OFFER RESERVATION PROOF - unit half of the run/check pair for the
// live offer-reservation proof (plan D7, done-criterion 5). Exercises
// verifyOffersYaml from run-offer-reservation-proof.ts on fixture offers-v1
// text only; it never spawns a consumer or a claude session.

import { expect, test } from 'bun:test';
import { verifyOffersYaml, type OfferProofExpected } from './run-offer-reservation-proof';

const EXPECTED: OfferProofExpected = {
  slug: 'offer-proof',
  forms_key_env: 'FORM_ACCESS_KEY_OFFER_PROOF',
  forms_source_ref: '/.spec/shared/business/integrations/offers/offer-proof/form-access-key.txt',
  routes: ['/offer-proof', '/offer-proof/v/a', '/offer-proof/v/b', '/offer-proof/disclaimer', '/offer-proof/thank-you'],
};

// Same entry shape reserve-offer.ts writes (yaml.dump lineWidth -1 keeps
// flow lists inline); only fields under assertion matter.
const PASS_TEXT = [
  '$schema: offers-v1',
  'offers:',
  '- slug: offer-proof',
  "  reserved_at: '2026-10-07T00:00:00.000Z'",
  '  folders: [src/offers/offer-proof/, public/offers/offer-proof/]',
  '  routes: [/offer-proof, /offer-proof/v/a, /offer-proof/v/b, /offer-proof/disclaimer, /offer-proof/thank-you]',
  '  optional_routes: [/offer-proof/privacy]',
  '  sitemap_urls: [/offer-proof, /offer-proof/v/a, /offer-proof/v/b, /offer-proof/disclaimer, /offer-proof/privacy]',
  '  form_entries: [offer-proof-lead]',
  '  forms_key_env: FORM_ACCESS_KEY_OFFER_PROOF',
  '  forms_source_ref: /.spec/shared/business/integrations/offers/offer-proof/form-access-key.txt',
  '',
].join('\n');

test('accepts the offers-v1 entry reserve-offer writes', () => {
  const result = verifyOffersYaml(PASS_TEXT, EXPECTED);
  expect(result.failures).toEqual([]);
  expect(result.pass).toBe(true);
  expect(result.entry).not.toBeNull();
  expect((result.entry as Record<string, unknown>).slug).toBe('offer-proof');
});

test('fails when the offer slug is absent', () => {
  const result = verifyOffersYaml('$schema: offers-v1\noffers: []\n', EXPECTED);
  expect(result.pass).toBe(false);
  expect(result.failures.some((failure) => failure.startsWith('slug-missing'))).toBe(true);
});

test('fails when a variant route is absent', () => {
  const text = PASS_TEXT.replace('[/offer-proof, /offer-proof/v/a, /offer-proof/v/b,', '[/offer-proof, /offer-proof/v/a,');
  const result = verifyOffersYaml(text, EXPECTED);
  expect(result.pass).toBe(false);
  expect(result.failures).toContain('route-missing: /offer-proof/v/b');
});

test('fails on a wrong forms_key_env', () => {
  const text = PASS_TEXT.replace('FORM_ACCESS_KEY_OFFER_PROOF', 'FORM_ACCESS_KEY_OTHER');
  const result = verifyOffersYaml(text, EXPECTED);
  expect(result.pass).toBe(false);
  expect(result.failures.some((failure) => failure.startsWith('forms-key-env-mismatch'))).toBe(true);
});
