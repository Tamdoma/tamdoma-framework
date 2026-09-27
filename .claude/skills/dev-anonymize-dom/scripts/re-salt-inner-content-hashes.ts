import { readdir, readFile, rename, writeFile } from "fs/promises";
import path from "path";
import postcss from "postcss";
import * as babelParser from "@babel/parser";
import traverseModule from "@babel/traverse";
import { InnerHashResult } from "../libraries/contracts";
import { getAttr, parseHtml, parseHtmlFragment, serializeHtmlChecked, setAttr, walkHtml } from "../libraries/dom-utils";
import { haltAssetReferenceCycle, haltResidualAstroReference, haltResidualInnerFilenameReference } from "../libraries/halt";
import { replaceClassLiterals, SourceReplacement } from "../libraries/js-source-replace";
import { sha8 } from "../libraries/site-prng";
import { listFiles } from "../../_shared/libraries/tree-hash";

type BabelPath = {
  node: {
    type: string;
    start: number;
    end: number;
    value?: string;
  };
};

const traverse = (traverseModule as { default?: typeof traverseModule }).default ?? traverseModule;
const textAssetExtensions = new Set([".css", ".html", ".js", ".svg"]);

const replaceRefs = (value: string, mapping: Record<string, string>): string =>
  Object.entries(mapping).reduce((current, [from, to]) => current.split(from).join(to), value);

const rewriteDocumentRefs = (document: ReturnType<typeof parseHtml>, mapping: Record<string, string>): void => {
  walkHtml(document, (node) => {
    for (const attrName of ["src", "href", "srcset", "poster"]) {
      const attr = getAttr(node, attrName);
      if (attr) setAttr(node, attrName, replaceRefs(attr.value, mapping));
    }
    if (node.tagName === "style") {
      for (const child of node.childNodes ?? []) {
        child.value = rewriteCssRefs(child.value ?? child.data ?? "", mapping);
      }
    }
  });
};

const rewriteSvgRefs = (source: string, mapping: Record<string, string>, pagePath: string): string => {
  const document = parseHtmlFragment(source);
  rewriteDocumentRefs(document, mapping);
  return serializeHtmlChecked(source, document, {
    passName: "re-salt-inner-content-hashes",
    pagePath,
    policy: { kind: "tree-identical" },
    parseSource: parseHtmlFragment,
  });
};

const rewriteHtmlRefsChecked = (source: string, mapping: Record<string, string>, pagePath: string): string => {
  const document = parseHtml(source);
  rewriteDocumentRefs(document, mapping);
  return serializeHtmlChecked(source, document, {
    passName: "re-salt-inner-content-hashes",
    pagePath,
    policy: { kind: "tree-identical" },
    parseSource: parseHtml,
  });
};

const rewriteCssRefs = (source: string, mapping: Record<string, string>): string => {
  const root = postcss.parse(source);
  root.walkDecls((decl) => {
    decl.value = replaceRefs(decl.value, mapping);
  });
  root.walkAtRules((rule) => {
    rule.params = replaceRefs(rule.params, mapping);
  });
  return root.toString();
};

const rewriteJsRefs = (source: string, mapping: Record<string, string>): string => {
  const ast = babelParser.parse(source, { sourceType: "unambiguous", plugins: ["jsx", "typescript"], ranges: true });
  const replacements: SourceReplacement[] = [];
  traverse(ast, {
    StringLiteral(pathRef: BabelPath) {
      const node = pathRef.node;
      const rewritten = replaceRefs(node.value ?? "", mapping);
      if (rewritten !== node.value) replacements.push({ start: node.start + 1, end: node.end - 1, value: rewritten });
    },
  });
  return replaceClassLiterals(source, replacements);
};

const isTextAsset = (filePath: string): boolean => textAssetExtensions.has(path.extname(filePath));

const rewriteTextRefs = (distPath: string, filePath: string, source: string, mapping: Record<string, string>): string =>
  filePath.endsWith(".css")
    ? rewriteCssRefs(source, mapping)
    : filePath.endsWith(".js")
      ? rewriteJsRefs(source, mapping)
      : filePath.endsWith(".html")
        ? rewriteHtmlRefsChecked(source, mapping, path.relative(distPath, filePath).split(path.sep).join("/"))
        : filePath.endsWith(".svg")
          ? rewriteSvgRefs(source, mapping, path.relative(distPath, filePath).split(path.sep).join("/"))
          : (() => { throw new Error(`unsupported text asset extension: ${filePath}`); })();

