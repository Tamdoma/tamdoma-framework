import { readFile, writeFile } from "fs/promises";
import path from "path";
import patterns from "../data/generator-fingerprint-patterns.json";
import { HtmlNode, parseHtml, removeAttrsByName, removeChildren, serializeHtmlChecked, walkHtml } from "../libraries/dom-utils";
import { PassResult } from "../libraries/contracts";
import { listFiles } from "../../_shared/libraries/tree-hash";

type FingerprintPatterns = {
  meta_names: string[];
  meta_content_contains: string[];
  attribute_prefixes: string[];
  comment_contains: string[];
};

const fingerprintPatterns = patterns as FingerprintPatterns;

const isGeneratorMeta = (node: HtmlNode): boolean => {
  const attrs = node.attrs ?? [];
  const name = attrs.find((attr) => attr.name === "name")?.value.toLowerCase();
  const content = attrs.find((attr) => attr.name === "content")?.value.toLowerCase() ?? "";
  return node.tagName === "meta"
    && name === "generator"
    && fingerprintPatterns.meta_content_contains.some((needle) => content.includes(needle));
};

export const stripGeneratorFingerprints = async (distPath: string): Promise<PassResult> => {
  const files = (await listFiles(distPath, [])).filter((filePath) => filePath.endsWith(".html"));
  let removedAttributes = 0;
  let removedNodes = 0;

  for (const filePath of files) {
    const source = await readFile(filePath, "utf8");
    const document = parseHtml(source);

    walkHtml(document, (node) => {
      removedAttributes += removeAttrsByName(node, (name) =>
        fingerprintPatterns.attribute_prefixes.some((prefix) => name.startsWith(prefix)),
      );
    });

    removedNodes += removeChildren(document, (node) => {
      const commentText = (node.data ?? node.value ?? "").toLowerCase();
      if (node.nodeName === "#comment" && fingerprintPatterns.comment_contains.some((needle) => commentText.includes(needle))) return true;
      return isGeneratorMeta(node);
    });

    const rewritten = serializeHtmlChecked(source, document, {
      passName: "strip-generator-fingerprints",
      pagePath: path.relative(distPath, filePath).split(path.sep).join("/"),
      policy: { kind: "strip-fingerprints", mayRemove: isGeneratorMeta },
      parseSource: parseHtml,
    });
    if (rewritten !== source) await writeFile(filePath, rewritten);
  }

  return {
    counts: {
      files_scanned: files.length,
      fingerprint_attributes_removed: removedAttributes,
      fingerprint_nodes_removed: removedNodes,
    },
    warnings: [],
  };
};

if (import.meta.main) {
  await stripGeneratorFingerprints(path.resolve(process.argv[2]));
}
