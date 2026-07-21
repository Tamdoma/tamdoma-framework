import * as parse5 from "parse5";
import { haltStructuralIntegrity } from "./halt";

export type HtmlAttribute = {
  name: string;
  value: string;
};

export type HtmlNode = {
  nodeName: string;
  tagName?: string;
  attrs?: HtmlAttribute[];
  childNodes?: HtmlNode[];
  value?: string;
  data?: string;
};

export const parseHtml = (source: string): HtmlNode => parse5.parse(source, { sourceCodeLocationInfo: true }) as HtmlNode;

export const parseHtmlFragment = (source: string): HtmlNode => parse5.parseFragment(source, { sourceCodeLocationInfo: true }) as HtmlNode;

export const serializeHtml = (node: HtmlNode): string => parse5.serialize(node);

export const walkHtml = (node: HtmlNode, visit: (node: HtmlNode) => void): void => {
  visit(node);
  for (const child of node.childNodes ?? []) {
    walkHtml(child, visit);
  }
};

export const getAttr = (node: HtmlNode, name: string): HtmlAttribute | undefined =>
  node.attrs?.find((attr) => attr.name === name);

export const setAttr = (node: HtmlNode, name: string, value: string): void => {
  const existing = getAttr(node, name);
  if (existing) {
    existing.value = value;
  } else {
    node.attrs = [...(node.attrs ?? []), { name, value }];
  }
};

export const removeAttrsByName = (node: HtmlNode, shouldRemove: (name: string) => boolean): number => {
  const original = node.attrs ?? [];
  const kept = original.filter((attr) => !shouldRemove(attr.name));
  node.attrs = kept;
  return original.length - kept.length;
};

export const removeChildren = (node: HtmlNode, shouldRemove: (child: HtmlNode) => boolean): number => {
  const original = node.childNodes ?? [];
  const kept = original.filter((child) => !shouldRemove(child));
  node.childNodes = kept;
  for (const child of kept) {
    removeChildren(child, shouldRemove);
  }
  return original.length - kept.length;
};

export const collectDomShape = (source: string): string[] => {
  const document = parseHtml(source);
  const shape: string[] = [];
  walkHtml(document, (node) => {
    if (node.tagName) shape.push(node.tagName);
  });
  return shape;
};

const structuralTags = ["html", "head", "body", "header", "main", "footer"] as const;
const rawTextTags = new Set(["script", "style", "title", "textarea"]);

type StructuralTag = typeof structuralTags[number];
type StructuralCounts = Record<StructuralTag, number>;

export type StructuralSignature = {
  open: StructuralCounts;
  close: StructuralCounts;
  valid: boolean;
  errors: string[];
};

const emptyStructuralCounts = (): StructuralCounts => ({ html: 0, head: 0, body: 0, header: 0, main: 0, footer: 0 });

const findTagEnd = (source: string, start: number): number => {
  let quote = "";
  for (let index = start; index < source.length; index += 1) {
    const character = source[index];
    if (quote) {
      if (character === quote) quote = "";
    } else if (character === "\"" || character === "'") {
      quote = character;
    } else if (character === ">") {
      return index;
    }
  }
  return -1;
};

const findRawTextClose = (lowerSource: string, tagName: string, start: number): number => {
  const token = `</${tagName}`;
  let index = lowerSource.indexOf(token, start);
  while (index >= 0) {
    const boundary = lowerSource[index + token.length];
    if (boundary === ">" || /\s/.test(boundary ?? "")) return index;
    index = lowerSource.indexOf(token, index + token.length);
  }
  return -1;
};

