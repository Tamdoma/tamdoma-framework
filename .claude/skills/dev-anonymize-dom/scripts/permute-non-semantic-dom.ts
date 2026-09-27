import { readFile, writeFile } from "fs/promises";
import path from "path";
import { NetworkConfig, PassResult } from "../libraries/contracts";
import { getAttr, HtmlNode, parseHtml, serializeHtmlChecked, walkHtml } from "../libraries/dom-utils";
import { haltPermutationBreaksSemantic } from "../libraries/halt";
import { derivePRNG } from "../libraries/site-prng";
import { listFiles } from "../../_shared/libraries/tree-hash";

const hasPermutationRisk = (source: string): boolean => source.includes(":first-child") || source.includes(":last-child");

export const isPermutationTarget = (node: HtmlNode): boolean => {
  const role = getAttr(node, "data-role")?.value;
  const explicit = getAttr(node, "data-permutable")?.value;
  return explicit === "true" || role === "service-grid" || role === "testimonial-deck";
};

const inlineStyleSources = (source: string): string[] => {
  const document = parseHtml(source);
  const sources: string[] = [];
  walkHtml(document, (node) => {
    if (node.tagName === "style") {
      sources.push((node.childNodes ?? []).map((child) => child.value ?? child.data ?? "").join(""));
    }
  });
  return sources;
};

export const permuteNonSemanticDom = async (distPath: string, siteSeed: string, config: NetworkConfig): Promise<PassResult> => {
  if (!config.dom_permutation_enabled) return { counts: { dom_permutation_targets: 0 }, warnings: [] };

  for (const filePath of (await listFiles(distPath, [])).filter((value) => value.endsWith(".css"))) {
    if (hasPermutationRisk(await readFile(filePath, "utf8"))) haltPermutationBreaksSemantic(filePath);
  }
  for (const filePath of (await listFiles(distPath, [])).filter((value) => value.endsWith(".html") || value.endsWith(".svg"))) {
    const source = await readFile(filePath, "utf8");
    if (inlineStyleSources(source).some((styleSource) => hasPermutationRisk(styleSource))) haltPermutationBreaksSemantic(filePath);
  }

  const files = (await listFiles(distPath, [])).filter((filePath) => filePath.endsWith(".html"));
  const { stream } = derivePRNG("persona", "niche", "geography", siteSeed, "dom-permutation");
  let targets = 0;

  for (const filePath of files) {
    const source = await readFile(filePath, "utf8");
    const document = parseHtml(source);
    walkHtml(document, (node) => {
      if (isPermutationTarget(node) && node.childNodes) {
        const shuffled = [...node.childNodes];
        for (let index = shuffled.length - 1; index > 0; index -= 1) {
          const swapIndex = Math.floor(stream.next() * (index + 1));
          [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
        }
        node.childNodes = shuffled;
        targets += 1;
      }
    });
    await writeFile(filePath, serializeHtmlChecked(source, document, {
      passName: "permute-non-semantic-dom",
      pagePath: path.relative(distPath, filePath).split(path.sep).join("/"),
      policy: { kind: "permute", isTarget: isPermutationTarget },
      parseSource: parseHtml,
    }));
  }

  return {
    counts: { dom_permutation_targets: targets },
    warnings: targets === 0 ? ["DOM_PERMUTATION_NO_TARGETS"] : [],
  };
};

if (import.meta.main) {
  const config = JSON.parse(await Bun.file(process.argv[4]).text()) as NetworkConfig;
  await permuteNonSemanticDom(path.resolve(process.argv[2]), process.argv[3], config);
}
