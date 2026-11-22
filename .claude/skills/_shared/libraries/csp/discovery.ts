/**
 * discovery.ts — CSP contribution inputs found by name inside the project.
 *
 * Both write-policy.ts and verify-csp-freshness.ts read the same set, so a
 * caller can never diverge the compile from the freshness recompute.
 * Today the only discovered input is the font-delivery note;
 * csp-embed-notes adds embed-note discovery to this module after N3.
 */

import * as fs from 'fs';
import * as path from 'path';

// <project>/font-delivery.json plus every immediate
// <project>/src/offers/<slug>/font-delivery.json, in a stable order so one
// input tree always compiles the same contribution order. Design-stage
// _font-delivery.json files are never discovered (a different name).
export function discoverFontDeliveryNotes(project: string): string[] {
  const notes: string[] = [];
  const root = path.join(project, 'font-delivery.json');
  if (fs.existsSync(root)) {
    notes.push(root);
  }
  const offersDir = path.join(project, 'src', 'offers');
  if (fs.existsSync(offersDir)) {
    const slugs = fs
      .readdirSync(offersDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();
    for (const slug of slugs) {
      const note = path.join(offersDir, slug, 'font-delivery.json');
      if (fs.existsSync(note)) {
        notes.push(note);
      }
    }
  }
  return notes;
}
