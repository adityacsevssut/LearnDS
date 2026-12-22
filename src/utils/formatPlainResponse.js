const CODE_OR_TABLE_LINE_RE =
  /^(?:[ \t]{2,}.+|\+[-+]+\+.*|[┌┐└┘├┤┬┴┼─│].*|.*\|.*\|.*|(?:int|long|float|double|char|bool|boolean|void|String|let|const|var|function|def|class|struct|return|if|else|for|while|switch|import|#include|System\.out|console\.log|cout|cin|printf)\b.*)$/;

const MULTI_COLUMN_RE = /\S {2,}\S/;
const SINGLE_CODE_PUNCT_RE = /[;{}]|=>/;

function isStructuredLine(line) {
  if (!line.trim()) return false;
  return (
    CODE_OR_TABLE_LINE_RE.test(line) ||
    MULTI_COLUMN_RE.test(line) ||
    SINGLE_CODE_PUNCT_RE.test(line)
  );
}

/**
 * Splits plain-text instructor output into prose segments and preformatted
 * code/table segments without altering any characters, so aligned plain-text
 * tables and code examples stay crisp in a light sans-serif chat UI.
 */
export function parsePlainTextBlocks(text) {
  const lines = (text || "").split("\n");
  const blocks = [];

  let i = 0;
  while (i < lines.length) {
    if (isStructuredLine(lines[i])) {
      const start = i;
      while (
        i < lines.length &&
        (isStructuredLine(lines[i]) ||
          (lines[i].trim() === "" &&
            i + 1 < lines.length &&
            isStructuredLine(lines[i + 1])))
      ) {
        i += 1;
      }

      const slice = lines.slice(start, i);
      const isSingleStrongCode =
        slice.length === 1 &&
        (SINGLE_CODE_PUNCT_RE.test(slice[0]) ||
          /^(?:int|let|const|var|function|def|class|#include|return)\b/.test(
            slice[0].trim()
          ));

      if (slice.length >= 2 || isSingleStrongCode) {
        blocks.push({ type: "pre", content: slice.join("\n") });
        continue;
      }

      // Single mild line (e.g. prose with double spaces) stays normal text
      i = start;
    }

    const proseStart = i;
    while (i < lines.length && !isStructuredLine(lines[i])) {
      i += 1;
    }
    const proseContent = lines.slice(proseStart, i).join("\n").trim();
    if (proseContent) {
      blocks.push({ type: "text", content: proseContent });
    }
  }

  return blocks;
}
