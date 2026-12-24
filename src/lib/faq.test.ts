import { describe, expect, test } from "bun:test";
import * as fc from "fast-check";
import { extractFaq } from "./faq";

interface Piece {
  markdown: string;
  plain: string;
}

const word = fc.stringMatching(/^[a-zا-ي0-9]{1,8}$/);
const words = fc.array(word, { minLength: 1, maxLength: 3 }).map((parts) => parts.join(" "));
const literal = fc
  .oneof(
    words,
    fc.tuple(word, word).map((parts) => parts.join("_")),
    fc.constantFrom("2 * 3", "2 * 3 * 4", "2*3", "_", "*", "5 - 3", "[1]", "a[0]", "(see below)"),
  )
  .map((text): Piece => ({ markdown: text, plain: text }));
const code = fc
  .oneof(words, fc.constantFrom("snake_case_name", "a * b", "**kwargs", "[x](y)", "--skin"))
  .map((text): Piece => ({ markdown: `\`${text}\``, plain: text }));
const link = fc
  .tuple(
    fc.oneof(
      literal.filter((p) => !p.plain.includes("[")),
      code,
    ),
    word,
  )
  .filter(([label]) => !label.plain.includes("["))
  .map(([label, path]): Piece => ({
    markdown: `[${label.markdown}](/${path}_a_b)`,
    plain: label.plain,
  }));
const strong = fc.tuple(words, fc.oneof(code, link), words).chain(([before, inner, after]) =>
  fc.constantFrom("**", "__", "*", "_").map((mark): Piece => ({
    markdown: `${mark}${before} ${inner.markdown} ${after}${mark}`,
    plain: `${before} ${inner.plain} ${after}`,
  })),
);
const line = fc
  .array(fc.oneof(literal, code, link, strong), { minLength: 1, maxLength: 4 })
  .map((pieces): Piece => ({
    markdown: `Start ${pieces.map((p) => p.markdown).join(" ")}.`,
    plain: `Start ${pieces.map((p) => p.plain).join(" ")}.`,
  }));

describe("extractFaq", () => {
  test("gives the words a reader sees, for any mix of links, code, emphasis and lists", () => {
    fc.assert(
      fc.property(line, line, fc.array(line, { maxLength: 2 }), (question, answer, bullets) => {
        const content = [
          `## ${question.markdown}`,
          "",
          `**Quick answer:** ${answer.markdown}`,
          "",
          "## Frequently asked questions",
          "",
          `### Q: ${question.markdown}`,
          "",
          answer.markdown,
          "",
          ...bullets.map((b) => `- ${b.markdown}`),
        ].join("\n");
        const list = bullets.map((b) => b.plain).join("\n");

        expect(extractFaq(content)).toEqual([
          { question: question.plain, answer: answer.plain },
          {
            question: question.plain,
            answer: [answer.plain, list].filter(Boolean).join("\n\n").slice(0, 500),
          },
        ]);
      }),
      { numRuns: 200 },
    );
  });

  test("keeps the order numbers of a numbered list", () => {
    const [item] = extractFaq("### Q: How?\n\n1. Open [the app](/url)\n2. Press **Save**\n");
    expect(item.answer).toBe("1. Open the app\n2. Press Save");
  });

  test("keeps a character the author escaped", () => {
    const [item] = extractFaq("### Q: How?\n\nType \\*not bold\\* here");
    expect(item.answer).toBe("Type *not bold* here");
  });
});
