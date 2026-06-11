#!/usr/bin/env node

import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';
import { assertNoPlaceholders } from '../../../../skills/_shared/subroutines/detection/placeholder-scanning.mjs';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const PACKAGE_ROOT = resolve(SCRIPT_DIR, '..');
const RESEARCH_ARTICLE_TEMPLATE = resolve(PACKAGE_ROOT, 'templates', 'runtime-pack', 'research-article.md');
const BLOCKED_LABEL = 'RESEARCH ARTICLE BLOCKED - DATA NOT CALCULATED';
const REQUIRED_ARTICLE_SECTIONS = [
  'SEO Title',
  'H1 Headline',
  'Timely-hook intro',
  'The short version',
  'Main ranking/comparison table',
  'Key findings',
  'Client expertise interpretation',
  'Practical implications',
  'What the study does and does not say',
  'Full methodology',
  'Data limitations',
  'Suggested graphics',
  'Media-ready hooks',
  'Sources',
];

/** @typedef {{ frontmatter: Record<string, unknown>, body: string }} MarkdownArtifact */
/** @typedef {{ marker: string, sourceOwner: string, title: string, locator: string, accessStatus: string, usageNotes: string, background: boolean }} SourceEntry */
/** @typedef {{ sourceOwner: string, title: string, locator: string, accessStatus: string, usageNotes: string }} LedgerRecord */

