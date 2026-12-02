/**
 * The founding charter (design D3 of add-remaining-pages).
 *
 * The charter is one Markdown file, `charter.md` beside this one. Its head
 * says whether it is a draft or adopted, and the date of its last change or
 * of its adoption. Serge edits the file; the Charter page follows, with no
 * other change.
 *
 * The file uses a small part of Markdown, and only that part is read:
 * headings (`## `), paragraphs, numbered lists (`1. `), bullet lists (`- `)
 * nested one level under a numbered item, `**bold**` and `*italic*`.
 */

export type CharterStatus = "draft" | "adopted";

/** A piece of a line, with its emphasis. */
export type Span = { text: string; strong?: true; em?: true };

export type ListItem = { spans: Span[]; children?: CharterList };

export type CharterList = { kind: "ordered" | "bullet"; items: ListItem[] };

export type CharterBlock =
  | { kind: "heading"; spans: Span[] }
  | { kind: "paragraph"; spans: Span[] }
  | { kind: "list"; list: CharterList };

export type Charter = {
  status: CharterStatus;
  /** "YYYY-MM-DD": the last change of a draft, or the adoption. */
  date: string;
  blocks: CharterBlock[];
};

/** Splits a line into its plain, bold and italic pieces. */
export function parseSpans(line: string): Span[] {
  const spans: Span[] = [];
  const pattern = /\*\*(.+?)\*\*|\*(.+?)\*/g;
  let at = 0;
  for (const match of line.matchAll(pattern)) {
    if (match.index > at) spans.push({ text: line.slice(at, match.index) });
    if (match[1] !== undefined) spans.push({ text: match[1], strong: true });
    else spans.push({ text: match[2], em: true });
    at = match.index + match[0].length;
  }
  if (at < line.length) spans.push({ text: line.slice(at) });
  return spans;
}

function readHead(source: string): { status: CharterStatus; date: string; body: string } {
  const head = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(source);
  if (!head) throw new Error("charter.md: the file has to start with its head between two --- lines");
  const fields = new Map<string, string>();
  for (const line of head[1].split(/\r?\n/)) {
    const field = /^(\w+):\s*(.*?)\s*$/.exec(line);
    if (field) fields.set(field[1], field[2]);
  }
  const status = fields.get("status");
  if (status !== "draft" && status !== "adopted") {
    throw new Error(`charter.md: status has to be draft or adopted, not "${status ?? ""}"`);
  }
  const date = fields.get("date") ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) {
    throw new Error(`charter.md: date has to be a day written YYYY-MM-DD, not "${date}"`);
  }
  return { status, date, body: source.slice(head[0].length) };
}

/** Reads the charter file. */
export function parseCharter(source: string): Charter {
  const { status, date, body } = readHead(source);
  const blocks: CharterBlock[] = [];
  let paragraph: string[] = [];
  let list: CharterList | null = null;

  const closeParagraph = () => {
    if (paragraph.length > 0) blocks.push({ kind: "paragraph", spans: parseSpans(paragraph.join(" ")) });
    paragraph = [];
  };

  for (const raw of body.split(/\r?\n/)) {
    const line = raw.trimEnd();
    if (line.trim() === "") {
      closeParagraph();
      continue;
    }
    const heading = /^#{1,6}\s+(.*)$/.exec(line);
    if (heading) {
      closeParagraph();
      list = null;
      blocks.push({ kind: "heading", spans: parseSpans(heading[1]) });
      continue;
    }
    const item = /^(\s*)(\d+\.|[-*])\s+(.*)$/.exec(line);
    if (item) {
      closeParagraph();
      const kind = item[2].endsWith(".") ? "ordered" : "bullet";
      const entry: ListItem = { spans: parseSpans(item[3]) };
      const nested = item[1].length > 0;
      const parent = list?.items.at(-1);
      if (nested && parent) {
        parent.children ??= { kind, items: [] };
        parent.children.items.push(entry);
      } else {
        if (!list || list.kind !== kind) {
          list = { kind, items: [] };
          blocks.push({ kind: "list", list });
        }
        list.items.push(entry);
      }
      continue;
    }
    list = null;
    paragraph.push(line.trim());
  }
  closeParagraph();
  return { status, date, blocks };
}
