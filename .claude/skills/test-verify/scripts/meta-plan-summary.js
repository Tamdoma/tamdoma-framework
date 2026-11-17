#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { parseMetaMapping, MetaMappingError } = require('../../_shared/libraries/meta-slice/meta-mapping');

const TITLE_CAP = 60;
const DESCRIPTION_CAP = 160;

function parseArgs(argv) {
  const args = { mapping: null, dist: null };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--mapping') args.mapping = argv[index + 1];
    if (argv[index] === '--dist') args.dist = argv[index + 1];
  }
  return args;
}

function planViolations(records) {
  const violations = [];
  for (const record of records) {
    if (!record.title) violations.push(`META_PLAN_TITLE_MISSING:${record.route}`);
    if (record.title.length > TITLE_CAP) violations.push(`META_PLAN_TITLE_OVERCAP:${record.route}:${record.title.length}`);
    if (!record.description) violations.push(`META_PLAN_DESCRIPTION_MISSING:${record.route}`);
    if (record.description.length > DESCRIPTION_CAP) violations.push(`META_PLAN_DESCRIPTION_OVERCAP:${record.route}:${record.description.length}`);
  }

  const duplicates = (readValue, code) => {
    const firstRouteByValue = new Map();
    for (const record of records) {
      const value = readValue(record);
      if (!value) continue;
      const firstRoute = firstRouteByValue.get(value);
      if (firstRoute) violations.push(`${code}:${firstRoute},${record.route}`);
      else firstRouteByValue.set(value, record.route);
    }
  };
  duplicates(record => record.title, 'META_PLAN_TITLE_DUPLICATE');
  duplicates(record => record.description, 'META_PLAN_DESCRIPTION_DUPLICATE');

  return violations;
}

function renderedSlice(distPath) {
  const extractorPath = path.join(__dirname, 'extract-meta-slice.js');
  const result = spawnSync('node', [extractorPath, distPath], { encoding: 'utf8' });
  if (result.status !== 0) {
    process.stderr.write(result.stderr || `extract-meta-slice exited ${result.status}`);
    process.exit(2);
  }
  return result.stdout.trim().split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line));
}

function main() {
  const args = parseArgs(process.argv.slice(2));

  let markdown;
  try {
    if (!args.mapping) throw new Error('missing --mapping');
    markdown = fs.readFileSync(args.mapping, 'utf8');
  } catch (error) {
    process.stderr.write(`META_PLAN_UNREADABLE:${args.mapping || ''}\n`);
    process.exit(2);
  }

  let mapping;
  try {
    mapping = parseMetaMapping(markdown);
  } catch (error) {
    if (!(error instanceof MetaMappingError)) throw error;
    process.stderr.write(`META_PLAN_UNREADABLE:${args.mapping}\n${error.message}\n`);
    process.exit(2);
  }

  const plan = Array.from(mapping.values());
  const rendered = args.dist ? renderedSlice(args.dist) : null;

  process.stdout.write(JSON.stringify({
    plan,
    plan_violations: planViolations(plan),
    rendered
  }) + '\n');
}

if (require.main === module) {
  main();
}