function usage() {
  return `research-article-draft.mjs

Usage:
  research-article-draft.mjs --runtime-root <path> --draft-markdown <path> [--browser-core .claude/browser-core/scripts/browser-core.mjs] [--chatgpt-target <target-prefix>] [--prompt-output <path>]

When --chatgpt-target is supplied, the script sends the drafting prompt through browser-core's live Chrome control path.
The operator then saves ChatGPT's single raw markdown output block to --draft-markdown before rerunning the script without --chatgpt-target.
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

/** @param {string} path @param {MarkdownArtifact} artifact */
function writeMarkdownArtifact(path, artifact) {
  const header = yaml.dump(artifact.frontmatter, {
    lineWidth: -1,
    noRefs: true,
    quotingType: '"',
  });
  writeText(path, `---\n${header}---\n\n${artifact.body.trim()}\n`);
}

/** @param {Record<string, unknown>} object @param {string} field */
function getStringField(object, field) {
  const value = object[field];
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error(`Expected non-empty string frontmatter field: ${field}`);
  }
  return value;
}

/** @param {string} text */
function sha256(text) {
  return createHash('sha256').update(text).digest('hex');
}

/** @param {string} text */
function normalizeWords(text) {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, ' ')
      .split(/\s+/)
      .filter((word) => word.length >= 5)
  );
}

/** @param {string} text */
function normalizeClaimText(text) {
  return text.toLowerCase().replace(/[^a-z0-9%$]+/g, ' ').replace(/\s+/g, ' ').trim();
}

/** @param {string} text */
function meaningfulWords(text) {
  const stopwords = new Set([
    'about', 'after', 'again', 'before', 'being', 'between', 'could', 'every',
    'from', 'their', 'there', 'these', 'those', 'through', 'under', 'which',
    'would', 'press', 'release', 'article',
  ]);
  return Array.from(normalizeWords(text)).filter((word) => !stopwords.has(word));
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
  return extractSubsection(articleBody, section);
}

/** @param {string} body @param {string} section */
function extractSubsection(body, section) {
  const lines = body.replace(/\r\n/g, '\n').split('\n');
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

/** @param {string} body @param {string} section */
function extractPressReleaseBodySection(body, section) {
  return extractSubsection(extractSection(body, 'Body'), section);
}

/** @param {string} body */
function extractArticleBodyHeadings(body) {
  return extractSection(body, 'Article Body')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => /^###\s+(.+?)\s*$/.exec(line))
    .filter(Boolean)
    .map((match) => match[1].trim());
}

/** @param {string} text */
function extractNumericClaims(text) {
  const withoutCitationMarkers = text
    .replace(/\[\d+\](?!\()/g, ' ')
    .replace(/^#{1,6}\s+.+$/gm, ' ');
  const unitStopwords = new Set(['after', 'and', 'as', 'at', 'before', 'because', 'by', 'for', 'from', 'in', 'inside', 'of', 'on', 'to', 'using', 'with', 'without']);
  const claims = Array.from(withoutCitationMarkers.matchAll(/(\$?\d[\d,.]*)(?:\s*(%|[a-z][a-z-]*))?/gi)).map((match) => {
    const number = match[1];
    const unit = match[2];
    return unit && !unitStopwords.has(unit.toLowerCase()) ? normalizeClaimText(match[0]) : normalizeClaimText(number);
  });
  return Array.from(new Set(claims));
}

/** @param {string} draftBody */
function assertResearchArticleShape(draftBody) {
  if (!/^#\s+Research Article\s*$/im.test(draftBody)) {
    throw new Error('RESEARCH_ARTICLE_SHAPE_INVALID: draft is missing # Research Article');
  }
  for (const section of ['Title', 'Summary', 'Article Body']) {
    if (!extractSection(draftBody, section)) {
      throw new Error(`RESEARCH_ARTICLE_SHAPE_INVALID: draft is missing ## ${section}`);
    }
  }
  const missingSections = REQUIRED_ARTICLE_SECTIONS.filter((section) => !extractArticleBodySection(draftBody, section));
  if (missingSections.length > 0) {
    throw new Error(`RESEARCH_ARTICLE_PHASE17_STRUCTURE_INVALID: missing article body sections: ${missingSections.join(', ')}`);
  }
  const bodyHeadings = extractArticleBodyHeadings(draftBody);
  if (bodyHeadings.join('|') !== REQUIRED_ARTICLE_SECTIONS.join('|')) {
    throw new Error(`RESEARCH_ARTICLE_PHASE17_STRUCTURE_INVALID: article body sections must appear in order: ${REQUIRED_ARTICLE_SECTIONS.join(', ')}`);
  }
  if (!/\|.+\|\r?\n\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?/m.test(extractArticleBodySection(draftBody, 'Main ranking/comparison table'))) {
    throw new Error('RESEARCH_ARTICLE_PHASE17_STRUCTURE_INVALID: Main ranking/comparison table must contain a markdown table.');
  }
  if (/^#\s+(Press Release|Journalist Pitch)/im.test(draftBody)) {
    throw new Error('RESEARCH_ARTICLE_SCOPE_INVALID: draft contains another deliverable type.');
  }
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
      const fields = Object.fromEntries(markerMatch[2].split(';').map((part) => {
        const [key, ...valueParts] = part.split(':');
        return [normalizeClaimText(key), valueParts.join(':').trim()];
      }));
      return {
        marker: markerMatch[1],
        sourceOwner: fields['source owner'] || fields.publisher || '',
        title: fields.title || '',
        locator: fields.url || fields['stable id'] || fields['stable identifier'] || '',
        accessStatus: fields['access status'] || fields.access || '',
        usageNotes: fields['usage notes'] || fields.usage || '',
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

/** @param {string} tableRow */
function splitTableRow(tableRow) {
  return tableRow.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim());
}

/** @param {string} researchBundleBody */
function extractEvidenceLedgerRecords(researchBundleBody) {
  const ledger = extractSection(researchBundleBody, 'Evidence Ledger');
  const rows = ledger
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.startsWith('|') && !/^\|\s*-/.test(line));
  if (rows.length < 2) {
    throw new Error('RESEARCH_BUNDLE_INCOMPLETE: Evidence Ledger must include a markdown table.');
  }
  const headers = splitTableRow(rows[0]).map(normalizeClaimText);
  const headerIndex = Object.fromEntries(headers.map((header, index) => [header, index]));
  const readCell = (cells, names) => {
    const index = names.map((name) => headerIndex[name]).find((candidate) => candidate !== undefined);
    return index === undefined ? '' : cells[index].trim();
  };
  return rows.slice(1).map((row) => {
    const cells = splitTableRow(row);
    return {
      sourceOwner: readCell(cells, ['source owner', 'publisher', 'source']),
      title: readCell(cells, ['title', 'source title', 'source']),
      locator: readCell(cells, ['url', 'stable id', 'stable identifier']),
      accessStatus: readCell(cells, ['access status', 'access', 'date']),
      usageNotes: readCell(cells, ['usage notes', 'usage']),
    };
  }).filter((record) => record.sourceOwner && record.title && record.locator && record.accessStatus && record.usageNotes);
}

