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
const PRESS_RELEASE_TEMPLATE = resolve(PACKAGE_ROOT, 'templates', 'runtime-pack', 'press-release.md');

/** @typedef {{ frontmatter: Record<string, unknown>, body: string }} MarkdownArtifact */

function usage() {
  return `press-release-draft.mjs

Usage:
  press-release-draft.mjs --runtime-root <path> --draft-markdown <path> [--browser-core .claude/browser-core/scripts/browser-core.mjs] [--chatgpt-target <target-prefix>] [--prompt-output <path>]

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
    'would', 'press', 'release',
  ]);
  return Array.from(normalizeWords(text)).filter((word) => !stopwords.has(word));
}

/** @param {string} body @param {string} section */
function extractBodySection(body, section) {
  const bodySection = extractSection(body, 'Body');
  const lines = bodySection.replace(/\r\n/g, '\n').split('\n');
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

/** @param {string} text */
function extractNumericClaims(text) {
  const matches = text.match(/\$?\d[\d,.]*(?:\s*(?:%|[a-z][a-z-]*))?/gi);
  return matches ? Array.from(new Set(matches.map(normalizeClaimText))) : [];
}

/** @param {string} researchBundleBody */
function extractEvidenceSourceNames(researchBundleBody) {
  const ledger = extractSection(researchBundleBody, 'Evidence Ledger');
  return ledger
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.startsWith('|') && !/^\|\s*-/.test(line) && !/^\|\s*source\s*\|/i.test(line))
    .map((line) => line.replace(/^\|/, '').split('|')[0].trim())
    .filter((source) => source.length > 0);
}

/** @param {string} corpus @param {string} draftBody */
function assertSupportedNumericClaims(corpus, draftBody) {
  const normalizedCorpus = normalizeClaimText(corpus);
  const unsupported = extractNumericClaims(draftBody).filter((claim) => !normalizedCorpus.includes(claim));
  if (unsupported.length > 0) {
    throw new Error(`PRESS_RELEASE_UNSUPPORTED_NUMERIC_CLAIM: ${unsupported.join(', ')}`);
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
    throw new Error('PRESS_RELEASE_ANGLE_DRIFT: draft does not preserve enough selected-angle terms.');
  }
}

/** @param {string} researchBundleBody @param {string} draftBody */
function assertEvidenceSignals(researchBundleBody, draftBody) {
  const requiredResearchSections = ['Evidence Ledger', 'Method', 'Findings', 'Limitations'];
  const missingResearchSections = requiredResearchSections.filter((section) => !extractSection(researchBundleBody, section));
  if (missingResearchSections.length > 0) {
    throw new Error(`RESEARCH_BUNDLE_INCOMPLETE: missing sections: ${missingResearchSections.join(', ')}`);
  }

  assertTokenAlignment(extractSection(researchBundleBody, 'Findings'), draftBody, 'PRESS_RELEASE_FINDING_ALIGNMENT');
  assertTokenAlignment(extractSection(researchBundleBody, 'Method'), extractBodySection(draftBody, 'Methodology Summary'), 'PRESS_RELEASE_METHOD_ALIGNMENT');

  const sourceNames = extractEvidenceSourceNames(researchBundleBody);
  const sourcesFooter = extractBodySection(draftBody, 'Sources');
  const matchedSources = sourceNames.filter((source) => normalizeClaimText(sourcesFooter).includes(normalizeClaimText(source)));
  if (matchedSources.length === 0) {
    throw new Error('PRESS_RELEASE_SOURCE_ALIGNMENT: sources footer does not cite any Evidence Ledger source.');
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
    throw new Error('PRESS_RELEASE_DRAFT_BLOCK_INVALID: expected exactly one pure fenced markdown block and no surrounding prose.');
  }
  return match[1].trim();
}

/**
 * @param {{ businessContext: MarkdownArtifact, selectedAngle: MarkdownArtifact, researchBundle: MarkdownArtifact, researchQa: MarkdownArtifact }} input
 */
function buildDraftPrompt(input) {
  return [
    'Draft the PR campaign press release as one raw markdown block only.',
    'Wrap the entire answer in exactly one fenced markdown block: ```markdown followed by the draft and then ```.',
    'Do not write any prose before or after that fenced block.',
    'Use exactly this outer structure: # Press Release, ## Headline, ## Body, ## Boilerplate.',
    'Inside ## Body, use exactly these markdown subsections in this order: ### Subheadline, ### Dateline, ### Opening - Strongest Finding, ### Study Explanation, ### Top Findings, ### Summary Table, ### Expert Quote, ### Why Now, ### Additional Findings, ### Methodology Summary, ### Sources.',
    'Add ### Media Contact only when the supplied business context includes media contact details.',
    'Do not include YAML frontmatter. Do not include placeholders. Do not invent facts.',
    'If the research bundle has a gap, output exactly: REVISION REQUEST: followed by the missing source, calculation, or claim support.',
    'Preserve the selected angle and claim boundary. Do not change the campaign angle.',
    'Every numeric claim must appear in the supplied context, selected angle, research bundle, or approved QA artifact.',
    'The sources footer must cite the Evidence Ledger source names used for the release.',
    'Include the strongest finding, a transparent methodology/source note, caveats, and client boilerplate only from the supplied context.',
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

/** @param {string} businessContextBody */
function businessContextHasMediaContact(businessContextBody) {
  return /^(?:media|press)\s+contact\s*:/im.test(businessContextBody);
}

/** @param {string} draftBody */
function extractBodyHeadings(draftBody) {
  return extractSection(draftBody, 'Body')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => /^###\s+(.+?)\s*$/.exec(line))
    .filter(Boolean)
    .map((match) => match[1].trim());
}

/** @param {string} draftBody @param {string} businessContextBody */
function assertPressReleaseShape(draftBody, businessContextBody) {
  if (!/^#\s+Press Release\s*$/im.test(draftBody)) {
    throw new Error('PRESS_RELEASE_SHAPE_INVALID: draft is missing # Press Release');
  }
  for (const section of ['Headline', 'Body', 'Boilerplate']) {
    if (!extractSection(draftBody, section)) {
      throw new Error(`PRESS_RELEASE_SHAPE_INVALID: draft is missing ## ${section}`);
    }
  }
  const requiredBodySections = [
    'Subheadline',
    'Dateline',
    'Opening - Strongest Finding',
    'Study Explanation',
    'Top Findings',
    'Summary Table',
    'Expert Quote',
    'Why Now',
    'Additional Findings',
    'Methodology Summary',
    'Sources',
  ];
  const missingBodySections = requiredBodySections.filter((section) => !extractBodySection(draftBody, section));
  if (missingBodySections.length > 0) {
    throw new Error(`PRESS_RELEASE_PHASE16_STRUCTURE_INVALID: missing body sections: ${missingBodySections.join(', ')}`);
  }
  const hasSourceMediaContact = businessContextHasMediaContact(businessContextBody);
  const allowedBodySections = hasSourceMediaContact ? [...requiredBodySections, 'Media Contact'] : requiredBodySections;
  const bodyHeadings = extractBodyHeadings(draftBody);
  if (bodyHeadings.join('|') !== allowedBodySections.join('|')) {
    throw new Error(`PRESS_RELEASE_PHASE16_STRUCTURE_INVALID: body sections must appear in order: ${allowedBodySections.join(', ')}`);
  }
  if (!/\|.+\|\r?\n\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?/m.test(extractBodySection(draftBody, 'Summary Table'))) {
    throw new Error('PRESS_RELEASE_PHASE16_STRUCTURE_INVALID: Summary Table must contain a markdown table.');
  }
  if (!/["“][^"”]+["”]/.test(extractBodySection(draftBody, 'Expert Quote'))) {
    throw new Error('PRESS_RELEASE_PHASE16_STRUCTURE_INVALID: Expert Quote must contain quoted language.');
  }
  const hasDraftMediaContact = extractBodySection(draftBody, 'Media Contact').length > 0;
  if (hasSourceMediaContact && !hasDraftMediaContact) {
    throw new Error('PRESS_RELEASE_PHASE16_STRUCTURE_INVALID: Media Contact is required because business-context.md provides media contact details.');
  }
  if (!hasSourceMediaContact && hasDraftMediaContact) {
    throw new Error('PRESS_RELEASE_PHASE16_STRUCTURE_INVALID: Media Contact must not appear without source media contact details.');
  }
  if (/^#\s+(Research Article|Journalist Pitch)/im.test(draftBody)) {
    throw new Error('PRESS_RELEASE_SCOPE_INVALID: draft contains another deliverable type.');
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

  for (const path of [businessContextPath, selectedAnglePath, researchBundlePath, researchQaPath]) {
    if (!existsSync(path)) throw new Error(`Missing required runtime input: ${path}`);
  }

  const businessContext = readMarkdownArtifact(businessContextPath);
  const selectedAngle = readMarkdownArtifact(selectedAnglePath);
  const researchBundle = readMarkdownArtifact(researchBundlePath);
  const researchQa = readMarkdownArtifact(researchQaPath);
  assertResearchQaApproved(researchQa);

  const prompt = buildDraftPrompt({ businessContext, selectedAngle, researchBundle, researchQa });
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
    writeText(resolve(runtimeRoot, 'press-release-revision-request.md'), `${draftBody}\n`);
    throw new Error('PRESS_RELEASE_REVISION_REQUESTED: ChatGPT identified a research gap; see press-release-revision-request.md.');
  }

  assertPressReleaseShape(draftBody, businessContext.body);
  assertNoPlaceholders(draftBody, 'draft press release');
  assertSelectedAngleContinuity(selectedAngle.body, draftBody);
  assertEvidenceSignals(researchBundle.body, draftBody);
  assertTokenAlignment(researchQa.body, draftBody, 'PRESS_RELEASE_QA_ALIGNMENT');
  assertSupportedNumericClaims([
    businessContext.body,
    selectedAngle.body,
    researchBundle.body,
    researchQa.body,
  ].join('\n'), draftBody);

  const template = readMarkdownArtifact(PRESS_RELEASE_TEMPLATE);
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
      ],
      handoff_notes: `Drafted through connectors/browser-automation to browser-core; selected_angle_sha256=${sha256(selectedAngle.body)}; research_qa_sha256=${sha256(researchQa.body)}.`,
      client_slug: clientSlug,
      run_id: runId,
      produced_by_phase: 'pr-press-release',
      consumed_research_qa: relative(process.cwd(), researchQaPath).replace(/\\/g, '/'),
      placeholder_scan: 'clear',
      styling_source: getStringField(template.frontmatter, 'styling_source'),
      deliverable_run_date: deliverableRunDate,
    },
    body: draftBody,
  };
  writeMarkdownArtifact(pressReleasePath, artifact);

  process.stdout.write(JSON.stringify({
    status: 'draft_written',
    runtime_press_release: relative(process.cwd(), pressReleasePath).replace(/\\/g, '/'),
    deliverable_run_date: deliverableRunDate,
    selected_angle_sha256: sha256(selectedAngle.body),
    research_qa_sha256: sha256(researchQa.body),
    verification: {
      placeholders: 'clear',
      selected_angle: 'preserved',
      evidence_signals: 'present',
      research_qa: 'approved',
    },
  }) + '\n');
}

main();
