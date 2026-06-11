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
const JOURNALIST_PITCH_TEMPLATE = resolve(PACKAGE_ROOT, 'templates', 'runtime-pack', 'journalist-pitch.md');
const REQUIRED_SUPPORT_SUBSECTIONS = ['Assets', 'Beat Hooks', 'Personalization Fields'];
const SUPPORT_SUBSECTIONS = ['Assets', 'Data Table', 'Visual Offer', 'Spokesperson', 'Caveat', 'Follow-Up', 'Beat Hooks', 'Personalization Fields'];

/** @typedef {{ frontmatter: Record<string, unknown>, body: string }} MarkdownArtifact */

function usage() {
  return `journalist-pitch-draft.mjs

Usage:
  journalist-pitch-draft.mjs --runtime-root <path> --draft-markdown <path> [--browser-core .claude/browser-core/scripts/browser-core.mjs] [--chatgpt-target <target-prefix>] [--prompt-output <path>]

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
function normalizeWords(text) {
  return new Set(
    text
      .toLowerCase()
      .replace(/https?:\/\/\S+/g, ' ')
      .replace(/\{\{[^}]+}}/g, ' personalization ')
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
    'would', 'press', 'release', 'article', 'journalist', 'pitch', 'study',
  ]);
  return Array.from(normalizeWords(text)).filter((word) => !stopwords.has(word));
}

/** @param {string} text */
function extractNumericClaims(text) {
  const matches = text.match(/\$?\d[\d,.]*(?:\s*(?:%|[a-z][a-z-]*))?/gi);
  return matches ? Array.from(new Set(matches.map(normalizeClaimText))) : [];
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

/** @param {string} corpus @param {string} text */
function unsupportedNumericClaims(corpus, text) {
  const normalizedCorpus = normalizeClaimText(corpus);
  return extractNumericClaims(text).filter((claim) => !normalizedCorpus.includes(claim));
}

/** @param {string} corpus @param {string} draftBody */
function assertSupportedNumericClaims(corpus, draftBody) {
  const unsupported = unsupportedNumericClaims(corpus, draftBody);
  if (unsupported.length > 0) {
    throw new Error(`JOURNALIST_PITCH_UNSUPPORTED_NUMERIC_CLAIM: ${unsupported.join(', ')}`);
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

/** @param {string} selectedAngleBody @param {string} draftBody */
function assertSelectedAngleContinuity(selectedAngleBody, draftBody) {
  const selectedClaim = extractSection(selectedAngleBody, 'Selected Claim') || selectedAngleBody;
  const angleWords = normalizeWords(selectedClaim);
  const draftWords = normalizeWords(draftBody);
  const overlap = Array.from(angleWords).filter((word) => draftWords.has(word));
  if (overlap.length < Math.min(4, angleWords.size)) {
    throw new Error('JOURNALIST_PITCH_ANGLE_DRIFT: draft does not preserve enough selected-angle terms.');
  }
}

/** @param {string} subject @param {string} evidenceText @param {string} corpus */
function subjectHasEvidence(subject, evidenceText, corpus) {
  const numericClaims = extractNumericClaims(subject);
  if (numericClaims.length > 0 && unsupportedNumericClaims(corpus, subject).length === 0) return true;
  const subjectWords = normalizeWords(subject);
  const evidenceWords = meaningfulWords(evidenceText);
  const overlap = evidenceWords.filter((word) => subjectWords.has(word));
  return overlap.length >= Math.min(3, subjectWords.size);
}

/** @param {string[]} subjects @param {string} evidenceText @param {string} corpus */
function assertEvidenceBoundSubjectLine(subjects, evidenceText, corpus) {
  if (!subjects.some((subject) => subjectHasEvidence(subject, evidenceText, corpus))) {
    throw new Error('JOURNALIST_PITCH_SUBJECT_EVIDENCE_MISSING: at least one subject line must be evidence-bound.');
  }
}

/** @param {MarkdownArtifact} researchQa */
function assertResearchQaApproved(researchQa) {
  const status = getStringField(researchQa.frontmatter, 'status');
  if (status !== 'approved') {
    throw new Error(`research-qa.md must have status: approved before journalist-pitch drafting. Current status: ${status}`);
  }
}

/** @param {string} draft */
function normalizeRawDraft(draft) {
  const match = /^```(?:markdown|md)\r?\n([\s\S]+?)\r?\n```$/i.exec(draft.trim());
  if (!match) {
    throw new Error('JOURNALIST_PITCH_DRAFT_BLOCK_INVALID: expected exactly one pure fenced markdown block and no surrounding prose.');
  }
  return match[1].trim();
}

/** @param {string} text */
function countPitchWords(text) {
  const normalized = text
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/\{\{[^}]+}}/g, 'token');
  const words = normalized.match(/[A-Za-z0-9]+(?:[-'][A-Za-z0-9]+)?/g);
  return words ? words.length : 0;
}

/** @param {string} text */
function extractMustacheTokens(text) {
  const tokens = [];
  for (const match of text.matchAll(/\{\{([^}]+)}}/g)) {
    const token = match[1];
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(token)) {
      throw new Error(`JOURNALIST_PITCH_TOKEN_INVALID: token must be lowercase kebab-case: {{${token}}}`);
    }
    tokens.push(token);
  }
  return Array.from(new Set(tokens));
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

/** @param {string} subjectLine @param {string} pitch @param {string} supportingLinks */
function assertTokenContract(subjectLine, pitch, supportingLinks) {
  const usedTokens = Array.from(new Set([...extractMustacheTokens(subjectLine), ...extractMustacheTokens(pitch)]));
  const tokensOutsideSendZones = extractMustacheTokens(supportingLinks);
  if (tokensOutsideSendZones.length > 0) {
    throw new Error(`JOURNALIST_PITCH_TOKEN_ZONE_INVALID: tokens are only allowed in ## Subject Line and ## Pitch: ${tokensOutsideSendZones.join(', ')}`);
  }
  const subsections = extractSupportSubsections(supportingLinks);
  const legend = subsections.get('Personalization Fields') || '';
  const legendTokens = extractLegendTokens(legend);
  const usedSet = new Set(usedTokens);
  const legendSet = new Set(legendTokens);
  const missing = usedTokens.filter((token) => !legendSet.has(token));
  const extra = legendTokens.filter((token) => !usedSet.has(token));
  if (missing.length > 0 || extra.length > 0) {
    throw new Error(`JOURNALIST_PITCH_TOKEN_LEGEND_MISMATCH: missing=${missing.join(', ') || 'none'} extra=${extra.join(', ') || 'none'}`);
  }
}

