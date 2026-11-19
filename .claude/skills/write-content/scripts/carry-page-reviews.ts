#!/usr/bin/env bun
// Carries the reviews customers/google-reviews-by-page.md assigns to each page route into that
// route's unit spec as inputs.reviews, byte for byte and in record order. Prep runs it as Step 5d.
// Pool and note rows never enter a spec. A missing record gives every written spec [].
//
// Usage: bun carry-page-reviews.ts --record <business_data_path>/customers/google-reviews-by-page.md --specs <dir> [unit_id ...]
// Specs are every <dir>/*.yaml except `_`-prefixed files and internal-links.yaml. Route labels are
// checked against every spec; with unit ids only <dir>/<unit_id>.yaml is written.
// Everything is parsed and checked before any write; one stop writes nothing.
// Exit 0 printing `REVIEWS <unit_id> <n>` per written spec. Exit 1 printing
// `carry-page-reviews: <CODE>: <label or line>: <detail>; edit <record> by hand and rerun the step` on stderr.
// Exit 2 on missing arguments.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';
import { type YamlRecord, isRecord } from '../../admin-add-business-records/scripts/business-facts';
import { type Bad, type Shape, readYamlFile, text, toYaml, writeAtomic } from '../../arch-research-keywords/scripts/keyword-research';

type ReviewsCode = 'LABEL_UNKNOWN' | 'ROW_INVALID' | 'ROUTE_UNKNOWN' | 'SPEC_INVALID';
type Review = { reviewer: string; stars: number; quote: string; source: string };
type RouteRow = { route: string; review: Review };
type Spec = { file: string; unitId: string; route: string; spec: YamlRecord; inputs: YamlRecord };

class ReviewsError extends Error {
  constructor(code: ReviewsCode, where: string, detail: string) {
    super(`${code}: ${where}: ${detail}`);
  }
}

const ROW = /^- (.+?): (.*)$/;
const BODY = /^(.+?), ([1-5]) stars: "(.+)" \(source: (.+)\)$/;
const POOL = /^Pool \s*\S/;

const mapping: Shape<YamlRecord> = (value, where, bad) => (isRecord(value) ? value : bad(where, 'must be a mapping'));

function parseReview(label: string, body: string): Review {
  const match = BODY.exec(body);
  if (match === null) throw new ReviewsError('ROW_INVALID', label, 'body must read <reviewer>, <1-5> stars: "<quote>" (source: <source>)');
  const [, reviewer, stars, quote, source] = match;
  return { reviewer, stars: Number(stars), quote, source };
}

function parseRecord(content: string): RouteRow[] {
  return content.split('\n').flatMap((line: string): RouteRow[] => {
    if (line.trim() === '' || line.startsWith('#')) return [];
    const match = ROW.exec(line);
    if (match === null) throw new ReviewsError('LABEL_UNKNOWN', line, 'not a `- <label>: <body>` row');
    const [, label, body] = match;
    if (label === 'Note') return [];
    if (label.startsWith('/')) return [{ route: label, review: parseReview(label, body) }];
    if (POOL.test(label)) {
      parseReview(label, body);
      return [];
    }
    throw new ReviewsError('LABEL_UNKNOWN', label, 'label must be a route starting /, Pool <service> or Note');
  });
}

function readSpec(file: string, unitId: string): Spec {
  const bad: Bad = (where, detail) => {
    throw new ReviewsError('SPEC_INVALID', file, `${where}: ${detail}`);
  };
  if (!existsSync(file)) bad(unitId, 'no spec file');
  const spec = mapping(readYamlFile(file), 'spec', bad);
  return { file, unitId, route: text(spec.route, 'route', bad), spec, inputs: mapping(spec.inputs, 'inputs', bad) };
}

if (import.meta.main) {
  const { values, positionals } = parseArgs({ options: { record: { type: 'string' }, specs: { type: 'string' } }, allowPositionals: true, strict: true });
  const { record: recordArg, specs: specsArg } = values;
  if (recordArg === undefined || specsArg === undefined) {
    console.error('carry-page-reviews: usage: carry-page-reviews.ts --record <customers/google-reviews-by-page.md> --specs <dir> [unit_id ...]');
    process.exit(2);
  }
  const record: string = resolveRepoPathField(recordArg);
  const specs: string = resolveRepoPathField(specsArg);
  try {
    const rows = existsSync(record) ? parseRecord(readFileSync(record, 'utf8')) : [];
    const all = readdirSync(specs)
      .filter((name: string) => name.endsWith('.yaml') && !name.startsWith('_') && name !== 'internal-links.yaml')
      .map((name: string) => readSpec(join(specs, name), name.slice(0, -'.yaml'.length)));
    const routes = new Set(all.map((spec: Spec) => spec.route));
    const unknown = rows.find((row: RouteRow) => !routes.has(row.route));
    if (unknown !== undefined) throw new ReviewsError('ROUTE_UNKNOWN', unknown.route, 'no unit spec has this route');
    const targets = positionals.length > 0 ? positionals.map((unit: string) => readSpec(join(specs, `${unit}.yaml`), unit)) : all;
    const carried = targets.map((spec: Spec): [Spec, Review[]] => [spec, rows.filter((row: RouteRow) => row.route === spec.route).map((row: RouteRow) => row.review)]);
    for (const [spec, reviews] of carried) writeAtomic(spec.file, toYaml({ ...spec.spec, inputs: { ...spec.inputs, reviews } }));
    console.log(carried.map(([spec, reviews]) => `REVIEWS ${spec.unitId} ${reviews.length}`).join('\n'));
  } catch (error) {
    if (!(error instanceof ReviewsError)) throw error;
    console.error(`carry-page-reviews: ${error.message}; edit ${record} by hand and rerun the step`);
    process.exit(1);
  }
}
