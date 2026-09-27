#!/usr/bin/env bun
// Purpose: validate rendered robots.txt and sitemap.xml contain required crawl directives and URL entries.
// Halt codes: SITEMAP_OR_ROBOTS_INVALID.
// Fixtures: run-fixtures invalidSitemap case.
import { runCli } from './audit-core';
await runCli('check-sitemap-and-robots');