/** @param {string} text */
function assertNoOutreachArtifacts(text) {
  if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(text)) {
    throw new Error('JOURNALIST_PITCH_OUTREACH_ARTIFACT_INVALID: email addresses are not allowed.');
  }
  if (/^\s*(?:journalist|outlet|publication|contact|media\s+list)\s*:/im.test(text)) {
    throw new Error('JOURNALIST_PITCH_OUTREACH_ARTIFACT_INVALID: targeting rows are not allowed.');
  }
}

/** @param {string} text */
function assertNoSpamLanguage(text) {
  if (/\b(?:backlink|link-building|guest\s*post|guaranteed\s+coverage|guaranteed\s+link|do[-\s]?follow)\b/i.test(text)) {
    throw new Error('JOURNALIST_PITCH_SPAM_LANGUAGE_INVALID: pitch contains banned outreach language.');
  }
}

/** @param {string} draftBody @param {string} corpus @param {string} evidenceText */
function assertJournalistPitchShape(draftBody, corpus, evidenceText) {
  const topLevelHeadings = draftBody
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => /^#\s+(.+?)\s*$/.exec(line))
    .filter(Boolean)
    .map((match) => match[1].trim());
  if (topLevelHeadings.length !== 1 || topLevelHeadings[0] !== 'Journalist Pitch') {
    throw new Error('JOURNALIST_PITCH_SCOPE_INVALID: draft contains another deliverable type.');
  }

  const sectionHeadings = draftBody
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => /^##\s+(.+?)\s*$/.exec(line))
    .filter(Boolean)
    .map((match) => match[1].trim());
  const expectedSectionHeadings = ['Subject Line', 'Pitch', 'Supporting Links'];
  if (
    sectionHeadings.length !== expectedSectionHeadings.length ||
    sectionHeadings.some((heading, index) => heading !== expectedSectionHeadings[index])
  ) {
    throw new Error('JOURNALIST_PITCH_SHAPE_INVALID: draft must use exactly ## Subject Line, ## Pitch, and ## Supporting Links in order.');
  }

  const subjectLine = extractSection(draftBody, 'Subject Line');
  const pitch = extractSection(draftBody, 'Pitch');
  const supportingLinks = extractSection(draftBody, 'Supporting Links');
  for (const section of ['Subject Line', 'Pitch', 'Supporting Links']) {
    if (!extractSection(draftBody, section)) {
      throw new Error(`JOURNALIST_PITCH_SHAPE_INVALID: draft is missing ## ${section}`);
    }
  }

  const subjects = extractListItems(subjectLine);
  if (subjects.length < 3 || subjects.length > 5) {
    throw new Error(`JOURNALIST_PITCH_SUBJECT_COUNT_INVALID: expected 3-5 subject lines, found ${subjects.length}`);
  }

  if (/^###\s+/m.test(pitch) || /^\s*\|.+\|\s*$/m.test(pitch) || /^\s*(?:\*\*)?[A-Za-z][A-Za-z\s-]{0,40}:(?:\*\*)?\s+/m.test(pitch)) {
    throw new Error('JOURNALIST_PITCH_BODY_INVALID: ## Pitch must be label-free prose without subsections, tables, or labeled rows.');
  }

  const wordCount = countPitchWords(pitch);
  if (wordCount < 100 || wordCount > 200) {
    throw new Error(`JOURNALIST_PITCH_WORD_COUNT_INVALID: expected 100-200 words in ## Pitch, found ${wordCount}`);
  }

  const supportSubsections = extractSupportSubsections(supportingLinks);
  const supportNames = Array.from(supportSubsections.keys());
  const unknown = supportNames.filter((name) => !SUPPORT_SUBSECTIONS.includes(name));
  if (unknown.length > 0) {
    throw new Error(`JOURNALIST_PITCH_SUPPORT_SUBSECTION_INVALID: unknown subsection: ${unknown.join(', ')}`);
  }
  const missing = REQUIRED_SUPPORT_SUBSECTIONS.filter((name) => !supportSubsections.has(name));
  if (missing.length > 0) {
    throw new Error(`JOURNALIST_PITCH_SUPPORT_SUBSECTION_INVALID: missing required subsection: ${missing.join(', ')}`);
  }
  for (const [name, value] of supportSubsections) {
    if (value.length === 0) {
      throw new Error(`JOURNALIST_PITCH_SUPPORT_SUBSECTION_EMPTY: ${name}`);
    }
  }
  const supportOrder = supportNames.map((name) => SUPPORT_SUBSECTIONS.indexOf(name));
  if (supportOrder.some((value, index) => index > 0 && value < supportOrder[index - 1])) {
    throw new Error(`JOURNALIST_PITCH_SUPPORT_SUBSECTION_INVALID: subsections must follow canonical relative order: ${SUPPORT_SUBSECTIONS.join(', ')}`);
  }
  const beatHooks = supportSubsections.get('Beat Hooks') || '';
  if (/https?:\/\//i.test(beatHooks) || /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(beatHooks)) {
    throw new Error('JOURNALIST_PITCH_BEAT_HOOKS_INVALID: Beat Hooks must not include URLs or email addresses.');
  }

  assertTokenContract(subjectLine, pitch, supportingLinks);
  assertEvidenceBoundSubjectLine(subjects, evidenceText, corpus);
}