/** @param {string} expected @param {string} actual */
function fieldMatches(expected, actual) {
  return normalizeClaimText(expected) === normalizeClaimText(actual);
}

/** @param {string} researchBundleBody @param {string} draftBody */
function assertSourcesFromEvidenceLedger(researchBundleBody, draftBody) {
  const ledgerRecords = extractEvidenceLedgerRecords(researchBundleBody);
  const entries = extractSourceEntries(draftBody);
  for (const entry of entries) {
    const matched = ledgerRecords.some((record) => (
      fieldMatches(record.sourceOwner, entry.sourceOwner)
      && fieldMatches(record.title, entry.title)
      && fieldMatches(record.locator, entry.locator)
      && fieldMatches(record.accessStatus, entry.accessStatus)
      && fieldMatches(record.usageNotes, entry.usageNotes)
    ));
    if (!matched) {
      throw new Error(`RESEARCH_ARTICLE_SOURCE_OUTSIDE_EVIDENCE_LEDGER: [${entry.marker}] ${entry.title}`);
    }
  }
}

/** @param {string} corpus @param {string} draftBody */
function assertCalculationFidelity(corpus, draftBody) {
  const normalizedCorpus = normalizeClaimText(corpus);
  const unsupported = extractNumericClaims(draftBody).filter((claim) => !normalizedCorpus.includes(claim));
  if (unsupported.length > 0) {
    throw new Error(`RESEARCH_ARTICLE_UNSUPPORTED_NUMERIC_CLAIM: ${unsupported.join(', ')}`);
  }
}

/** @param {string} source @param {string} draftBody @param {string} label */
function assertTokenAlignment(source, draftBody, label) {
  const sourceWords = meaningfulWords(source);
  const draftWords = normalizeWords(draftBody);
  const overlap = sourceWords.filter((word) => draftWords.has(word));
  if (overlap.length < Math.min(4, sourceWords.length)) {
    throw new Error(`${label}: draft does not align with required source terms.`);
  }
}

/** @param {string} text */
function extractCampaignEntities(text) {
  const patterns = [
    /\b([A-Z][A-Za-z0-9&.-]+(?:[ \t]+[A-Z][A-Za-z0-9&.-]+){1,3})[ \t]+(?:Study|study|reported|released|announced|found|ranked|helps)\b/g,
    /\b([A-Z][A-Za-z0-9&.-]+(?:[ \t]+[A-Z][A-Za-z0-9&.-]+){1,3})'s[ \t]+study\b/g,
  ];
  return Array.from(new Set(patterns.flatMap((pattern) => (
    Array.from(text.matchAll(pattern)).map((match) => match[1].trim())
  ))));
}

/** @param {string} text */
function extractRankingClaims(text) {
  const claims = new Map();
  for (const match of text.matchAll(/\b([A-Z][A-Za-z.]+(?:\s+[A-Z][A-Za-z.]+)*)\s+(?:is\s+)?Rank\s+(\d+)\b/g)) {
    claims.set(normalizeClaimText(match[1]), match[2]);
  }
  return claims;
}

/** @param {string} pressReleaseBody */
function pressReleaseContinuityNumberText(pressReleaseBody) {
  return [
    extractSection(pressReleaseBody, 'Headline'),
    extractPressReleaseBodySection(pressReleaseBody, 'Opening - Strongest Finding'),
    extractPressReleaseBodySection(pressReleaseBody, 'Summary Table'),
  ].filter((section) => section.length > 0).join('\n');
}

