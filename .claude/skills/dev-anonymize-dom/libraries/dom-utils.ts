import * as parse5 from "parse5";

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
