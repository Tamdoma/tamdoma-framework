#!/usr/bin/env node

import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import yaml from 'js-yaml';
import { assertNoPlaceholders } from '../../../../skills/_shared/subroutines/detection/placeholder-scanning.mjs';

const BLOCKED_LABEL = 'RESEARCH ARTICLE BLOCKED - DATA NOT CALCULATED';

/** @typedef {{ frontmatter: Record<string, unknown>, body: string }} MarkdownArtifact */

function usage() {
  return `research-article-deliverables.mjs

Usage:
  research-article-deliverables.mjs --runtime-root <path> [--output-root seo/deliverables/pr] [--run-date yyyy-mm-dd]

Writes:
  <runtime-root>/research-article-deliverable-notes.json
  <output-root>/{client_slug}-research-article-mm-dd-yyyy.md
`;
}

/** @param {string[]} argv */
function parseArgs(argv) {
  /** @type {Record<string, string | boolean>} */
  const flags = {};
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token.startsWith('--')) throw new Error(`Unexpected positional argument: ${token}`);
    const key = token.slice(2);
    const next = argv[index + 1];
    if (next === undefined || next.startsWith('--')) {
      flags[key] = true;
    } else {
      flags[key] = next;
      index += 1;
    }
  }
  return flags;
}

/** @param {Record<string, string | boolean>} flags @param {string} name */
function requireStringFlag(flags, name) {
  const value = flags[name];
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error(`Missing required flag --${name}`);
  }
  return value;
}

/** @param {Record<string, string | boolean>} flags @param {string} name @param {string} fallback */
function optionalStringFlag(flags, name, fallback) {
  const value = flags[name];
  return typeof value === 'string' && value.length > 0 ? value : fallback;
}

/** @param {string} path */
function readText(path) {
  return readFileSync(path, 'utf8').replace(/^\uFEFF/, '');
}

/** @param {string} path @param {string} text */
function writeText(path, text) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text, 'utf8');
}

/** @param {string} path @returns {MarkdownArtifact} */
function readMarkdownArtifact(path) {
  const text = readText(path);
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  if (!match) throw new Error(`Markdown artifact frontmatter is malformed: ${path}`);
  const frontmatter = yaml.load(match[1]);
  if (!frontmatter || typeof frontmatter !== 'object' || Array.isArray(frontmatter)) {
    throw new Error(`Markdown artifact frontmatter must be an object: ${path}`);
  }
  return {
    frontmatter: /** @type {Record<string, unknown>} */ (frontmatter),
    body: match[2],
  };
}

/** @param {Record<string, unknown>} object @param {string} field */
function getStringField(object, field) {
  const value = object[field];
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error(`Expected non-empty string frontmatter field: ${field}`);
  }
  return value;
}

/** @param {string} value */
function requireRunDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error(`Run date must be yyyy-mm-dd: ${value}`);
  }
  return value;
}

/** @param {string} runDate */
function formatDeliverableDate(runDate) {
  const [year, month, day] = runDate.split('-');
  return `${month}-${day}-${year}`;
}

/** @param {Record<string, unknown>} notes @param {string} requestedDate @param {string} draftedRunDate */
function resolveRunDate(notes, requestedDate, draftedRunDate) {
  const runDate = requireRunDate(draftedRunDate);
  if (requestedDate && requestedDate !== runDate) {
    throw new Error(`Run date mismatch: research-article.md uses ${runDate}, requested ${requestedDate}`);
  }
  if (typeof notes.run_date === 'string' && notes.run_date.length > 0) {
    if (notes.run_date !== runDate) {
      throw new Error(`Run date mismatch: research-article.md uses ${runDate}, existing notes use ${notes.run_date}`);
    }
  }
  return runDate;
}

/** @param {string} notesPath */
function readExistingNotes(notesPath) {
  if (!existsSync(notesPath)) return {};
  const parsed = JSON.parse(readText(notesPath));
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`Research article deliverable notes must be a JSON object: ${notesPath}`);
  }
  return /** @type {Record<string, unknown>} */ (parsed);
}

