import { expect, test } from 'bun:test';
import { geoKey, siteRegionNames, slugify } from '../lib/pool-paths';

// accent-safe-slugs criteria 1/2: decomposable accents fold to base letters.
test('slugify folds accented letters to their base letter', () => {
  expect(slugify('Arōe Health')).toBe('aroe-health');
  expect(slugify('Café Señor Müller')).toBe('cafe-senor-muller');
});

// accent-safe-slugs criterion 3: pure-ASCII output is byte-identical to the
// pre-fold rule, pinned as literals so a fold regression on ASCII goes red.
test('slugify keeps ASCII output unchanged', () => {
  expect(slugify('Copper Air')).toBe('copper-air');
  expect(slugify('HVAC Co.')).toBe('hvac-co');
});

// accent-safe-slugs criterion 4: letters with no decomposition (ø, ß, ł)
// stay separators under NFKD + mark-strip.
test('slugify keeps non-decomposing letters as separators', () => {
  expect(slugify('Søren Clinic')).toBe('s-ren-clinic');
  expect(slugify('Weiß')).toBe('wei');
  expect(slugify('Łódź')).toBe('odz');
});

test('geoKey folds an accented city', () => {
  expect(geoKey({ city: 'São Paulo', region: 'SP', country: 'BR' })).toBe('sao-paulo-sp');
});

test('geoKey keeps an ASCII city unchanged', () => {
  expect(geoKey({ city: 'Phoenix', region: 'AZ', country: 'US' })).toBe('phoenix-az');
});

// page-noun-builder criterion 2: region names are the site's effective region
// plus the network's recorded service_area entries — never pooled places.
test('siteRegionNames returns the effective site region plus service_area', () => {
  const config = {
    geography: { region: 'AZ', country: 'US', service_area: ['Tucson', 'Gulf Breeze'] },
    sites: [
      { site_id: 'site-co', target_city: 'Denver', region: 'CO' },
      { site_id: 'site-az', target_city: 'Tucson' }
    ]
  };
  // A site-recorded region wins over the network region.
  expect(siteRegionNames(config, 'site-co')).toEqual(['CO', 'Tucson', 'Gulf Breeze']);
  // A site without its own region inherits the network's.
  expect(siteRegionNames(config, 'site-az')).toEqual(['AZ', 'Tucson', 'Gulf Breeze']);
  // An absent site entry contributes only the service-area entries.
  expect(siteRegionNames(config, 'site-missing')).toEqual(['Tucson', 'Gulf Breeze']);
});

test('siteRegionNames tolerates an absent service_area', () => {
  const config = {
    geography: { region: 'AZ', country: 'US' },
    sites: [{ site_id: 'site-1', target_city: 'Tucson' }]
  };
  expect(siteRegionNames(config, 'site-1')).toEqual(['AZ']);
});
