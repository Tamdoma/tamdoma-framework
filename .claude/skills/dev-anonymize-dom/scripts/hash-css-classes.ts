import { readFile, writeFile } from "fs/promises";
import path from "path";
import postcss from "postcss";
import selectorParser from "postcss-selector-parser";
import * as babelParser from "@babel/parser";
import traverseModule from "@babel/traverse";
import { ClassRewriteResult, NetworkConfig } from "../libraries/contracts";
import { getAttr, HtmlNode, parseHtml, serializeHtml, serializeHtmlChecked, setAttr, walkHtml } from "../libraries/dom-utils";
import { haltAmbiguousJS } from "../libraries/halt";
import { replaceClassLiterals, SourceReplacement } from "../libraries/js-source-replace";
import { derivePRNG, sha8 } from "../libraries/site-prng";
import { listFiles } from "../libraries/tree-hash";

type BabelPath = {
  node: {
    type: string;
    start: number;
    end: number;
    loc?: { start: { line: number; column: number } };
    value?: string;
    name?: string;
    property?: { type: string; name?: string; value?: string };
    object?: { type: string; property?: { type: string; name?: string } };
    arguments?: BabelPath["node"][];
    left?: BabelPath["node"];
    right?: BabelPath["node"];
    computed?: boolean;
    callee?: BabelPath["node"];
  };
  parent?: BabelPath["node"];
  parentPath?: BabelPath;
};

const traverse = (traverseModule as { default?: typeof traverseModule }).default ?? traverseModule;

const classTokens = (value: string): string[] => value.split(/\s+/).filter(Boolean);

const rewriteClassValue = (value: string, mapping: Record<string, string>): string =>
  classTokens(value).map((token) => mapping[token] ?? token).join(" ");

const collectCssClasses = (source: string, counts: Map<string, number>): void => {
  const root = postcss.parse(source);
  root.walkRules((rule) => {
    const processor = selectorParser((selectors) => {
      selectors.walkClasses((classNode) => {
        counts.set(classNode.value, (counts.get(classNode.value) ?? 0) + 1);
      });
    });
    processor.processSync(rule.selector);
  });
};

const rewriteCssClasses = (source: string, mapping: Record<string, string>): string => {
  const root = postcss.parse(source);
  root.walkRules((rule) => {
    const processor = selectorParser((selectors) => {
      selectors.walkClasses((classNode) => {
        classNode.value = mapping[classNode.value] ?? classNode.value;
      });
    });
    rule.selector = processor.processSync(rule.selector);
  });
  return root.toString();
};

const rewriteDocumentClasses = (document: HtmlNode, mapping: Record<string, string>): void => {
  walkHtml(document, (node) => {
    const classAttr = getAttr(node, "class");
    if (classAttr) setAttr(node, "class", rewriteClassValue(classAttr.value, mapping));
    if (node.tagName === "style") {
      for (const child of node.childNodes ?? []) {
        child.value = rewriteCssClasses(child.value ?? child.data ?? "", mapping);
      }
    }
  });
};

const rewriteSvgClasses = (source: string, mapping: Record<string, string>): string => {
  const document = parseHtml(source);
  rewriteDocumentClasses(document, mapping);
  return serializeHtml(document);
};

const rewriteHtmlClassesChecked = (source: string, mapping: Record<string, string>, pagePath: string): string => {
  const document = parseHtml(source);
  rewriteDocumentClasses(document, mapping);
  return serializeHtmlChecked(source, document, {
    passName: "hash-css-classes",
    pagePath,
    policy: { kind: "tree-identical" },
  });
};

const literalLocation = (node: BabelPath["node"]): string =>
  node.loc ? `${node.loc.start.line}:${node.loc.start.column}` : `${node.start}:${node.end}`;

const propertyName = (node: BabelPath["node"] | undefined): string | undefined =>
  node?.property?.name ?? node?.property?.value;

const unknownClassApiNames = new Set(["addClass", "removeClass", "toggleClass", "hasClass"]);

const isClassListCall = (node: BabelPath["node"]): boolean =>
  node.type === "CallExpression"
  && node.callee?.type === "MemberExpression"
  && node.callee.object?.type === "MemberExpression"
  && !node.callee.computed
  && node.callee.object.property?.name === "classList"
  && ["add", "remove", "toggle", "contains"].includes(node.callee.property?.name ?? "");

const isSetAttributeClassCall = (node: BabelPath["node"]): boolean =>
  node.type === "CallExpression"
  && node.callee?.type === "MemberExpression"
  && node.callee.property?.name === "setAttribute"
  && node.arguments?.[0]?.type === "StringLiteral"
  && node.arguments[0].value === "class";