/** @param {string} pressReleaseBody @param {string} draftBody */
function assertPressReleaseContinuity(pressReleaseBody, draftBody) {
  assertTokenAlignment(pressReleaseBody, draftBody, 'RESEARCH_ARTICLE_PRESS_RELEASE_CONTINUITY');
  for (const entity of extractCampaignEntities(pressReleaseBody)) {
    if (!draftBody.includes(entity)) {
      throw new Error(`RESEARCH_ARTICLE_PRESS_RELEASE_ENTITY_DRIFT: article does not preserve press-release entity: ${entity}`);
    }
  }
  const pressReleaseRankings = extractRankingClaims(pressReleaseBody);
  const articleRankings = extractRankingClaims(draftBody);
  for (const [entity, rank] of pressReleaseRankings.entries()) {
    if (articleRankings.has(entity) && articleRankings.get(entity) !== rank) {
      throw new Error(`RESEARCH_ARTICLE_PRESS_RELEASE_RANKING_DRIFT: ${entity} is Rank ${rank} in press-release continuity context and Rank ${articleRankings.get(entity)} in article.`);
    }
  }
  const articleNumbers = new Set(extractNumericClaims(articleBodyWithoutSources(draftBody)));
  const missingNumbers = extractNumericClaims(pressReleaseContinuityNumberText(pressReleaseBody)).filter((claim) => !articleNumbers.has(claim));
  if (missingNumbers.length > 0) {
    throw new Error(`RESEARCH_ARTICLE_PRESS_RELEASE_NUMERIC_DRIFT: ${missingNumbers.join(', ')}`);
  }
  if (/does not account for/i.test(pressReleaseBody) && !/does not account for/i.test(draftBody)) {
    throw new Error('RESEARCH_ARTICLE_PRESS_RELEASE_CAVEAT_DRIFT: article weakens press-release caveats.');
  }
  if (/not a (?:quote|guarantee)/i.test(pressReleaseBody) && !/not a (?:quote|guarantee)/i.test(draftBody)) {
    throw new Error('RESEARCH_ARTICLE_PRESS_RELEASE_CAVEAT_DRIFT: article weakens press-release caveats.');
  }
}

/** @param {MarkdownArtifact} researchQa */
function assertResearchQaApproved(researchQa) {
  const status = getStringField(researchQa.frontmatter, 'status');
  if (status !== 'approved') {
    throw new Error(`research-qa.md must have status: approved before drafting. Current status: ${status}`);
  }
}

/** @param {string} draft */
function normalizeRawDraft(draft) {
  const match = /^```(?:markdown|md)\r?\n([\s\S]+?)\r?\n```$/i.exec(draft.trim());
  if (!match) {
    throw new Error('RESEARCH_ARTICLE_DRAFT_BLOCK_INVALID: expected exactly one pure fenced markdown block and no surrounding prose.');
  }
  const body = match[1].trim();
  if (/^```/m.test(body)) {
    throw new Error('RESEARCH_ARTICLE_DRAFT_BLOCK_INVALID: expected exactly one pure fenced markdown block and no nested or concatenated fences.');
  }
  return body;
}

/**
 * @param {{ businessContext: MarkdownArtifact, selectedAngle: MarkdownArtifact, researchBundle: MarkdownArtifact, researchQa: MarkdownArtifact, pressRelease: MarkdownArtifact }} input
 */
function buildDraftPrompt(input) {
  return [
    'Draft the PR campaign website research article as one raw markdown block only.',
    'Wrap the entire answer in exactly one fenced markdown block: ```markdown followed by the draft and then ```.',
    'Do not write any prose before or after that fenced block.',
    'Use exactly this outer structure: # Research Article, ## Title, ## Summary, ## Article Body.',
    `Inside ## Article Body, use exactly these markdown subsections in this order: ${REQUIRED_ARTICLE_SECTIONS.map((section) => `### ${section}`).join(', ')}.`,
    'Write sentence-case headings. Include complete markdown tables for ranked or comparative data.',
    'Make the research the hero. Do not overpromote the client, and include the client expert lens only where it helps interpret the findings.',
    'Provide advice or takeaways only where the client has expertise. Avoid generic expert tips unless they are tied directly to the research.',
    'Run a rigorous human editorial pass before final output: remove formulaic, over-polished, generic, promotional, and statistically predictable writing patterns while preserving the facts.',
    'Keep headings clear and human. Avoid repetitive structures, not-X-but-Y framing, corporate-blog language, and vague thought-leadership phrasing.',
    'Use only the supplied corpus. Do not browse. Do not invent sources. Do not add sources outside the Evidence Ledger.',
    'Every factual source citation must use [n] markers. The ### Sources entries must carry Source owner, Title, URL or Stable ID, Access status, and Usage notes verbatim from the Evidence Ledger.',
    'Use the approved QA artifact as the factual gate. Use the press release only for campaign continuity; never use it as support for numeric claims.',
    'Do not make unsupported causal, health, legal, financial, behavioral, or endorsement claims.',
    'If the research bundle has a fixable source, calculation, or claim-support gap, output exactly: REVISION REQUEST: followed by the missing support.',
    `If exact data is unavailable and no defensible proxy can be calculated, output a methodology brief whose first line is exactly: ${BLOCKED_LABEL}.`,
    '',
    'BUSINESS CONTEXT',
    input.businessContext.body.trim(),
    '',
    'SELECTED ANGLE',
    input.selectedAngle.body.trim(),
    '',
    'RESEARCH BUNDLE',
    input.researchBundle.body.trim(),
    '',
    'RESEARCH QA',
    input.researchQa.body.trim(),
    '',
    'PRESS RELEASE CONTINUITY CONTEXT',
    input.pressRelease.body.trim(),
  ].join('\n');
}

