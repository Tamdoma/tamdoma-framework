#!/usr/bin/env bun
// Wireframe reader CLI: prints the joined view of one route (libraries/wireframe) as JSON.
//
// Usage:
//   read-wireframes.ts --wireframes <W> --route <route>
//
// A refused layout or route exits 1 with the WireframeError message. A missing flag exits 2.
import { parseArgs } from 'node:util';
import { WireframeError, joinRoute, readWireframes } from '../libraries/wireframe/wireframe';

const { values } = parseArgs({ options: { wireframes: { type: 'string' }, route: { type: 'string' } }, strict: true });

if (values.wireframes === undefined || values.route === undefined) {
  process.stderr.write('usage: read-wireframes.ts --wireframes <W> --route <route>\n');
  process.exit(2);
}

try {
  process.stdout.write(JSON.stringify(joinRoute(readWireframes(values.wireframes), values.route), null, 2) + '\n');
} catch (error) {
  if (!(error instanceof WireframeError)) throw error;
  process.stderr.write(`${error.message}\n`);
  process.exit(1);
}