const rewriteJsClasses = (source: string, mapping: Record<string, string>, filePath: string): string => {
  const ast = babelParser.parse(source, { sourceType: "unambiguous", plugins: ["jsx", "typescript"], ranges: true });
  const replacements: SourceReplacement[] = [];

  traverse(ast, {
    CallExpression(pathRef: BabelPath) {
      const node = pathRef.node;
      if (isClassListCall(node)) {
        for (const arg of node.arguments ?? []) {
          if (arg.type !== "StringLiteral") haltAmbiguousJS(filePath, literalLocation(arg));
          replacements.push({ start: arg.start + 1, end: arg.end - 1, value: rewriteClassValue(arg.value ?? "", mapping) });
        }
      }
      if (isSetAttributeClassCall(node)) {
        const classArg = node.arguments?.[1];
        if (classArg?.type !== "StringLiteral") haltAmbiguousJS(filePath, literalLocation(node));
        replacements.push({ start: classArg.start + 1, end: classArg.end - 1, value: rewriteClassValue(classArg.value ?? "", mapping) });
      }
      if (node.callee?.type === "MemberExpression" && unknownClassApiNames.has(propertyName(node.callee) ?? "")) {
        haltAmbiguousJS(filePath, literalLocation(node));
      }
    },
    MemberExpression(pathRef: BabelPath) {
      const node = pathRef.node;
      const name = propertyName(node);
      if (name === "classList") {
        const method = propertyName(pathRef.parent);
        const safeParent = pathRef.parent?.type === "MemberExpression"
          && !pathRef.parent.computed
          && ["add", "remove", "toggle", "contains"].includes(method ?? "")
          && pathRef.parentPath?.parent?.type === "CallExpression"
          && pathRef.parentPath.parent.callee === pathRef.parent;
        if (node.computed || !safeParent) haltAmbiguousJS(filePath, literalLocation(node));
      }
      if (name === "className") {
        const safeParent = pathRef.parent?.type === "AssignmentExpression" && pathRef.parent.left === node;
        if (node.computed || !safeParent) haltAmbiguousJS(filePath, literalLocation(node));
      }
    },
    AssignmentExpression(pathRef: BabelPath) {
      const node = pathRef.node;
      if (node.left?.type === "MemberExpression" && node.left.property?.name === "className") {
        if (node.right?.type !== "StringLiteral") haltAmbiguousJS(filePath, literalLocation(node));
        replacements.push({ start: node.right.start + 1, end: node.right.end - 1, value: rewriteClassValue(node.right.value ?? "", mapping) });
      }
    },
  });

  return replaceClassLiterals(source, replacements);
};

export const hashCssClasses = async (distPath: string, siteSeed: string, config: NetworkConfig, emitMap = false, siteId = "site"): Promise<ClassRewriteResult> => {
  const files = await listFiles(distPath, []);
  const counts = new Map<string, number>();

  for (const filePath of files.filter((value) => value.endsWith(".css"))) {
    collectCssClasses(await readFile(filePath, "utf8"), counts);
  }
  for (const filePath of files.filter((value) => value.endsWith(".html") || value.endsWith(".svg"))) {
    const document = parseHtml(await readFile(filePath, "utf8"));
    walkHtml(document, (node) => {
      const classAttr = getAttr(node, "class");
      for (const token of classTokens(classAttr?.value ?? "")) counts.set(token, (counts.get(token) ?? 0) + 1);
      if (node.tagName === "style") {
        for (const child of node.childNodes ?? []) {
          collectCssClasses(child.value ?? child.data ?? "", counts);
        }
      }
    });
  }

  const { siteHash } = derivePRNG("persona", "niche", "geography", siteSeed);
  const prefix = siteHash.slice(0, config.class_hash_length);
  const ordered = [...counts.entries()].sort((left, right) => right[1] - left[1] || sha8(`${siteSeed}:${left[0]}`).localeCompare(sha8(`${siteSeed}:${right[0]}`)));
  const mapping = Object.fromEntries(ordered.map(([token], index) => [token, `_${prefix}_${index.toString(36)}`]));

  for (const filePath of files.filter((value) => value.endsWith(".css"))) {
    const source = await readFile(filePath, "utf8");
    await writeFile(filePath, rewriteCssClasses(source, mapping));
  }
  for (const filePath of files.filter((value) => value.endsWith(".html"))) {
    const source = await readFile(filePath, "utf8");
    const pagePath = path.relative(distPath, filePath).split(path.sep).join("/");
    await writeFile(filePath, rewriteHtmlClassesChecked(source, mapping, pagePath));
  }
  for (const filePath of files.filter((value) => value.endsWith(".svg"))) {
    const source = await readFile(filePath, "utf8");
    await writeFile(filePath, rewriteSvgClasses(source, mapping));
  }
  for (const filePath of files.filter((value) => value.endsWith(".js"))) {
    const source = await readFile(filePath, "utf8");
    await writeFile(filePath, rewriteJsClasses(source, mapping, filePath));
  }

  if (emitMap) {
    await writeFile(path.join(path.dirname(distPath), "class-name-map.json"), `${JSON.stringify({ _schema_version: "1.0.0", site_id: siteId, mapping, deploy_warning: "DO NOT DEPLOY" }, null, 2)}\n`);
  }

  return {
    mapping,
    classTokenSnapshot: ordered.map(([token]) => token),
    classHashPrefix: prefix,
    counts: { class_tokens_mapped: ordered.length },
    warnings: [],
  };
};

if (import.meta.main) {
  const config = JSON.parse(await readFile(process.argv[4], "utf8")) as NetworkConfig;
  await hashCssClasses(path.resolve(process.argv[2]), process.argv[3], config, process.argv.includes("--emit-map"));
}