/** @param {{ browserCore: string, target: string, prompt: string }} input */
function sendPromptToBrowserCore(input) {
  const result = spawnSync(process.execPath, [
    input.browserCore,
    'type',
    input.target,
    input.prompt,
  ], {
    cwd: process.cwd(),
    encoding: 'utf8',
  });
  if (result.error) throw new Error(`browser-core type failed to spawn: ${result.error.message}`);
  if (result.status !== 0) {
    throw new Error(`browser-core type failed: status=${result.status} stdout=${result.stdout.trim()} stderr=${result.stderr.trim()}`);
  }
}

function main() {
  const flags = parseArgs(process.argv.slice(2));
  if (flags.help === true || flags.h === true) {
    process.stdout.write(usage());
    return;
  }

  const runtimeRoot = resolve(requireStringFlag(flags, 'runtime-root'));
  const draftMarkdown = resolve(requireStringFlag(flags, 'draft-markdown'));
  const browserCore = resolve(optionalStringFlag(flags, 'browser-core', '.claude/browser-core/scripts/browser-core.mjs'));
  const promptOutput = optionalStringFlag(flags, 'prompt-output', '');
  const chatgptTarget = optionalStringFlag(flags, 'chatgpt-target', '');

  const businessContextPath = resolve(runtimeRoot, 'business-context.md');
  const selectedAnglePath = resolve(runtimeRoot, 'selected-angle.md');
  const researchBundlePath = resolve(runtimeRoot, 'research-bundle.md');
  const researchQaPath = resolve(runtimeRoot, 'research-qa.md');
  const pressReleasePath = resolve(runtimeRoot, 'press-release.md');
  const researchArticlePath = resolve(runtimeRoot, 'research-article.md');

  for (const path of [businessContextPath, selectedAnglePath, researchBundlePath, researchQaPath, pressReleasePath]) {
    if (!existsSync(path)) throw new Error(`Missing required runtime input: ${path}`);
  }

  const businessContext = readMarkdownArtifact(businessContextPath);
  const selectedAngle = readMarkdownArtifact(selectedAnglePath);
  const researchBundle = readMarkdownArtifact(researchBundlePath);
  const researchQa = readMarkdownArtifact(researchQaPath);
  const pressRelease = readMarkdownArtifact(pressReleasePath);
  assertResearchQaApproved(researchQa);

  const prompt = buildDraftPrompt({ businessContext, selectedAngle, researchBundle, researchQa, pressRelease });
  if (promptOutput) writeText(resolve(promptOutput), prompt);
  if (chatgptTarget) {
    sendPromptToBrowserCore({ browserCore, target: chatgptTarget, prompt });
    process.stdout.write(JSON.stringify({
      status: 'prompt_sent',
      connector: 'connectors/browser-automation',
      browser_core_operation: 'type',
      target: chatgptTarget,
      next: `Save ChatGPT's raw markdown block to ${draftMarkdown} and rerun without --chatgpt-target.`,
    }) + '\n');
    return;
  }

  if (!existsSync(draftMarkdown)) {
    throw new Error(`Missing --draft-markdown output file. Run with --chatgpt-target first, then save the raw markdown block to: ${draftMarkdown}`);
  }

  const draftBody = normalizeRawDraft(readText(draftMarkdown));
  if (/^REVISION REQUEST:/i.test(draftBody)) {
    writeText(resolve(runtimeRoot, 'research-article-revision-request.md'), `${draftBody}\n`);
    throw new Error('RESEARCH_ARTICLE_REVISION_REQUESTED: ChatGPT identified a research gap; see research-article-revision-request.md.');
  }
  if (draftBody.split(/\r?\n/, 1)[0] === BLOCKED_LABEL) {
    writeText(resolve(runtimeRoot, 'research-article-blocked-brief.md'), `${draftBody}\n`);
    writeText(resolve(runtimeRoot, 'research-article-revision-request.md'), `REVISION REQUEST: Data calculation did not clear the article publication gate. See research-article-blocked-brief.md.\n`);
    throw new Error('RESEARCH_ARTICLE_BLOCKED_DATA_NOT_CALCULATED: see research-article-blocked-brief.md.');
  }

  assertResearchArticleShape(draftBody);
  assertNoPlaceholders(draftBody, 'draft research article');
  assertCitationBijection(draftBody);
  assertSourcesFromEvidenceLedger(researchBundle.body, draftBody);
  assertCalculationFidelity([
    businessContext.body,
    selectedAngle.body,
    researchBundle.body,
    researchQa.body,
  ].join('\n'), draftBody);
  assertPressReleaseContinuity(pressRelease.body, draftBody);

  const continuity = {
    status: 'clear',
    checked_against: relative(process.cwd(), pressReleasePath).replace(/\\/g, '/'),
    article_specific_gaps: [],
    press_release_sha256: sha256(pressRelease.body),
  };
  writeText(resolve(runtimeRoot, 'research-article-continuity.json'), `${JSON.stringify(continuity, null, 2)}\n`);

  const template = readMarkdownArtifact(RESEARCH_ARTICLE_TEMPLATE);
  const clientSlug = getStringField(researchQa.frontmatter, 'client_slug');
  const runId = getStringField(researchQa.frontmatter, 'run_id');
  const deliverableRunDate = new Date().toISOString().slice(0, 10);
  const artifact = {
    frontmatter: {
      ...template.frontmatter,
      status: 'draft',
      source_inputs: [
        relative(process.cwd(), researchBundlePath).replace(/\\/g, '/'),
        relative(process.cwd(), researchQaPath).replace(/\\/g, '/'),
        relative(process.cwd(), selectedAnglePath).replace(/\\/g, '/'),
        relative(process.cwd(), businessContextPath).replace(/\\/g, '/'),
        `${relative(process.cwd(), pressReleasePath).replace(/\\/g, '/')}#continuity-context`,
      ],
      handoff_notes: `Drafted through connectors/browser-automation to browser-core; selected_angle_sha256=${sha256(selectedAngle.body)}; research_qa_sha256=${sha256(researchQa.body)}; press_release_continuity=research-article-continuity.json.`,
      client_slug: clientSlug,
      run_id: runId,
      produced_by_phase: 'pr-research-article',
      consumed_research_qa: relative(process.cwd(), researchQaPath).replace(/\\/g, '/'),
      placeholder_scan: 'clear',
      deliverable_run_date: deliverableRunDate,
    },
    body: draftBody,
  };
  writeMarkdownArtifact(researchArticlePath, artifact);

  process.stdout.write(JSON.stringify({
    status: 'draft_written',
    runtime_research_article: relative(process.cwd(), researchArticlePath).replace(/\\/g, '/'),
    continuity_record: relative(process.cwd(), resolve(runtimeRoot, 'research-article-continuity.json')).replace(/\\/g, '/'),
    deliverable_run_date: deliverableRunDate,
    selected_angle_sha256: sha256(selectedAngle.body),
    research_qa_sha256: sha256(researchQa.body),
    verification: {
      placeholders: 'clear',
      citations: 'bijective',
      sources: 'evidence-ledger',
      calculations: 'supported',
      press_release_continuity: 'clear',
      research_qa: 'approved',
    },
  }) + '\n');
}

main();
