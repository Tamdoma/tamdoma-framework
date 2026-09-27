import { readFile, writeFile } from "fs/promises";
import path from "path";
import postcss from "postcss";
import selectorParser from "postcss-selector-parser";
import * as babelParser from "@babel/parser";
import traverseModule from "@babel/traverse";
import { ClassRewriteResult, NetworkConfig } from "../libraries/contracts";
import { getAttr, HtmlNode, parseHtml, parseHtmlFragment, serializeHtmlChecked, setAttr, walkHtml } from "../libraries/dom-utils";
import { haltAmbiguousJS } from "../libraries/halt";
import { replaceClassLiterals, SourceReplacement } from "../libraries/js-source-replace";
import { derivePRNG, sha8 } from "../libraries/site-prng";
import { listFiles } from "../../_shared/libraries/tree-hash";
import { isSemanticCarrierToken, repairLegacyCarrierClasses } from "../../_shared/schemas/semantic-carrier-contract";

type BabelNode = {
  type: string;
  start: number;
  end: number;
  loc?: { start: { line: number; column: number } };
  value?: string;
  name?: string;
  property?: BabelNode;
  object?: BabelNode;
  arguments?: BabelNode[];
  left?: BabelNode;
  right?: BabelNode;
  computed?: boolean;
  callee?: BabelNode;
};

type BabelPath = {
  node: BabelNode;
  parent?: BabelNode;
  parentPath?: BabelPath;
};

type JsRewriteContext = {
  filePath: string;
  location: string;
};

const traverse = (traverseModule as { default?: typeof traverseModule }).default ?? traverseModule;

const classTokens = (value: string): string[] => value.split(/\s+/).filter(Boolean);

// #59: a legacy dist may carry bg-surface-<other> classes the carrier contract
// does not admit. This pass is the production stage that preserves semantic
// carrier classes, so the repair runs here: carrier attributes rewrite onto the
// closed roles before hashing, and stray carrier selectors follow suit. The
// whole list is repaired first so a duplicate role collapses to one class.
const rewriteClassValue = (value: string, mapping: Record<string, string>): string =>
  repairLegacyCarrierClasses(classTokens(value)).map((token) => mapping[token] ?? token).join(" ");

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

const repairCarrierToken = (token: string): string => repairLegacyCarrierClasses([token])[0] ?? token;

const rewriteCssClasses = (source: string, mapping: Record<string, string>): string => {
  const root = postcss.parse(source);
  root.walkRules((rule) => {
    const processor = selectorParser((selectors) => {
      selectors.walkClasses((classNode) => {
        const repaired = repairCarrierToken(classNode.value);
        classNode.value = mapping[repaired] ?? repaired;
      });
    });
    rule.selector = processor.processSync(rule.selector);
  });
  return root.toString();
};

