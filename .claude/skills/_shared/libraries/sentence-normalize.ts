// The one sentence-normalization definition (package-text-repeat): lowering
// case and collapsing punctuation to single spaces makes two writers'
// punctuation or casing choices equal. verify-network.ts re-exports this for
// its content-floor comparisons; site-design.ts uses it for the network
// package-text-repeat pass.
export function normalizeSentence(sentence: string): string {
  return sentence.toLowerCase().replace(/\p{P}+/gu, ' ').replace(/\s+/g, ' ').trim();
}