export const collectStructuralSignature = (source: string): StructuralSignature => {
  const lowerSource = source.toLowerCase();
  const open = emptyStructuralCounts();
  const close = emptyStructuralCounts();
  const errors: string[] = [];
  let index = 0;

  while (index < source.length) {
    if (lowerSource.startsWith("<!--", index)) {
      const commentEnd = lowerSource.indexOf("-->", index + 4);
      if (commentEnd < 0) {
        errors.push("unterminated_comment");
        break;
      }
      index = commentEnd + 3;
      continue;
    }
    if (source[index] !== "<") {
      index += 1;
      continue;
    }

    const tagEnd = findTagEnd(source, index + 1);
    if (tagEnd < 0) {
      errors.push("unterminated_tag");
      break;
    }
    const contents = lowerSource.slice(index + 1, tagEnd).trim();
    const closing = contents.startsWith("/");
    const nameMatch = (closing ? contents.slice(1).trimStart() : contents).match(/^([a-z][a-z0-9:-]*)/);
    const tagName = nameMatch?.[1];
    if (tagName && structuralTags.includes(tagName as StructuralTag)) {
      (closing ? close : open)[tagName as StructuralTag] += 1;
    }

    if (tagName && !closing && rawTextTags.has(tagName) && !contents.endsWith("/")) {
      const closeStart = findRawTextClose(lowerSource, tagName, tagEnd + 1);
      if (closeStart < 0) {
        errors.push(`unterminated_raw_text:${tagName}`);
        break;
      }
      const closeEnd = findTagEnd(source, closeStart + 2 + tagName.length);
      if (closeEnd < 0) {
        errors.push(`unterminated_raw_text_close:${tagName}`);
        break;
      }
      index = closeEnd + 1;
      continue;
    }
    index = tagEnd + 1;
  }

  return { open, close, valid: errors.length === 0, errors };
};

export type HtmlMutationPolicy =
  | { kind: "strip-fingerprints"; mayRemove: (node: HtmlNode) => boolean }
  | { kind: "tree-identical" }
  | { kind: "permute"; isTarget: (node: HtmlNode) => boolean };

type CanonicalElement = {
  tagName: string;
  children: CanonicalElement[];
};

const canonicalElements = (node: HtmlNode, policy: HtmlMutationPolicy, sourceTree: boolean): CanonicalElement[] => {
  if (sourceTree && policy.kind === "strip-fingerprints" && policy.mayRemove(node)) return [];
  const children = (node.childNodes ?? []).flatMap((child) => canonicalElements(child, policy, sourceTree));
  const normalizedChildren = policy.kind === "permute" && node.tagName && policy.isTarget(node)
    ? [...children].sort((left, right) => JSON.stringify(left).localeCompare(JSON.stringify(right)))
    : children;
  return node.tagName ? [{ tagName: node.tagName, children: normalizedChildren }] : normalizedChildren;
};

const firstTreeDelta = (expected: CanonicalElement[], actual: CanonicalElement[], path = "document"): string | null => {
  if (expected.length !== actual.length) return `${path}.children ${expected.length}->${actual.length}`;
  for (let index = 0; index < expected.length; index += 1) {
    const expectedNode = expected[index];
    const actualNode = actual[index];
    if (expectedNode.tagName !== actualNode.tagName) return `${path}[${index}] ${expectedNode.tagName}->${actualNode.tagName}`;
    const childDelta = firstTreeDelta(expectedNode.children, actualNode.children, `${path}/${expectedNode.tagName}[${index}]`);
    if (childDelta) return childDelta;
  }
  return null;
};

const structuralDelta = (expected: StructuralSignature, actual: StructuralSignature): string[] => {
  const delta = structuralTags.flatMap((tagName) => [
    ...(expected.open[tagName] === actual.open[tagName] ? [] : [`${tagName}.open ${expected.open[tagName]}->${actual.open[tagName]}`]),
    ...(expected.close[tagName] === actual.close[tagName] ? [] : [`${tagName}.close ${expected.close[tagName]}->${actual.close[tagName]}`]),
  ]);
  if (!expected.valid) delta.push(`input.invalid ${expected.errors.join(",")}`);
  if (!actual.valid) delta.push(`output.invalid ${actual.errors.join(",")}`);
  return delta;
};

export const serializeHtmlChecked = (
  source: string,
  document: HtmlNode,
  options: { passName: string; pagePath: string; policy: HtmlMutationPolicy },
): string => {
  const expectedTree = canonicalElements(parseHtml(source), options.policy, true);
  const actualTree = canonicalElements(document, options.policy, false);
  const treeDelta = firstTreeDelta(expectedTree, actualTree);
  if (treeDelta) haltStructuralIntegrity(options.passName, options.pagePath, { tree_delta: treeDelta });

  const output = serializeHtml(document);
  const signatureDelta = structuralDelta(collectStructuralSignature(source), collectStructuralSignature(output));
  if (signatureDelta.length > 0) haltStructuralIntegrity(options.passName, options.pagePath, { signature_delta: signatureDelta });
  return output;
};
