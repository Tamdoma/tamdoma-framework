#!/usr/bin/env node

import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';
import { assertNoPlaceholders } from '../../../../skills/_shared/subroutines/detection/placeholder-scanning.mjs';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const PACKAGE_ROOT = resolve(SCRIPT_DIR, '..');
const TEMPLATE_PATH = resolve(PACKAGE_ROOT, 'templates', 'print', 'press-release.html');
const DESIGN_SYSTEM_PREFIX = 'design-system:';
const CLIENT_STYLE_GUIDE_PREFIX = 'client-style-guide:';
const OPERATOR_APPROVED_PREFIX = 'operator-approved:';

/** @typedef {{ frontmatter: Record<string, unknown>, body: string }} MarkdownArtifact */
/** @typedef {{ key: string, value: string | boolean }} FlagToken */

function usage() {
  return `press-release-deliverables.mjs

Usage:
  press-release-deliverables.mjs --runtime-root <path> [--output-root seo/deliverables/pr] [--browser-core .claude/browser-core/scripts/browser-core.mjs] [--run-date yyyy-mm-dd] [--operator-styling-source <label>] [--branding-evidence <path-or-url>] [--pdftotext pdftotext]

Writes:
  <runtime-root>/press-release-print.html
  <runtime-root>/press-release-render-notes.json
  <output-root>/{client_slug}-press-release-mm-dd-yyyy.md
  <output-root>/{client_slug}-press-release-mm-dd-yyyy.pdf
`;
}

/** @param {string[]} argv */
function parseArgs(argv) {
  /** @type {Record<string, string | boolean>} */
  const flags = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith('--')) {
      throw new Error(`Unexpected positional argument: ${token}`);
    }
    const key = token.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) {
      flags[key] = true;
    } else {
      flags[key] = next;
      i += 1;
    }
  }
  return flags;
}

/** @param {Record<string, string | boolean>} flags */
function requireStringFlag(flags, name) {
  const value = flags[name];
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error(`Missing required flag --${name}`);
  }
  return value;
}

/** @param {Record<string, string | boolean>} flags */
function optionalStringFlag(flags, name, fallback) {
  const value = flags[name];
  return typeof value === 'string' && value.length > 0 ? value : fallback;
}

/** @param {string} path */
function readText(path) {
  return readFileSync(path, 'utf8');
}

/** @param {string} path @param {string} text */
function writeText(path, text) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text, 'utf8');
}

