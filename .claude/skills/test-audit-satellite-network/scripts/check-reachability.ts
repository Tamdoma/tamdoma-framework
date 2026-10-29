#!/usr/bin/env bun
// Purpose: verify every indexable sitemap route is reachable by same-origin
// rendered anchors from the homepage route.
// Halt codes: UNREACHED_PAGE.
// Fixtures: run-fixtures reachability cases.
import { runCli } from './audit-core';
await runCli('check-reachability');
