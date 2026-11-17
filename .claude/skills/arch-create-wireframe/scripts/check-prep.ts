// Prep gate: exit 1 with one line per thin own read (from the current reads.yaml), per page needing a disclosure
// whose text is missing, and per stale override key. Facts-only pages with no read (skipped, unread, none) are never named.
// Usage: bun check-prep.ts --evidence <E> --business <dir> --wireframes <W> [--defaults <json>]
import * as path from 'path';
import { type RouteFactsPage, readOverrides, readRouteFacts, wireframeLayout } from '../../_shared/libraries/wireframe/wireframe';
import { EVIDENCE_FILES, readDefaults, readReadCounts } from './wireframe-evidence';
import { type BlankDisclosure, WireframeScriptError, readSidecars, readTrust, runWireframeCli, sectionPatterns, staleOverrides } from './wireframe-scripts';

// The read a page's own competition read gave it, thin or not; geo pages are named through their parent.
const ownRead = (page: RouteFactsPage): string | null =>
  page.page_role === 'geo_area' ? null : page.evidence.kind === 'read' ? page.evidence.read.id : page.evidence.reason === 'thin' ? (page.evidence.read?.id ?? null) : null;

runWireframeCli('check-prep', ['evidence', 'business', 'wireframes'], ['defaults'], (args) => {
  readDefaults(args.defaults);
  const layout = wireframeLayout(args.wireframes);
  const pages = readRouteFacts(path.join(args.evidence, 'route-facts.yaml')).pages;
  const readsFile = path.join(args.evidence, EVIDENCE_FILES.reads);
  const reads = new Map(readReadCounts(readsFile).map((entry) => [entry.read, entry]));
  const thin = pages.flatMap((page: RouteFactsPage) => {
    const read = ownRead(page);
    if (read === null) return [];
    const counts = reads.get(read);
    if (counts === undefined) throw new WireframeScriptError('EVIDENCE_STALE', `${readsFile}: read ${read} of ${page.route} is missing; rerun prep`);
    return counts.thin ? [`THIN_READ ${page.route} ${read} usable_page1 ${counts.usable_page1}`] : [];
  });
  const blank = readTrust(args.business).blank.flatMap((entry: BlankDisclosure) =>
    pages.filter((page: RouteFactsPage) => entry.page_types.includes(page.template_type)).map((page: RouteFactsPage) => `DISCLOSURE_TEXT_MISSING ${page.route} disclosures[${entry.index}]`)
  );
  const stems = new Set([...pages.map((page: RouteFactsPage) => page.stem), ...readSidecars(args.wireframes).keys()]);
  const stale = staleOverrides(readOverrides(layout.overrides), stems, new Set(sectionPatterns().keys())).map((key: string) => `OVERRIDE_STALE: ${layout.overrides}: ${key}`);
  const lines = [...thin, ...blank, ...stale];
  if (lines.length > 0) {
    console.log(lines.join('\n'));
    return process.exit(1);
  }
  return [`PREP_OK ${pages.length} pages`];
});