/** @param {string} path @returns {MarkdownArtifact} */
function readMarkdownArtifact(path) {
  const text = readText(path).replace(/^\uFEFF/, '');
  if (!text.startsWith('---\n') && !text.startsWith('---\r\n')) {
    throw new Error(`Markdown artifact is missing YAML frontmatter: ${path}`);
  }
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  if (!match) {
    throw new Error(`Markdown artifact frontmatter is malformed: ${path}`);
  }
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
  writeText(path, `---\n${header}---\n\n${artifact.body.replace(/^\s+/, '')}`);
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

/** @param {string} input */
function escapeHtml(input) {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** @param {string} input */
function renderInlineMarkdown(input) {
  const escaped = escapeHtml(input);
  return escaped
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
}

/** @param {string[]} lines @param {number} start */
function readTable(lines, start) {
  const rows = [];
  let index = start;
  while (index < lines.length && /^\s*\|.+\|\s*$/.test(lines[index])) {
    rows.push(lines[index]);
    index += 1;
  }
  return { rows, next: index };
}

/** @param {string} row */
function splitTableRow(row) {
  return row.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim());
}

/** @param {string[]} rows */
function renderTable(rows) {
  const header = splitTableRow(rows[0]);
  const bodyRows = rows.slice(2).map(splitTableRow);
  const head = header.map((cell) => `<th>${renderInlineMarkdown(cell)}</th>`).join('');
  const body = bodyRows
    .map((row) => `<tr>${row.map((cell) => `<td>${renderInlineMarkdown(cell)}</td>`).join('')}</tr>`)
    .join('\n');
  return `<table><thead><tr>${head}</tr></thead><tbody>\n${body}\n</tbody></table>`;
}

/** @param {string} markdown */
function markdownToHtml(markdown) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let paragraph = [];
  let list = [];
  let listTag = '';

  function flushParagraph() {
    if (paragraph.length === 0) return;
    blocks.push(`<p>${renderInlineMarkdown(paragraph.join(' '))}</p>`);
    paragraph = [];
  }

  function flushList() {
    if (list.length === 0) return;
    blocks.push(`<${listTag}>\n${list.map((item) => `<li>${renderInlineMarkdown(item)}</li>`).join('\n')}\n</${listTag}>`);
    list = [];
    listTag = '';
  }

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (line.trim().length === 0) {
      flushParagraph();
      flushList();
      continue;
    }

    if (/^\s*\|.+\|\s*$/.test(line) && index + 1 < lines.length && /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(lines[index + 1])) {
      flushParagraph();
      flushList();
      const table = readTable(lines, index);
      blocks.push(renderTable(table.rows));
      index = table.next - 1;
      continue;
    }

    const heading = /^(#{1,6})\s+(.+)$/.exec(line);
    if (heading) {
      flushParagraph();
      flushList();
      const level = Math.min(6, Math.max(2, heading[1].length + 1));
      blocks.push(`<h${level}>${renderInlineMarkdown(heading[2])}</h${level}>`);
      continue;
    }

    const unordered = /^\s*[-*]\s+(.+)$/.exec(line);
    if (unordered) {
      flushParagraph();
      if (listTag && listTag !== 'ul') flushList();
      listTag = 'ul';
      list.push(unordered[1]);
      continue;
    }

    const ordered = /^\s*\d+\.\s+(.+)$/.exec(line);
    if (ordered) {
      flushParagraph();
      if (listTag && listTag !== 'ol') flushList();
      listTag = 'ol';
      list.push(ordered[1]);
      continue;
    }

    paragraph.push(line.trim());
  }

  flushParagraph();
  flushList();
  return blocks.map((block) => `      ${block.replace(/\n/g, '\n      ')}`).join('\n');
}

/** @param {string} body */
function extractSections(body) {
  const sections = new Map();
  const lines = body.replace(/\r\n/g, '\n').split('\n');
  let current = '';
  let buffer = [];
  for (const line of lines) {
    const match = /^##\s+(.+?)\s*$/.exec(line);
    if (match) {
      if (current) sections.set(current, buffer.join('\n').trim());
      current = match[1].trim().toLowerCase();
      buffer = [];
    } else if (current) {
      buffer.push(line);
    }
  }
  if (current) sections.set(current, buffer.join('\n').trim());

  for (const required of ['headline', 'body', 'boilerplate']) {
    if (!sections.has(required) || String(sections.get(required)).length === 0) {
      throw new Error(`press-release.md is missing required section content: ## ${required}`);
    }
  }

  return {
    headline: String(sections.get('headline')).split('\n').map((line) => line.trim()).filter(Boolean).join(' '),
    body: String(sections.get('body')),
    boilerplate: String(sections.get('boilerplate')),
  };
}

/** @param {string} runtimeRoot @param {string} clientSlug */
function designSystemPath(runtimeRoot, clientSlug) {
  const workspaceRoot = resolve(runtimeRoot, '..', '..', '..');
  return resolve(workspaceRoot, 'deliverables', 'design', 'systems', clientSlug, 'tokens.yaml');
}

/** @param {string} body */
function findStyleGuideReference(body) {
  const match = /^(?:client\s+)?style\s+guide:\s*(.+)$/im.exec(body);
  return match ? match[1].trim() : '';
}

/** @param {string} body */
function findClientName(body) {
  const match = /^client\s+name:\s*(.+)$/im.exec(body);
  return match ? match[1].trim() : '';
}