/**
 * @param {{ businessContext: MarkdownArtifact, selectedAngle: MarkdownArtifact, researchBundle: MarkdownArtifact, researchQa: MarkdownArtifact, pressRelease: MarkdownArtifact, researchArticle: MarkdownArtifact }} input
 */
function buildDraftPrompt(input) {
  return [
    'Draft the PR campaign journalist pitch as one raw markdown block only.',
    'Wrap the entire answer in exactly one fenced markdown block: ```markdown followed by the draft and then ```.',
    'Do not write any prose before or after that fenced block.',
    'Use exactly this outer structure: # Journalist Pitch, ## Subject Line, ## Pitch, ## Supporting Links.',
    'Write 3-5 subject-line list items. Include at least one plain subject line and at least one evidence-forward subject line.',
    'Write one reusable 100-200 word pitch in ## Pitch. It must be label-free prose, not a matrix, not multiple pitches, and not a press release or article.',
    'Use the client as a credible research source only. Lead with the story, strongest QA-approved data point, why-now hook, beat fit, caveat, and a concise CTA.',
    "Frame the story around why the target beat's readers care; do not add that as a body label.",
    'Use lowercase mustache tokens only for send-time journalist-side personalization fields, and only in ## Subject Line or ## Pitch.',
    'In ## Supporting Links, use canonical ### subsections only: Assets, Data Table, Visual Offer, Spokesperson, Caveat, Follow-Up, Beat Hooks, Personalization Fields.',
    'Assets, Beat Hooks, and Personalization Fields are required. Optional subsections may be omitted, but no subsection may be empty.',
    'Beat Hooks must contain beat-category or geography labels only. Do not include journalist names, outlet names, media lists, contacts, emails, or URLs.',
    'Personalization Fields must list exactly the used field names without braces.',
    'If the research bundle has a gap, output exactly: REVISION REQUEST: followed by the missing source, calculation, or claim support.',
    'Do not include YAML frontmatter. Do not include placeholders. Do not invent facts. Do not promise links, backlinks, guest posts, or guaranteed coverage.',
    'Preserve the selected angle and keep every numeric claim inside the supplied context, selected angle, research bundle, approved QA artifact, press release, or research article.',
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
    'PRESS RELEASE',
    input.pressRelease.body.trim(),
    '',
    'RESEARCH ARTICLE',
    input.researchArticle.body.trim(),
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
  const journalistPitchPath = resolve(runtimeRoot, 'journalist-pitch.md');

  for (const path of [businessContextPath, selectedAnglePath, researchBundlePath, researchQaPath, pressReleasePath, researchArticlePath]) {
    if (!existsSync(path)) throw new Error(`Missing required runtime input: ${path}`);
  }

  const businessContext = readMarkdownArtifact(businessContextPath);
  const selectedAngle = readMarkdownArtifact(selectedAnglePath);
  const researchBundle = readMarkdownArtifact(researchBundlePath);
  const researchQa = readMarkdownArtifact(researchQaPath);
  const pressRelease = readMarkdownArtifact(pressReleasePath);
  const researchArticle = readMarkdownArtifact(researchArticlePath);
  assertResearchQaApproved(researchQa);

  const prompt = buildDraftPrompt({ businessContext, selectedAngle, researchBundle, researchQa, pressRelease, researchArticle });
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
    writeText(resolve(runtimeRoot, 'journalist-pitch-revision-request.md'), `${draftBody}\n`);
    throw new Error('JOURNALIST_PITCH_REVISION_REQUESTED: ChatGPT identified a research gap; see journalist-pitch-revision-request.md.');
  }

  const corpus = [
    businessContext.body,
    selectedAngle.body,
    researchBundle.body,
    researchQa.body,
    pressRelease.body,
    researchArticle.body,
  ].join('\n');
  assertJournalistPitchShape(draftBody, corpus, [researchBundle.body, researchQa.body].join('\n'));
  assertNoPlaceholders(draftBody, 'draft journalist pitch');
  assertNoOutreachArtifacts(draftBody);
  assertNoSpamLanguage(draftBody);
  assertSelectedAngleContinuity(selectedAngle.body, draftBody);
  assertTokenAlignment(researchQa.body, draftBody, 'JOURNALIST_PITCH_QA_ALIGNMENT');
  assertTokenAlignment([pressRelease.body, researchArticle.body].join('\n'), extractSection(draftBody, 'Pitch'), 'JOURNALIST_PITCH_CAMPAIGN_CONSISTENCY');
  assertSupportedNumericClaims(corpus, draftBody);

  const template = readMarkdownArtifact(JOURNALIST_PITCH_TEMPLATE);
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
        relative(process.cwd(), pressReleasePath).replace(/\\/g, '/'),
        relative(process.cwd(), researchArticlePath).replace(/\\/g, '/'),
      ],
      handoff_notes: `Drafted through connectors/browser-automation to browser-core; selected_angle_sha256=${sha256(selectedAngle.body)}; research_qa_sha256=${sha256(researchQa.body)}.`,
      client_slug: clientSlug,
      run_id: runId,
      produced_by_phase: 'pr-journalist-pitch',
      consumed_research_qa: relative(process.cwd(), researchQaPath).replace(/\\/g, '/'),
      placeholder_scan: 'clear',
      deliverable_run_date: deliverableRunDate,
    },
    body: draftBody,
  };
  writeMarkdownArtifact(journalistPitchPath, artifact);

  process.stdout.write(JSON.stringify({
    status: 'draft_written',
    runtime_journalist_pitch: relative(process.cwd(), journalistPitchPath).replace(/\\/g, '/'),
    deliverable_run_date: deliverableRunDate,
    selected_angle_sha256: sha256(selectedAngle.body),
    research_qa_sha256: sha256(researchQa.body),
    verification: {
      placeholders: 'clear',
      selected_angle: 'preserved',
      research_qa: 'approved',
      source_inputs: 'complete',
    },
  }) + '\n');
}

main();