type FinalizedAsset = {
  originalName: string;
  renamedName: string;
  finalBytes: Buffer;
};

export const reSaltInnerContentHashes = async (
  distPath: string,
  siteSeed: string,
  assetDirPrefix: string,
  directoryMapping: Record<string, string>,
): Promise<InnerHashResult> => {
  const assetDir = path.join(distPath, assetDirPrefix);
  const entries = (await readdir(assetDir, { withFileTypes: true }))
    .filter((entry) => entry.isFile())
    .sort((left, right) => left.name.localeCompare(right.name));
  const originalAssetNames = entries.map((entry) => entry.name);
  const entryNames = new Set(originalAssetNames);
  const finalized = new Map<string, FinalizedAsset>();
  const pending = new Set<string>();
  const innerMapping: Record<string, string> = {};

  const finalizeAsset = async (entryName: string): Promise<FinalizedAsset> => {
    const existing = finalized.get(entryName);
    if (existing) return existing;
    if (pending.has(entryName)) haltAssetReferenceCycle(path.join(assetDir, entryName), entryName);
    pending.add(entryName);

    const oldPath = path.join(assetDir, entryName);
    const source = await readFile(oldPath);
    const extension = path.extname(entryName);
    let finalBytes = source;

    if (isTextAsset(oldPath)) {
      const sourceText = source.toString("utf8");
      if (sourceText.includes(entryName)) haltAssetReferenceCycle(oldPath, entryName);
      const dependencyNames = originalAssetNames.filter((filename) => filename !== entryName && sourceText.includes(filename));
      const dependencyMapping = Object.assign(
        {},
        ...(await Promise.all(dependencyNames.map(async (filename) => {
          const dependency = await finalizeAsset(filename);
          return { [dependency.originalName]: dependency.renamedName };
        }))),
      ) as Record<string, string>;
      finalBytes = Buffer.from(rewriteTextRefs(distPath, oldPath, sourceText, { ...directoryMapping, ...dependencyMapping }));
    }

    const base = path.basename(entryName, extension).split(".")[0];
    const renamedName = `${base}.${sha8(Buffer.concat([finalBytes, Buffer.from(siteSeed)]))}${extension}`;
    const finalizedAsset = { originalName: entryName, renamedName, finalBytes };
    finalized.set(entryName, finalizedAsset);
    pending.delete(entryName);
    return finalizedAsset;
  };

  for (const entryName of originalAssetNames) {
    await finalizeAsset(entryName);
  }

  for (const entryName of originalAssetNames) {
    const asset = finalized.get(entryName) as FinalizedAsset;
    const oldPath = path.join(assetDir, entryName);
    innerMapping[entryName] = asset.renamedName;
    await writeFile(oldPath, asset.finalBytes);
    await rename(oldPath, path.join(assetDir, asset.renamedName));
  }

  const combinedMapping = { ...directoryMapping, ...innerMapping };
  const files = await listFiles(distPath, []);
  for (const filePath of files.filter((value) => !value.startsWith(assetDir) && /\.(html|svg|css|js)$/.test(value))) {
    const source = await readFile(filePath, "utf8");
    const rewritten = rewriteTextRefs(distPath, filePath, source, combinedMapping);
    await writeFile(filePath, rewritten);
  }

  for (const filePath of await listFiles(distPath, [])) {
    const source = isTextAsset(filePath) ? await readFile(filePath, "utf8") : "";
    if (source.includes("_astro/")) haltResidualAstroReference(filePath);
    const residual = Object.keys(innerMapping).find((oldName) => entryNames.has(oldName) && source.includes(oldName));
    if (residual) haltResidualInnerFilenameReference(filePath);
  }

  return {
    mapping: innerMapping,
    innerFilenameCount: Object.keys(innerMapping).length,
    counts: { inner_filenames_resalted: Object.keys(innerMapping).length },
    warnings: [],
  };
};

if (import.meta.main) {
  await reSaltInnerContentHashes(path.resolve(process.argv[2]), process.argv[3], process.argv[4], { "_astro": process.argv[4] });
}