/** @param {string} value */
function evidenceExists(value) {
  if (/^https?:\/\//i.test(value)) return true;
  return existsSync(resolve(process.cwd(), value));
}

/** @param {string} current @param {string} businessContextBody */
function resolveRecordedStylingSource(current, businessContextBody) {
  if (current.startsWith(DESIGN_SYSTEM_PREFIX)) {
    const reference = current.slice(DESIGN_SYSTEM_PREFIX.length).trim();
    if (reference && existsSync(resolve(process.cwd(), reference))) return current;
    throw new Error(`STYLING_SOURCE_UNRESOLVED: recorded design-system reference does not exist: ${reference}`);
  }

  if (current.startsWith(CLIENT_STYLE_GUIDE_PREFIX)) {
    const reference = current.slice(CLIENT_STYLE_GUIDE_PREFIX.length).trim();
    const styleGuide = findStyleGuideReference(businessContextBody);
    if (reference && reference === styleGuide) return current;
    throw new Error(`STYLING_SOURCE_UNRESOLVED: recorded client-style-guide reference is not present in business-context.md: ${reference}`);
  }

  if (current.startsWith(OPERATOR_APPROVED_PREFIX)) {
    const match = /^operator-approved:(.+);\s*evidence:(.+)$/.exec(current);
    if (match && match[1].trim() && match[2].trim() && evidenceExists(match[2].trim())) return current;
    throw new Error('STYLING_SOURCE_UNRESOLVED: recorded operator-approved styling requires non-empty branding evidence captured as an existing path or URL.');
  }

  return '';
}

/**
 * @param {{ runtimeRoot: string, clientSlug: string, businessContext: MarkdownArtifact, pressRelease: MarkdownArtifact, operatorStylingSource: string, brandingEvidence: string }} input
 */
function resolveStylingSource(input) {
  const current = getStringField(input.pressRelease.frontmatter, 'styling_source');
  const recorded = resolveRecordedStylingSource(current, input.businessContext.body);
  if (recorded) return recorded;

  const dsPath = designSystemPath(input.runtimeRoot, input.clientSlug);
  if (existsSync(dsPath)) {
    return `design-system:${relative(process.cwd(), dsPath).replace(/\\/g, '/')}`;
  }

  const styleGuide = findStyleGuideReference(input.businessContext.body);
  if (styleGuide) {
    return `client-style-guide:${styleGuide}`;
  }

  if (input.operatorStylingSource && input.brandingEvidence && evidenceExists(input.brandingEvidence)) {
    return `operator-approved:${input.operatorStylingSource}; evidence:${input.brandingEvidence}`;
  }

  throw new Error('STYLING_SOURCE_UNRESOLVED: provide a project design-system tokens.yaml, add "Style guide: <reference>" to business-context.md, or pass --operator-styling-source and --branding-evidence before rendering the PDF.');
}

/** @param {Record<string, unknown>} notes @param {string} requestedDate @param {string} draftedRunDate */
function resolveRunDate(notes, requestedDate, draftedRunDate) {
  const runDate = requireRunDate(draftedRunDate);
  if (requestedDate && requestedDate !== runDate) {
    throw new Error(`Run date mismatch: press-release.md uses ${runDate}, requested ${requestedDate}`);
  }
  if (typeof notes.run_date === 'string' && notes.run_date.length > 0) {
    if (notes.run_date !== runDate) {
      throw new Error(`Run date mismatch: press-release.md uses ${runDate}, existing notes use ${notes.run_date}`);
    }
  }
  return runDate;
}

/** @param {string} notesPath */
function readExistingNotes(notesPath) {
  if (!existsSync(notesPath)) return {};
  const parsed = JSON.parse(readText(notesPath));
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`Render notes must be a JSON object: ${notesPath}`);
  }
  return /** @type {Record<string, unknown>} */ (parsed);
}

/**
 * @param {{ template: string, headline: string, bodyHtml: string, boilerplateHtml: string, stylingSource: string }} input
 */
