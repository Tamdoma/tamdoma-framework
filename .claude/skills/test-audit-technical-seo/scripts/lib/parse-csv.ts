interface CsvState {
  rows: string[][];
  row: string[];
  field: string;
  quoted: boolean;
}

const consumeQuote = (state: CsvState, content: string, index: number): number => {
  if (state.quoted && content[index + 1] === '"') {
    state.field += '"';
    return index + 1;
  }
  state.quoted = !state.quoted;
  return index;
};

const finishField = (state: CsvState): void => {
  state.row.push(state.field);
  state.field = "";
};

const finishRow = (state: CsvState): void => {
  finishField(state);
  if (state.row.some((value) => value.length > 0)) state.rows.push(state.row);
  state.row = [];
};

const isDelimiter = (char: string, quoted: boolean): boolean => !quoted && char === ",";
const isLineBreak = (char: string, quoted: boolean): boolean => !quoted && ["\n", "\r"].includes(char);

const consumeLineBreak = (state: CsvState, content: string, index: number): number => {
  finishRow(state);
  return content[index] === "\r" && content[index + 1] === "\n" ? index + 1 : index;
};

export const parseCsv = (content: string): string[][] => {
  const state: CsvState = { rows: [], row: [], field: "", quoted: false };
  for (let index = 0; index < content.length; index += 1) {
    const char = content[index];
    if (char === '"') {
      index = consumeQuote(state, content, index);
      continue;
    }
    if (isDelimiter(char, state.quoted)) {
      finishField(state);
      continue;
    }
    if (isLineBreak(char, state.quoted)) {
      index = consumeLineBreak(state, content, index);
      continue;
    }
    state.field += char;
  }
  if (state.field.length > 0 || state.row.length > 0) finishRow(state);
  const header = state.rows[0];
  if (header !== undefined && header[0] !== undefined) header[0] = header[0].replace(/^\uFEFF/, "");
  return state.rows;
};
