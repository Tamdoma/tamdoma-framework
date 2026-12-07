import { describe, expect, test } from 'bun:test';
import {
  assessFontEvidence,
  type FontFaceEvidence
} from '../../../../workflow/scripts/capture-chain-evidence';
import type { SitePackageFont } from '../../../../skills/_shared/libraries/site-design';

const fontEntry = (family: string, weight = 400, firstScreen = true): SitePackageFont => ({
  family,
  role: 'body',
  licence: 'OFL-1.1',
  licence_path: 'fonts/OFL.txt',
  files: [{ path: `fonts/x-${weight}-normal.woff2`, sha256: 'a'.repeat(64), first_screen: firstScreen, weight, style: 'normal' }]
});

const face = (status: string, family = 'Inter', weight = 400): FontFaceEvidence => ({ family, weight, style: 'normal', status });

describe('assessFontEvidence', () => {
  const fonts = [fontEntry('Inter')];
  test('loaded and used faces pass', () => {
    expect(assessFontEvidence(fonts, { faces: [face('loaded')], used: ['Inter', 'sans-serif'] })).toEqual([]);
  });
  test('a face that failed to decode refuses', () => {
    expect(assessFontEvidence(fonts, { faces: [face('error')], used: ['Inter', 'sans-serif'] }).length).toBeGreaterThan(0);
  });
  test('a face never applied refuses', () => {
    expect(assessFontEvidence(fonts, { faces: [face('unloaded')], used: ['Inter', 'sans-serif'] }).length).toBeGreaterThan(0);
  });
  test('a loaded face whose family no text uses refuses', () => {
    expect(assessFontEvidence(fonts, { faces: [face('loaded')], used: ['serif'] }).length).toBeGreaterThan(0);
  });
});
