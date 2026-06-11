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

/** @typedef {{ frontmatter: Record<string, unknown>, body: string }} MarkdownArtifact */

function usage() {
  return `journalist-pitch-deliverables.mjs

Usage:
  journalist-pitch-deliverables.mjs --runtime-root <path> [--output-root seo/deliverables/pr] [--run-date yyyy-mm-dd]

Writes:
  <runtime-root>/journalist-pitch-notes.json
  <output-root>/{client_slug}-journalist-pitch-mm-dd-yyyy.md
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

/** @param {string} sectionBody */
function extractSupportSubsections(sectionBody) {
  /** @type {Map<string, string>} */
  const subsections = new Map();
  const lines = sectionBody.replace(/\r\n/g, '\n').split('\n');
  let current = '';
  let buffer = [];
  for (const line of lines) {
    const match = /^###\s+(.+?)\s*$/.exec(line);
    if (match) {
      if (current) subsections.set(current, buffer.join('\n').trim());
      current = match[1].trim();
      buffer = [];
    } else if (current) {
      buffer.push(line);
    }
  }
  if (current) subsections.set(current, buffer.join('\n').trim());
  return subsections;
}

/** @param {string} text */
function extractListItems(text) {
  return text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => /^\s*(?:[-*]|\d+\.)\s+(.+?)\s*$/.exec(line))
    .filter(Boolean)
    .map((match) => match[1].trim());
}

/** @param {string} legend */
function extractLegendTokens(legend) {
  return extractListItems(legend)
    .map((item) => {
      const match = /^`?([a-z0-9]+(?:-[a-z0-9]+)*)`?(?:\s*[-:]\s+.+)?$/.exec(item);
      if (!match) throw new Error(`JOURNALIST_PITCH_LEGEND_INVALID: field must be lowercase kebab-case: ${item}`);
      return match[1];
    });
}

/** @param {Record<string, unknown>} notes @param {string} requestedDate @param {string} draftedRunDate */
function resolveRunDate(notes, requestedDate, draftedRunDate) {
  const runDate = requireRunDate(draftedRunDate);
  if (requestedDate && requestedDate !== runDate) {
    throw new Error(`Run date mismatch: journalist-pitch.md uses ${runDate}, requested ${requestedDate}`);
  }
  if (typeof notes.run_date === 'string' && notes.run_date.length > 0) {
    if (notes.run_date !== runDate) {
      throw new Error(`Run date mismatch: journalist-pitch.md uses ${runDate}, existing notes use ${notes.run_date}`);
    }
  }
  return runDate;
}

/** @param {string} notesPath */
function readExistingNotes(notesPath) {
  if (!existsSync(notesPath)) return {};
  const parsed = JSON.parse(readText(notesPath));
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`Journalist pitch notes must be a JSON object: ${notesPath}`);
  }
  return /** @type {Record<string, unknown>} */ (parsed);
}

function main() {
  const flags = parseArgs(process.argv.slice(2));
  if (flags.help === true || flags.h === true) {
    process.stdout.write(usage());
    return;
  }

  const runtimeRoot = resolve(requireStringFlag(flags, 'runtime-root'));
  const outputRoot = resolve(optionalStringFlag(flags, 'output-root', 'seo/deliverables/pr'));
  const notesPath = resolve(runtimeRoot, 'journalist-pitch-notes.json');
  const existingNotes = readExistingNotes(notesPath);

  const researchQaPath = resolve(runtimeRoot, 'research-qa.md');
  const journalistPitchPath = resolve(runtimeRoot, 'journalist-pitch.md');
  for (const requiredPath of [researchQaPath, journalistPitchPath]) {
    if (!existsSync(requiredPath)) {
      throw new Error(`Missing required runtime input: ${requiredPath}`);
    }
  }

  const researchQa = readMarkdownArtifact(researchQaPath);
  if (getStringField(researchQa.frontmatter, 'status') !== 'approved') {
    throw new Error(`research-qa.md must have frontmatter status: approved before journalist-pitch delivery. Current status: ${getStringField(researchQa.frontmatter, 'status')}`);
  }

  const journalistPitch = readMarkdownArtifact(journalistPitchPath);
  const runDate = resolveRunDate(existingNotes, optionalStringFlag(flags, 'run-date', ''), getStringField(journalistPitch.frontmatter, 'deliverable_run_date'));
  const deliverableDate = formatDeliverableDate(runDate);
  const clientSlug = getStringField(journalistPitch.frontmatter, 'client_slug');
  const runId = getStringField(journalistPitch.frontmatter, 'run_id');
  const consumedResearchQa = relative(process.cwd(), researchQaPath).replace(/\\/g, '/');
  const supportSubsections = extractSupportSubsections(extractSection(journalistPitch.body, 'Supporting Links'));
  const personalizationTokens = extractLegendTokens(supportSubsections.get('Personalization Fields') || '');

  journalistPitch.frontmatter.consumed_research_qa = consumedResearchQa;
  journalistPitch.frontmatter.placeholder_scan = 'clear';
  assertNoPlaceholders(journalistPitch.body, 'journalist-pitch.md body');
  writeMarkdownArtifact(journalistPitchPath, journalistPitch);

  const hardMarkdownPath = resolve(outputRoot, `${clientSlug}-journalist-pitch-${deliverableDate}.md`);
  writeText(hardMarkdownPath, `${journalistPitch.body.trim()}\n`);
  assertNoPlaceholders(readText(hardMarkdownPath), 'hard journalist-pitch markdown');

  const notes = {
    run_date: runDate,
    run_date_source: 'journalist-pitch.md frontmatter deliverable_run_date',
    run_id: runId,
    client_slug: clientSlug,
    consumed_research_qa: consumedResearchQa,
    runtime_journalist_pitch: relative(process.cwd(), journalistPitchPath).replace(/\\/g, '/'),
    markdown_deliverable: relative(process.cwd(), hardMarkdownPath).replace(/\\/g, '/'),
    personalization_legend_tokens: personalizationTokens,
    checkpoint: {
      number: 6,
      phase: 'pr-journalist-pitch',
      requires_operator_approval: true,
    },
    handoff: {
      id: 'PCC-DLPR-008',
      consumer: 'pr-browser-core-recording',
    },
    final_review_barrier: {
      id: 'PCC-DLPR-012',
      enforced_by: 'deterministic-deliverable-verification',
    },
    verification: {
      placeholders: 'clear',
      deliverable_path: relative(process.cwd(), hardMarkdownPath).replace(/\\/g, '/'),
      consumed_qa_reference: consumedResearchQa,
      personalization_legend_tokens: personalizationTokens,
    },
  };
  writeText(notesPath, `${JSON.stringify(notes, null, 2)}\n`);
  process.stdout.write(`${JSON.stringify(notes)}\n`);
}

main();