/** @param {string} path */
function readContinuityRecord(path) {
  const parsed = JSON.parse(readText(path));
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`Research article continuity record must be a JSON object: ${path}`);
  }
  return /** @type {Record<string, unknown>} */ (parsed);
}

/** @param {string} body @param {string} section */
function extractSection(body, section) {
  const lines = body.replace(/\r\n/g, '\n').split('\n');
  const sectionHeading = section.toLowerCase();
  let current = '';
  let buffer = [];
  for (const line of lines) {
    const match = /^##\s+(.+?)\s*$/.exec(line);
    if (match) {
      if (current === sectionHeading) return buffer.join('\n').trim();
      current = match[1].trim().toLowerCase();
      buffer = [];
    } else if (current) {
      buffer.push(line);
    }
  }
  return current === sectionHeading ? buffer.join('\n').trim() : '';
}

/** @param {string} body @param {string} section */
function extractArticleBodySection(body, section) {
  const articleBody = extractSection(body, 'Article Body');
  const lines = articleBody.replace(/\r\n/g, '\n').split('\n');
  const sectionHeading = section.toLowerCase();
  let current = '';
  let buffer = [];
  for (const line of lines) {
    const match = /^###\s+(.+?)\s*$/.exec(line);
    if (match) {
      if (current === sectionHeading) return buffer.join('\n').trim();
      current = match[1].trim().toLowerCase();
      buffer = [];
    } else if (current) {
      buffer.push(line);
    }
  }
  return current === sectionHeading ? buffer.join('\n').trim() : '';
}

/** @param {string} body */
function articleBodyWithoutSources(body) {
  const articleBody = extractSection(body, 'Article Body');
  const sourcesIndex = articleBody.search(/^###\s+Sources\s*$/im);
  return sourcesIndex >= 0 ? articleBody.slice(0, sourcesIndex).trim() : articleBody.trim();
}

/** @param {string} body */
function assertNoNonNumericBracketMarkers(body) {
  const strippedIgnoredContexts = body
    .replace(/`[^`\r\n]*`/g, '')
    .replace(/\[[^\]]+\]\([^)]+\)/g, '');
  const invalid = Array.from(strippedIgnoredContexts.matchAll(/\[([^\]]+)\]/g))
    .map((match) => match[0])
    .filter((marker) => !/^\[\d+\]$/.test(marker));
  if (invalid.length > 0) {
    throw new Error(`RESEARCH_ARTICLE_NON_NUMERIC_BRACKET_MARKER: ${Array.from(new Set(invalid)).join(', ')}`);
  }
}

/** @param {string} body */
function extractSourceEntries(body) {
  return extractArticleBodySection(body, 'Sources')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => {
      const markerMatch = /^-\s+\[(\d+)\]\s+(.+)$/.exec(line);
      if (!markerMatch) throw new Error(`RESEARCH_ARTICLE_SOURCE_ENTRY_INVALID: ${line}`);
      return {
        marker: markerMatch[1],
        background: /(?:^|;\s*)background\s*:\s*true(?:\s*;|$)/i.test(markerMatch[2]),
      };
    });
}

/** @param {string} body */
function assertCitationBijection(body) {
  const articleWithoutSources = articleBodyWithoutSources(body);
  assertNoNonNumericBracketMarkers(articleWithoutSources);
  const markerText = articleWithoutSources
    .replace(/`[^`\r\n]*`/g, '')
    .replace(/\[[^\]]+\]\([^)]+\)/g, '');
  const markers = Array.from(markerText.matchAll(/\[(\d+)\]/g)).map((match) => match[1]);
  const markerSet = new Set(markers);
  const entries = extractSourceEntries(body);
  const entryMarkers = entries.map((entry) => entry.marker);
  for (const marker of markerSet) {
    if (entryMarkers.filter((entryMarker) => entryMarker === marker).length !== 1) {
      throw new Error(`RESEARCH_ARTICLE_CITATION_BIJECTION_INVALID: marker [${marker}] does not resolve to exactly one source entry.`);
    }
  }
  for (const entry of entries) {
    if (!markerSet.has(entry.marker) && !entry.background) {
      throw new Error(`RESEARCH_ARTICLE_CITATION_BIJECTION_INVALID: source [${entry.marker}] is not referenced or marked background.`);
    }
  }
}

