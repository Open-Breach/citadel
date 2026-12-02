import { readFileSync } from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { parseCharter } from "@/content/charter";
import { charterPage } from "@/content/site";
import { CharterPage } from "@/features/charter-page/charter-page";

// The charter is read once, at module scope, when the page is built (design
// D3). next.config.ts makes sure the file travels with the standalone build.
const charter = parseCharter(
  readFileSync(path.join(process.cwd(), "src/content/charter.md"), "utf8"),
);

export const metadata: Metadata = {
  title: charterPage.heading.text,
  description: charterPage.description.text,
};

export default function Page() {
  return <CharterPage charter={charter} />;
}
