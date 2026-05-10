#!/usr/bin/env bun

import { parse } from 'parse5';
import { haltCodes, StatusHalt } from './lib/halt-codes';
import { assembleHtml, renderFragments } from './assemble-html';
import { gatherNetworkState } from './gather-network-state';
import { readHandoff } from './lib/state-types';

interface ParsedNode {
  nodeName?: string;
  tagName?: string;
  attrs?: Array<{ name: string; value: string }>;
  childNodes?: ParsedNode[];
}

const requiredSections = [
  'section-network-header',
  'section-site-table',
  'section-per-site-cards',
  'section-maintenance',
  'section-risk-register'
];

export function postRender(html: string): void {
  if (Buffer.byteLength(html, 'utf8') > 5 * 1024 * 1024) throw new StatusHalt(haltCodes.statusHtmlSizeExceeded, 'STATUS.html exceeds 5 MB');
  const document = parse(html) as ParsedNode;
  const nodes = flatten(document);
  for (const id of requiredSections) {
    if (!nodes.some((node) => node.attrs?.some((attr) => attr.name === 'id' && attr.value === id) === true)) {
      throw new StatusHalt(haltCodes.statusHtmlMissingSection, id);
    }
  }
  const forbiddenTags = nodes.filter((node) => ['script', 'iframe', 'object', 'embed'].includes(node.tagName || '')).map((node) => node.tagName as string);
  if (forbiddenTags.length > 0) throw new StatusHalt(haltCodes.statusHtmlForbiddenElement, forbiddenTags.join(','));
  const forbiddenAttrs = nodes.flatMap((node) => node.attrs || []).filter((attr) => attr.name.toLowerCase().startsWith('on'));
  if (forbiddenAttrs.length > 0) throw new StatusHalt(haltCodes.statusHtmlForbiddenAttribute, forbiddenAttrs.map((attr) => attr.name).join(','));
  const links = nodes.flatMap((node) => (node.attrs || []).map((attr) => ({ tagName: node.tagName || '', attr })))
    .filter((entry) => entry.attr.name === 'href' || entry.attr.name === 'src');
  const unsafeUrls = links.filter((entry) => /^javascript:/i.test(entry.attr.value) || (entry.attr.name === 'src' && /^data:/i.test(entry.attr.value))).map((entry) => entry.attr.value);
  if (unsafeUrls.length > 0) throw new StatusHalt(haltCodes.statusHtmlForbiddenAttribute, unsafeUrls.join(','));
  const externalResources = links.filter((entry) => ['img', 'script', 'link'].includes(entry.tagName) && /^https?:\/\//i.test(entry.attr.value)).map((entry) => entry.attr.value);
  if (externalResources.length > 0) throw new StatusHalt(haltCodes.statusHtmlExternalResource, externalResources.join(','));
  if (/url\(\s*['"]?https?:\/\//i.test(html)) throw new StatusHalt(haltCodes.statusHtmlExternalResource, 'style url()');
}

function flatten(node: ParsedNode): ParsedNode[] {
  return [node, ...(node.childNodes || []).flatMap(flatten)];
}

if (import.meta.main) {
  const handoff = readHandoff(Bun.argv[2] || '');
  const state = gatherNetworkState(handoff);
  postRender(assembleHtml(handoff, state, renderFragments(state)));
  console.log(JSON.stringify({ status: 'ok' }));
}