function main() {
  const flags = parseArgs(process.argv.slice(2));
  if (flags.help === true || flags.h === true) {
    process.stdout.write(usage());
    return;
  }

  const runtimeRoot = resolve(requireStringFlag(flags, 'runtime-root'));
  const outputRoot = resolve(optionalStringFlag(flags, 'output-root', 'seo/deliverables/pr'));
  const notesPath = resolve(runtimeRoot, 'research-article-deliverable-notes.json');
  const existingNotes = readExistingNotes(notesPath);
  const researchQaPath = resolve(runtimeRoot, 'research-qa.md');
  const researchArticlePath = resolve(runtimeRoot, 'research-article.md');
  const continuityPath = resolve(runtimeRoot, 'research-article-continuity.json');

  for (const requiredPath of [researchQaPath, researchArticlePath, continuityPath]) {
    if (!existsSync(requiredPath)) {
      throw new Error(`Missing required runtime input: ${requiredPath}`);
    }
  }

  const researchQa = readMarkdownArtifact(researchQaPath);
  const status = getStringField(researchQa.frontmatter, 'status');
  if (status !== 'approved') {
    throw new Error(`research-qa.md must have frontmatter status: approved before research article export. Current status: ${status}`);
  }

  const researchArticle = readMarkdownArtifact(researchArticlePath);
  if (researchArticle.body.trimStart().startsWith(BLOCKED_LABEL)) {
    throw new Error('RESEARCH_ARTICLE_BLOCKED_DATA_NOT_CALCULATED: blocked article body cannot be exported.');
  }

  const runDate = resolveRunDate(existingNotes, optionalStringFlag(flags, 'run-date', ''), getStringField(researchArticle.frontmatter, 'deliverable_run_date'));
  const deliverableDate = formatDeliverableDate(runDate);
  const clientSlug = getStringField(researchArticle.frontmatter, 'client_slug');
  const runId = getStringField(researchArticle.frontmatter, 'run_id');
  const hardMarkdownPath = resolve(outputRoot, `${clientSlug}-research-article-${deliverableDate}.md`);
  const continuity = readContinuityRecord(continuityPath);

  assertNoPlaceholders(researchArticle.body, 'research-article.md body');
  assertCitationBijection(researchArticle.body);
  writeText(hardMarkdownPath, `${researchArticle.body.trim()}\n`);

  const hardMarkdown = readText(hardMarkdownPath);
  assertNoPlaceholders(hardMarkdown, 'hard research article markdown');
  assertCitationBijection(hardMarkdown);

  const notes = {
    run_date: runDate,
    run_date_source: 'research-article.md frontmatter deliverable_run_date',
    run_id: runId,
    client_slug: clientSlug,
    consumed_research_qa: relative(process.cwd(), researchQaPath).replace(/\\/g, '/'),
    runtime_research_article: relative(process.cwd(), researchArticlePath).replace(/\\/g, '/'),
    markdown_deliverable: relative(process.cwd(), hardMarkdownPath).replace(/\\/g, '/'),
    checkpoint: {
      number: 5,
      phase: 'pr-research-article',
      requires_operator_approval: true,
    },
    handoff: {
      id: 'PCC-DLPR-007',
      consumer: 'pr-journalist-pitch',
    },
    final_review_barrier: {
      id: 'PCC-DLPR-011',
      enforced_by: 'deterministic-deliverable-verification',
    },
    verification: {
      placeholders: 'clear',
      citations: 'bijective',
      continuity,
    },
  };
  writeText(notesPath, `${JSON.stringify(notes, null, 2)}\n`);
  process.stdout.write(`${JSON.stringify(notes)}\n`);
}

main();
