// Prep gate: exit 1 with one line per page needing a disclosure whose text is missing and per stale override key.
// A thin read is a note plan-units.ts prints, never a stop here (AM1).
// Usage: bun check-prep.ts --evidence <E> --business <dir> --wireframes <W> [--defaults <json>]
import * as path from 'path';
import { type RouteFactsPage, readOverrides, readRouteFacts, wireframeLayout } from '../../_shared/libraries/wireframe/wireframe';
import { readDefaults } from './wireframe-evidence';
import { type BlankDisclosure, readSidecars, readTrust, runWireframeCli, sectionPatterns, staleOverrides } from './wireframe-scripts';

runWireframeCli('check-prep', ['evidence', 'business', 'wireframes'], ['defaults'], (args) => {
  readDefaults(args.defaults);
  const layout = wireframeLayout(args.wireframes);
  const pages = readRouteFacts(path.join(args.evidence, 'route-facts.yaml')).pages;
  const blank = readTrust(args.business).blank.flatMap((entry: BlankDisclosure) =>
    pages.filter((page: RouteFactsPage) => entry.page_types.includes(page.template_type)).map((page: RouteFactsPage) => `DISCLOSURE_TEXT_MISSING ${page.route} disclosures[${entry.index}]`)
  );
  const stems = new Set([...pages.map((page: RouteFactsPage) => page.stem), ...readSidecars(args.wireframes).keys()]);
  const stale = staleOverrides(readOverrides(layout.overrides), stems, new Set(sectionPatterns().keys())).map((key: string) => `OVERRIDE_STALE: ${layout.overrides}: ${key}`);
  const lines = [...blank, ...stale];
  if (lines.length > 0) {
    console.log(lines.join('\n'));
    return process.exit(1);
  }
  return [`PREP_OK ${pages.length} pages`];
});