function fillPrintTemplate(input) {
  return input.template
    .replaceAll('{{title}}', escapeHtml(input.headline))
    .replaceAll('{{headline}}', escapeHtml(input.headline))
    .replaceAll('{{body_html}}', input.bodyHtml)
    .replaceAll('{{boilerplate_html}}', input.boilerplateHtml)
    .replaceAll('{{styling_source}}', escapeHtml(input.stylingSource))
    .replaceAll('{{accent_color}}', '#2457a7')
    .replaceAll('{{font_stack}}', 'Arial, Helvetica, sans-serif');
}

/**
 * @param {{ browserCore: string, htmlPath: string, pdfPath: string }} input
 */
function renderPdf(input) {
  const result = spawnSync(process.execPath, [
    input.browserCore,
    'render_pdf',
    input.htmlPath,
    '--output',
    input.pdfPath,
    '--prefer-css-page-size',
  ], {
    cwd: process.cwd(),
    encoding: 'utf8',
  });

  if (result.error) {
    throw new Error(`browser-core render_pdf failed to spawn: ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(`browser-core render_pdf failed: status=${result.status} stdout=${result.stdout.trim()} stderr=${result.stderr.trim()}`);
  }
  return JSON.parse(result.stdout.trim());
}

/** @param {string} pdfPath @param {string} headline @param {string} clientNeedle @param {string} pdftotext */
function verifyPdfText(pdfPath, headline, clientNeedle, pdftotext) {
  const result = spawnSync(pdftotext, [pdfPath, '-'], {
    cwd: process.cwd(),
    encoding: 'utf8',
  });
  if (result.error) {
    throw new Error(`PDF text extraction failed to spawn ${pdftotext}: ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(`PDF text extraction failed: status=${result.status} stderr=${result.stderr.trim()}`);
  }
  const text = result.stdout;
  if (!text.includes(headline)) {
    throw new Error(`PDF text extraction missing expected headline: ${headline}`);
  }
  if (!text.toLowerCase().includes(clientNeedle.toLowerCase())) {
    throw new Error(`PDF text extraction missing expected client text: ${clientNeedle}`);
  }
  return text.length;
}

function main() {
  const flags = parseArgs(process.argv.slice(2));
  if (flags.help === true || flags.h === true) {
    process.stdout.write(usage());
    return;
  }

  const runtimeRoot = resolve(requireStringFlag(flags, 'runtime-root'));
  const outputRoot = resolve(optionalStringFlag(flags, 'output-root', 'seo/deliverables/pr'));
  const browserCore = resolve(optionalStringFlag(flags, 'browser-core', '.claude/browser-core/scripts/browser-core.mjs'));
  const pdftotext = optionalStringFlag(flags, 'pdftotext', 'pdftotext');
  const notesPath = resolve(runtimeRoot, 'press-release-render-notes.json');
  const existingNotes = readExistingNotes(notesPath);

  const researchQaPath = resolve(runtimeRoot, 'research-qa.md');
  const businessContextPath = resolve(runtimeRoot, 'business-context.md');
  const pressReleasePath = resolve(runtimeRoot, 'press-release.md');
  const researchBundlePath = resolve(runtimeRoot, 'research-bundle.md');
  const selectedAnglePath = resolve(runtimeRoot, 'selected-angle.md');

  for (const requiredPath of [researchQaPath, businessContextPath, pressReleasePath, researchBundlePath, selectedAnglePath]) {
    if (!existsSync(requiredPath)) {
      throw new Error(`Missing required runtime input: ${requiredPath}`);
    }
  }

  const researchQa = readMarkdownArtifact(researchQaPath);
  if (getStringField(researchQa.frontmatter, 'status') !== 'approved') {
    throw new Error(`research-qa.md must have frontmatter status: approved before press release rendering. Current status: ${getStringField(researchQa.frontmatter, 'status')}`);
  }

  const businessContext = readMarkdownArtifact(businessContextPath);
  const pressRelease = readMarkdownArtifact(pressReleasePath);
  const runDate = resolveRunDate(existingNotes, optionalStringFlag(flags, 'run-date', ''), getStringField(pressRelease.frontmatter, 'deliverable_run_date'));
  const deliverableDate = formatDeliverableDate(runDate);
  const clientSlug = getStringField(pressRelease.frontmatter, 'client_slug');
  const runId = getStringField(pressRelease.frontmatter, 'run_id');
  const stylingSource = resolveStylingSource({
    runtimeRoot,
    clientSlug,
    businessContext,
    pressRelease,
    operatorStylingSource: optionalStringFlag(flags, 'operator-styling-source', ''),
    brandingEvidence: optionalStringFlag(flags, 'branding-evidence', ''),
  });

  pressRelease.frontmatter.consumed_research_qa = relative(process.cwd(), researchQaPath).replace(/\\/g, '/');
  pressRelease.frontmatter.placeholder_scan = 'clear';
  pressRelease.frontmatter.styling_source = stylingSource;
  assertNoPlaceholders(pressRelease.body, 'press-release.md body');
  writeMarkdownArtifact(pressReleasePath, pressRelease);

  const sections = extractSections(pressRelease.body);
  const hardMarkdownPath = resolve(outputRoot, `${clientSlug}-press-release-${deliverableDate}.md`);
  const htmlPath = resolve(runtimeRoot, 'press-release-print.html');
  const pdfPath = resolve(outputRoot, `${clientSlug}-press-release-${deliverableDate}.pdf`);

  writeText(hardMarkdownPath, `${pressRelease.body.trim()}\n`);
  assertNoPlaceholders(readText(hardMarkdownPath), 'hard press-release markdown');

  const html = fillPrintTemplate({
    template: readText(TEMPLATE_PATH),
    headline: sections.headline,
    bodyHtml: markdownToHtml(sections.body),
    boilerplateHtml: markdownToHtml(sections.boilerplate),
    stylingSource,
  });
  writeText(htmlPath, html);

  const renderResult = renderPdf({ browserCore, htmlPath, pdfPath });
  const pdfStats = statSync(pdfPath);
  if (pdfStats.size <= 0) {
    throw new Error(`PDF render wrote an empty file: ${pdfPath}`);
  }
  const pdfHeader = readFileSync(pdfPath).subarray(0, 5).toString('utf8');
  if (pdfHeader !== '%PDF-') {
    throw new Error(`PDF render output does not start with %PDF-: ${pdfPath}`);
  }

  const clientNeedle = findClientName(businessContext.body) || clientSlug.replace(/-/g, ' ');
  const extractedTextLength = verifyPdfText(pdfPath, sections.headline, clientNeedle, pdftotext);
  const notes = {
    run_date: runDate,
    run_date_source: 'press-release.md frontmatter deliverable_run_date',
    run_id: runId,
    client_slug: clientSlug,
    styling_source: stylingSource,
    consumed_research_qa: relative(process.cwd(), researchQaPath).replace(/\\/g, '/'),
    runtime_press_release: relative(process.cwd(), pressReleasePath).replace(/\\/g, '/'),
    html_render_source: relative(process.cwd(), htmlPath).replace(/\\/g, '/'),
    markdown_deliverable: relative(process.cwd(), hardMarkdownPath).replace(/\\/g, '/'),
    pdf_deliverable: relative(process.cwd(), pdfPath).replace(/\\/g, '/'),
    checkpoint: {
      number: 4,
      phase: 'pr-press-release',
      requires_operator_approval: true,
    },
    handoff: {
      id: 'PCC-DLPR-006',
      consumer: 'pr-research-article',
    },
    final_review_barrier: {
      id: 'PCC-DLPR-010',
      enforced_by: 'deterministic-deliverable-verification',
    },
    verification: {
      placeholders: 'clear',
      pdf_nonzero_bytes: pdfStats.size,
      pdf_text_extracted_chars: extractedTextLength,
      expected_headline: sections.headline,
      expected_client_text: clientNeedle,
      render_result: renderResult,
    },
  };
  writeText(notesPath, `${JSON.stringify(notes, null, 2)}\n`);
  process.stdout.write(`${JSON.stringify(notes)}\n`);
}

main();
