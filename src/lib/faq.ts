export interface FaqItem {
  question: string;
  answer: string;
}

function blockToPlainText(markdown: string): string {
  const kept: string[] = [];
  const keep = (text: string) => `\uE000${kept.push(text) - 1}\uE001`;

  return markdown
    .replace(/\\([\\`*_[\]])|(`+)(.+?)\2/gs, (_, escaped, _ticks, code) => keep(escaped ?? code))
    .replace(/^\s*[-*+]\s+/, "")
    .replace(/!?\[([^[\]]*)\]\((?:[^()\s]|\([^()\s]*\))*(?:\s+"[^"]*")?\)/g, "$1")
    .replace(/\*\*(?!\s)(.+?)(?<!\s)\*\*(?!\*)/gs, "$1")
    .replace(/(?<![\p{L}\p{N}_])__(?!\s)(.+?)(?<!\s)__(?![\p{L}\p{N}_])/gsu, "$1")
    .replace(/(?<![\p{L}\p{N}*])\*(?![\s*])(.+?)(?<![\s*])\*(?![\p{L}\p{N}*])/gsu, "$1")
    .replace(/(?<![\p{L}\p{N}_])_(?![\s_])(.+?)(?<![\s_])_(?![\p{L}\p{N}_])/gsu, "$1")
    .replace(/\uE000(\d+)\uE001/g, (_, index) => kept[Number(index)]);
}

function toPlainText(markdown: string): string {
  return markdown
    .trim()
    .split(/(\n\s*\n|\n(?=\s*(?:[-*+]|\d+\.)\s))/)
    .map(blockToPlainText)
    .join("");
}

export function extractFaq(content: string): FaqItem[] {
  const quickAnswers = content.matchAll(/^##\s+(.+)\n+\*\*Quick answer:\*\*\s+(.+)/gm);
  const questions = content.matchAll(/###\s+Q:\s+(.+)\n+([\s\S]+?)(?=\n###|\n##|$)/g);

  return [
    ...[...quickAnswers].map(([, question, answer]) => ({
      question: toPlainText(question),
      answer: toPlainText(answer),
    })),
    ...[...questions].map(([, question, answer]) => ({
      question: toPlainText(question),
      answer: toPlainText(answer).slice(0, 500),
    })),
  ];
}
