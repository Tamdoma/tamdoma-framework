/**
 * discovery.ts — CSP contribution inputs found by name inside the project.
 *
 * Both write-policy.ts and verify-csp-freshness.ts read the same set, so a
 * caller can never diverge the compile from the freshness recompute.
 * Two input families are discovered: font-delivery notes (the project-root
 * note plus the per-offer notes) and embed notes (csp-embed-*.json directly
 * in the project root).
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

// Every regular file directly in the project root named csp-embed-*.json,
// sorted so one input tree always compiles the same contribution order.
// Root level only: a note inside src/ or any subdirectory is not an input.
export function discoverEmbedNotes(project: string): string[] {
  if (!fs.existsSync(project)) {
    return [];
  }
  return fs
    .readdirSync(project, { withFileTypes: true })
    .filter((entry) => entry.isFile() && /^csp-embed-.+\.json$/.test(entry.name))
    .map((entry) => path.join(project, entry.name))
    .sort();
}
