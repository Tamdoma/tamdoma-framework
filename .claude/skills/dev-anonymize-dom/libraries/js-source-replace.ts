export type SourceReplacement = {
  start: number;
  end: number;
  value: string;
};

export const replaceClassLiterals = (source: string, replacements: SourceReplacement[]): string => {
  const sorted = [...replacements].sort((left, right) => right.start - left.start);
  return sorted.reduce((current, replacement) => {
    const prefix = current.slice(0, replacement.start);
    const suffix = current.slice(replacement.end);
    return `${prefix}${replacement.value}${suffix}`;
  }, source);
};
