import { stripVTControlCharacters } from "node:util";
import { halt, type HaltCode } from "./halt-codes";
import type { WranglerRunner } from "./wrangler-runner";

export type LabelledRule = { name: string; enabled: boolean; prefix: string; detail: string };
export type R2Rule = { name: string; prefix: string; days: number };

// wrangler prints each rule as labelled lines (`name:`, `enabled:`, `prefix:`, then `condition:` for locks or `action:` for lifecycle).
export const parseLabelled = (stdout: string, detailLabel: "condition" | "action"): LabelledRule[] =>
  stripVTControlCharacters(stdout)
    .split("\n")
    .flatMap((line): Array<[string, string]> => {
      const match = line.match(/^(name|enabled|prefix|condition|action):\s+(.+?)\s*$/);
      return match ? [[match[1], match[2]]] : [];
    })
    .reduce<LabelledRule[]>((rules, [label, value]) => {
      if (label === "name") return [...rules, { name: value, enabled: false, prefix: "", detail: "" }];
      const current = rules[rules.length - 1];
      const updated: LabelledRule =
        label === "enabled" ? { ...current, enabled: value === "Yes" }
        : label === "prefix" ? { ...current, prefix: value }
        : label === detailLabel ? { ...current, detail: value }
        : current;
      return [...rules.slice(0, -1), updated];
    }, []);

export const enabledRules = (rules: LabelledRule[], daysPattern: RegExp): R2Rule[] =>
  rules.flatMap((rule): R2Rule[] => {
    const days = rule.detail.match(daysPattern);
    return rule.enabled && days ? [{ name: rule.name, prefix: rule.prefix, days: Number(days[1]) }] : [];
  });

export const parseLockRules = (stdout: string): R2Rule[] =>
  enabledRules(parseLabelled(stdout, "condition"), /^after (\d+) days?$/);

export const parseLifecycleRules = (stdout: string): R2Rule[] =>
  enabledRules(parseLabelled(stdout, "action"), /Expire objects after (\d+) days?/);

const sameRule = (a: R2Rule, b: R2Rule): boolean => a.name === b.name && a.prefix === b.prefix && a.days === b.days;

export const ensureR2Rule = async (
  runner: WranglerRunner,
  kind: "lock" | "lifecycle",
  bucket: string,
  addTail: string[],
  parse: (stdout: string) => R2Rule[],
  expected: R2Rule,
  failureCode: HaltCode,
  verifyAfterAdd = true,
): Promise<R2Rule> => {
  const phase = `r2/${kind}`;
  const listArgs = ["r2", "bucket", kind, "list", bucket];
  const present = (stdout: string): R2Rule | undefined => parse(stdout).find((rule) => sameRule(rule, expected));
  const existing = present(await runner.text(listArgs, phase, failureCode));
  if (existing) return existing;
  await runner.text(["r2", "bucket", kind, "add", bucket, ...addTail], phase, failureCode);
  // Dry runners answer every spawn with "{}"; a re-list can never satisfy the assert.
  if (!verifyAfterAdd) return expected;
  return (
    present(await runner.text(listArgs, phase, failureCode)) ??
    halt(failureCode, `${kind} list does not show the expected rule after add`, phase, {
      rule_name: expected.name,
      rule_prefix: expected.prefix,
      rule_days: expected.days,
    })
  );
};