const rewriteSelectorClasses = (selector: string, mapping: Record<string, string>, context: JsRewriteContext): string => {
  const processor = selectorParser((selectors) => {
    selectors.walkClasses((classNode) => {
      const repaired = repairCarrierToken(classNode.value);
      classNode.value = mapping[repaired] ?? repaired;
    });
  });
  try {
    return processor.processSync(selector);
  } catch {
    return haltAmbiguousJS(context.filePath, context.location);
  }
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

const rewriteSvgClasses = (source: string, mapping: Record<string, string>, svgPath: string): string => {
  const document = parseHtmlFragment(source);
  rewriteDocumentClasses(document, mapping);
  let ordinal = 0;
  walkHtml(document, (node) => {
    if (node.tagName !== "script") return;
    ordinal += 1;
    const hasExternalReference = ["src", "href", "xlink:href"].some((name) => getAttr(node, name));
    const inlineText = (node.childNodes ?? []).map((child) => child.value ?? child.data ?? "").join("");
    if (!hasExternalReference && isExecutableInlineScript(node) && inlineText.trim()) {
      haltAmbiguousJS(`${svgPath}#inline-script-${ordinal}`, "standalone-svg");
    }
  });
  return serializeHtmlChecked(source, document, {
    passName: "hash-css-classes",
    pagePath: svgPath,
    policy: { kind: "tree-identical" },
    parseSource: parseHtmlFragment,
  });
};

const rewriteHtmlClassesChecked = (source: string, mapping: Record<string, string>, pagePath: string): string => {
  const document = parseHtml(source);
  rewriteDocumentClasses(document, mapping);
  rewriteInlineScripts(document, mapping, pagePath);
  return serializeHtmlChecked(source, document, {
    passName: "hash-css-classes",
    pagePath,
    policy: { kind: "tree-identical" },
    parseSource: parseHtml,
  });
};

const literalLocation = (node: BabelPath["node"]): string =>
  node.loc ? `${node.loc.start.line}:${node.loc.start.column}` : `${node.start}:${node.end}`;

const propertyName = (node: BabelPath["node"] | undefined): string | undefined =>
  node?.property?.name ?? node?.property?.value;

const unknownClassApiNames = new Set(["addClass", "removeClass", "toggleClass", "hasClass", "matches", "closest", "getElementsByClassName"]);

const isCallExpression = (node: BabelNode | undefined): node is BabelNode =>
  node?.type === "CallExpression" || node?.type === "OptionalCallExpression";

const isMemberExpression = (node: BabelNode | undefined): node is BabelNode =>
  node?.type === "MemberExpression" || node?.type === "OptionalMemberExpression";

const isClassListCall = (node: BabelPath["node"]): boolean => {
  const callee = node.callee;
  if (!isCallExpression(node) || !isMemberExpression(callee) || !isMemberExpression(callee.object)) return false;
  return !callee.computed
    && callee.object.property?.name === "classList"
    && ["add", "remove", "toggle", "contains"].includes(callee.property?.name ?? "");
};

const isSetAttributeClassCall = (node: BabelPath["node"]): boolean => {
  const callee = node.callee;
  return isCallExpression(node)
    && isMemberExpression(callee)
    && callee.property?.name === "setAttribute"
    && node.arguments?.[0]?.type === "StringLiteral"
    && node.arguments[0].value === "class";
};

const staticMemberCallName = (node: BabelPath["node"]): string | undefined => {
  const callee = node.callee;
  if (!isMemberExpression(callee)) return undefined;
  if (callee.computed) {
    return callee.property?.type === "StringLiteral" ? callee.property.value : undefined;
  }
  return callee.property?.type === "Identifier" ? callee.property.name : undefined;
};

const encodeInlineSafeLiteral = (value: string): string =>
  (JSON.stringify(value) as string)
    .replaceAll("<", "\\u003c")
    .replaceAll("\u2028", "\\u2028")
    .replaceAll("\u2029", "\\u2029");

const selectorCallReplacement = (node: BabelNode, mapping: Record<string, string>, filePath: string): SourceReplacement | undefined => {
  const callName = staticMemberCallName(node);
  if (callName !== "querySelector" && callName !== "querySelectorAll") return undefined;
  const selectorArg = node.arguments?.[0];
  if (selectorArg?.type !== "StringLiteral") return haltAmbiguousJS(filePath, literalLocation(node));
  const location = literalLocation(selectorArg);
  return {
    start: selectorArg.start,
    end: selectorArg.end,
    value: encodeInlineSafeLiteral(rewriteSelectorClasses(selectorArg.value ?? "", mapping, { filePath, location })),
  };
};

const isSafeClassListMemberUsage = (pathRef: BabelPath): boolean => {
  const parent = pathRef.parent;
  const call = pathRef.parentPath?.parent;
  return isMemberExpression(parent)
    && !parent.computed
    && ["add", "remove", "toggle", "contains"].includes(propertyName(parent) ?? "")
    && isCallExpression(call)
    && call.callee === parent;
};

const rewriteJsClasses = (source: string, mapping: Record<string, string>, filePath: string): string => {
  const ast = babelParser.parse(source, { sourceType: "unambiguous", plugins: ["jsx", "typescript"], ranges: true });
  const replacements: SourceReplacement[] = [];

  traverse(ast, {
    "CallExpression|OptionalCallExpression"(pathRef: BabelPath) {
      const node = pathRef.node;
      if (isClassListCall(node)) {
        for (const arg of node.arguments ?? []) {
          if (arg.type !== "StringLiteral") haltAmbiguousJS(filePath, literalLocation(arg));
          replacements.push({ start: arg.start + 1, end: arg.end - 1, value: rewriteClassValue(arg.value ?? "", mapping) });
        }
      }
      if (isSetAttributeClassCall(node)) {
        const classArg = node.arguments?.[1];
        if (classArg?.type !== "StringLiteral") return haltAmbiguousJS(filePath, literalLocation(node));
        replacements.push({ start: classArg.start + 1, end: classArg.end - 1, value: rewriteClassValue(classArg.value ?? "", mapping) });
      }
      const selectorReplacement = selectorCallReplacement(node, mapping, filePath);
      if (selectorReplacement) replacements.push(selectorReplacement);
      if (isMemberExpression(node.callee) && unknownClassApiNames.has(propertyName(node.callee) ?? "")) {
        haltAmbiguousJS(filePath, literalLocation(node));
      }
    },
    "MemberExpression|OptionalMemberExpression"(pathRef: BabelPath) {
      const node = pathRef.node;
      const name = propertyName(node);
      if (name === "classList") {
        if (node.computed || !isSafeClassListMemberUsage(pathRef)) haltAmbiguousJS(filePath, literalLocation(node));
      }
      if (name === "className") {
        const safeParent = pathRef.parent?.type === "AssignmentExpression" && pathRef.parent.left === node;
        if (node.computed || !safeParent) haltAmbiguousJS(filePath, literalLocation(node));
      }
    },
    AssignmentExpression(pathRef: BabelPath) {
      const node = pathRef.node;
      if (node.left?.type === "MemberExpression" && node.left.property?.name === "className") {
        if (node.right?.type !== "StringLiteral") return haltAmbiguousJS(filePath, literalLocation(node));
        replacements.push({ start: node.right.start + 1, end: node.right.end - 1, value: rewriteClassValue(node.right.value ?? "", mapping) });
      }
    },
  });

  return replaceClassLiterals(source, replacements);
};

const javascriptMimeEssences = new Set([
  "application/ecmascript",
  "application/javascript",
  "application/x-ecmascript",
  "application/x-javascript",
  "text/ecmascript",
  "text/javascript",
  "text/javascript1.0",
  "text/javascript1.1",
  "text/javascript1.2",
  "text/javascript1.3",
  "text/javascript1.4",
  "text/javascript1.5",
  "text/jscript",
  "text/livescript",
  "text/x-ecmascript",
  "text/x-javascript",
]);

const isExecutableInlineScript = (node: HtmlNode): boolean => {
  if (getAttr(node, "src")) return false;
  const type = getAttr(node, "type")?.value.trim().toLowerCase() ?? "";
  return type === "" || type === "module" || javascriptMimeEssences.has(type);
};

const rewriteInlineScripts = (document: HtmlNode, mapping: Record<string, string>, pagePath: string): void => {
  let ordinal = 0;
  walkHtml(document, (node) => {
    if (node.tagName !== "script") return;
    ordinal += 1;
    if (!isExecutableInlineScript(node)) return;
    const scriptPath = `${pagePath}#inline-script-${ordinal}`;
    for (const child of node.childNodes ?? []) {
      if (child.nodeName !== "#text") haltAmbiguousJS(scriptPath, "non-text-child");
      child.value = rewriteJsClasses(child.value ?? child.data ?? "", mapping, scriptPath);
    }
  });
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
  const mappableOrdered = ordered.filter(([token]) => !isSemanticCarrierToken(token));
  const mapping = Object.fromEntries(mappableOrdered.map(([token], index) => [token, `_${prefix}_${index.toString(36)}`]));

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
    const svgPath = path.relative(distPath, filePath).split(path.sep).join("/");
    await writeFile(filePath, rewriteSvgClasses(source, mapping, svgPath));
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
    classTokenSnapshot: mappableOrdered.map(([token]) => token),
    classHashPrefix: prefix,
    counts: { class_tokens_mapped: mappableOrdered.length },
    warnings: [],
  };
};

if (import.meta.main) {
  const config = JSON.parse(await readFile(process.argv[4], "utf8")) as NetworkConfig;
  await hashCssClasses(path.resolve(process.argv[2]), process.argv[3], config, process.argv.includes("--emit-map"));
}
