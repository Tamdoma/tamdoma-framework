// Plans one keyword research run from the business records and the two saved location lists.
//
// Usage: bun plan-keywords.ts --business <dir> --route local|national|ecommerce --serp-list <file> --ads-list <file> --out <dir>
//   [--office <name>] [--overrides <file>] [--head-terms <file>] [--homepage-only]
// Reads language.yaml from <out>; an office run reads the full run folder's language.yaml beside --overrides.
// --overrides needs --route local: overrides.yaml {pins: {<service>: {<office>: <term>}}, main_keyword?: {<service>: <term>}}; an absent file means no pins.
// plan.yaml carries main_keyword_pins only when overrides.yaml pins a main keyword.
// --homepage-only (any route) records homepage_only: true in plan.yaml and writes no keyword-ideas tasks.
// With --office and --overrides, an existing phrases.yaml beside overrides.yaml must have the full run's main_keywords.
// --head-terms needs --office and --overrides: a YAML mapping of service to term, merged into the pins at --office and written back to --overrides.
// Every check runs before any write: overrides.yaml (only with --head-terms), then <out>/plan.yaml, then <out>/ideas-tasks.json. A halt writes nothing.
// Exit 0 printing `area: <name> <code>` first. Exit 1 printing `plan-keywords: <CODE>: <detail>` (ENTRIES_INVALID for a head-terms service
// that is not an offering or a blank term, OVERRIDE_STALE for a pin naming no offering or no GBP office, MAIN_KEYWORD_REFUSED for a
// main_keyword pin holding "near me" or a GBP office city, KEYWORD_REFUSED for a text DataForSEO would reject, listing every refused text by its record,
// GEO_AREAS_MISSING for a missing locations/<office>/geo-areas.md on the local route: create it with one town per line using admin-add-business-records.
// An empty file means no towns. Use admin-amend-business-records for later edits only). Exit 2 on bad usage.
import { existsSync, mkdirSync } from 'fs';
import * as path from 'path';
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';
import { readLocationRows } from '../../admin-add-business-records/scripts/business-facts';
import {
  KeywordResearchError,
  type Offering,
  ROUTES,
  buildPlan,
  ideasTasks,
  isRoute,
  pinHeadTerms,
  planMainKeywordPins,
  planOfficePages,
  planPins,
  readLanguage,
  readOverrides,
  readPhrases,
  readSettings,
  requireLanguage,
  requireMainKeywords,
  runCli,
  toYaml,
  writeAtomic
} from './keyword-research';

if (import.meta.main) {
  runCli('plan-keywords', ['business', 'route', 'serp-list', 'ads-list', 'out'] as const, ['office', 'overrides', 'head-terms'] as const, (args, usage) => {
    if (!isRoute(args.route)) usage(`unknown route "${args.route}"; expected ${ROUTES.join('|')}`);
    if (args.office !== undefined && args.route !== 'local') usage('--office needs --route local');
    if (args.overrides !== undefined && args.route !== 'local') usage('--overrides needs --route local');
    if (args['head-terms'] !== undefined && (args.office === undefined || args.overrides === undefined)) usage('--head-terms needs --office and --overrides');
    const settings = readSettings();
    const business = resolveRepoPathField(args.business);
    const overridesFile = args.overrides === undefined ? undefined : resolveRepoPathField(args.overrides);
    const out = resolveRepoPathField(args.out);
    const languageFile = path.join(args.office !== undefined && overridesFile !== undefined ? path.dirname(overridesFile) : out, 'language.yaml');
    const built = buildPlan({
      business,
      route: args.route as (typeof ROUTES)[number],
      lists: { serp: readLocationRows(resolveRepoPathField(args['serp-list'])), ads: readLocationRows(resolveRepoPathField(args['ads-list'])) },
      settings,
      office: args.office,
      language: readLanguage(languageFile)
    });
    const phrasesFile = path.join(args.office !== undefined && overridesFile !== undefined ? path.dirname(overridesFile) : out, 'phrases.yaml');
    if (existsSync(phrasesFile)) {
      const base = readPhrases(phrasesFile);
      if (args.office !== undefined) {
        requireMainKeywords(base, phrasesFile);
        requireLanguage(base, phrasesFile);
      }
      if (base.language_code !== undefined && base.language_code !== built.language_code) {
        throw new KeywordResearchError('LANGUAGE_MISMATCH', `${phrasesFile} is in ${base.language_code}, this run in ${built.language_code}: move the keyword and competition folders aside for another language`);
      }
    }
    const headTerms = args['head-terms'] === undefined ? undefined : resolveRepoPathField(args['head-terms']);
    const pinned =
      overridesFile === undefined
        ? null
        : { file: overridesFile, overrides: headTerms === undefined ? readOverrides(overridesFile) : pinHeadTerms(readOverrides(overridesFile), args.office!, headTerms, built) };
    const mainPins = pinned === null ? [] : planMainKeywordPins(pinned.overrides, pinned.file, built, business);
    const officePages = pinned === null ? undefined : planOfficePages(pinned.overrides, pinned.file, built, business);
    const planned =
      pinned === null
        ? built
        : {
            ...built,
            pins: planPins(pinned.overrides, pinned.file, built, business),
            ...(mainPins.length === 0 ? {} : { main_keyword_pins: mainPins }),
            ...(officePages === undefined ? {} : { office_pages: officePages })
          };
    const plan = args['homepage-only'] === true ? { ...planned, homepage_only: true } : planned;
    const tasks = ideasTasks(plan);
    if (pinned !== null && headTerms !== undefined) {
      mkdirSync(path.dirname(pinned.file), { recursive: true });
      writeAtomic(pinned.file, toYaml(pinned.overrides));
    }
    mkdirSync(out, { recursive: true });
    writeAtomic(path.join(out, 'plan.yaml'), toYaml(plan));
    writeAtomic(path.join(out, 'ideas-tasks.json'), `${JSON.stringify(tasks, null, 2)}\n`);
    return [
      `area: ${plan.area.name} ${plan.area.ads_location_code}`,
      `language: ${plan.language_code}${plan.ads_language_code === undefined ? ', no Ads language filter' : ''}`,
      `offerings: ${plan.offerings.map((offering: Offering) => offering.service).join(', ')}`,
      `ideas tasks: ${tasks.length}`
    ];
  }, ['homepage-only'] as const);
}
