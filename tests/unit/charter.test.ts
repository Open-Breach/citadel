import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { parseCharter, parseSpans } from "../../src/content/charter.ts";

const file = readFileSync(new URL("../../src/content/charter.md", import.meta.url), "utf8");

describe("the charter file", () => {
  const charter = parseCharter(file);

  test("is a draft with the date of its last change", () => {
    assert.equal(charter.status, "draft");
    assert.match(charter.date, /^\d{4}-\d{2}-\d{2}$/);
  });

  test("starts with the preamble and has thirteen articles", () => {
    const headings = charter.blocks
      .filter((block) => block.kind === "heading")
      .map((block) => block.spans.map((span) => span.text).join(""));
    assert.equal(headings[0], "Preamble");
    assert.equal(headings.filter((heading) => heading.startsWith("Article ")).length, 13);
  });

  test("keeps the bullets of Article 2 under its first point", () => {
    const lists = charter.blocks.flatMap((block) => (block.kind === "list" ? [block.list] : []));
    const purpose = lists.find((list) => list.items[0].spans[0].text.startsWith("The association pursues"));
    assert.equal(purpose?.kind, "ordered");
    assert.equal(purpose?.items.length, 3);
    assert.equal(purpose?.items[0].children?.kind, "bullet");
    assert.equal(purpose?.items[0].children?.items.length, 4);
  });
});

describe("reading the charter", () => {
  const head = "---\nstatus: draft\ndate: 2026-12-01\n---\n\n";

  test("a paragraph added to the text is shown, with no other change", () => {
    const before = parseCharter(`${file}`);
    const after = parseCharter(`${file}\nA paragraph added later.\n`);
    assert.equal(after.blocks.length, before.blocks.length + 1);
    assert.deepEqual(after.blocks.at(-1), {
      kind: "paragraph",
      spans: [{ text: "A paragraph added later." }],
    });
  });

  test("an adopted charter carries its date of adoption", () => {
    const charter = parseCharter("---\nstatus: adopted\ndate: 2027-03-01\n---\n\nText.\n");
    assert.equal(charter.status, "adopted");
    assert.equal(charter.date, "2027-03-01");
  });

  test("a wrong status or date is refused", () => {
    assert.throws(() => parseCharter("---\nstatus: final\ndate: 2026-12-01\n---\n"), /status/);
    assert.throws(() => parseCharter("---\nstatus: draft\ndate: 1 Dec\n---\n"), /date/);
    assert.throws(() => parseCharter("No head.\n"), /head/);
  });

  test("lines of a paragraph join, and a blank line separates paragraphs", () => {
    const charter = parseCharter(`${head}One\nline.\n\nTwo.\n`);
    assert.deepEqual(
      charter.blocks.map((block) => (block.kind === "paragraph" ? block.spans[0].text : block.kind)),
      ["One line.", "Two."],
    );
  });

  test("bold and italic are read", () => {
    assert.deepEqual(parseSpans("a **core project** and *this*."), [
      { text: "a " },
      { text: "core project", strong: true },
      { text: " and " },
      { text: "this", em: true },
      { text: "." },
    ]);
  });
});
