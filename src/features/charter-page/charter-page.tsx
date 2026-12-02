import { Container } from "@/components/ui/container";
import { Label } from "@/components/ui/label";
import { ScaleRule } from "@/components/ui/scale-rule";
import { Text } from "@/components/ui/text";
import type { Charter, CharterList, Span } from "@/content/charter";
import { charterPage } from "@/content/site";
import { formatDay } from "@/lib/format";

function Spans({ spans }: { spans: Span[] }) {
  return spans.map((span, index) => {
    const text = <Text>{span.text}</Text>;
    if (span.strong) return <strong key={index} className="font-semibold">{text}</strong>;
    if (span.em) return <em key={index}>{text}</em>;
    return <span key={index}>{text}</span>;
  });
}

function List({ list, nested = false }: { list: CharterList; nested?: boolean }) {
  const Tag = list.kind === "ordered" ? "ol" : "ul";
  return (
    <Tag
      className={
        list.kind === "ordered"
          ? "marker:text-stone list-decimal space-y-3 pl-6 marker:font-medium"
          : `marker:text-amber-deep list-disc space-y-2 pl-5 ${nested ? "mt-3" : ""}`
      }
    >
      {list.items.map((item, index) => (
        <li key={index} className="pl-1.5">
          <Spans spans={item.spans} />
          {item.children ? <List list={item.children} nested /> : null}
        </li>
      ))}
    </Tag>
  );
}

/**
 * The founding charter. While it is a draft, the label above the heading and
 * the note under it say so, with the date of the last change: they are the
 * first things on the page (the charter-page spec).
 */
export function CharterPage({ charter }: { charter: Charter }) {
  const isDraft = charter.status === "draft";
  const day = formatDay(charter.date);
  return (
    <main id="content" className="from-mist to-haze flex flex-1 flex-col bg-linear-to-b">
      <Container className="pt-36 pb-20 lg:pt-52 lg:pb-28">
        <div className="max-w-[44rem]">
          <Label className="text-ocean" data-charter-status={charter.status}>
            <span>
              {isDraft ? charterPage.draftLabel.text : charterPage.adoptedLabel.text}{" "}
              <time dateTime={charter.date} className="whitespace-nowrap">{day}</time>
            </span>
          </Label>
          <h1 className="text-title text-basalt mt-5">
            <Text>{charterPage.heading.text}</Text>
          </h1>
          {isDraft ? (
            <p className="text-ocean text-lead mt-5" data-draft-note>
              <Text>{charterPage.draftNote.text}</Text>
            </p>
          ) : null}
          <ScaleRule className="mt-8 max-w-[22.5rem]" />
          <article className="text-basalt text-reading mt-12 leading-relaxed">
            {charter.blocks.map((block, index) => {
              if (block.kind === "heading") {
                return (
                  <h2
                    key={index}
                    className="text-basalt mt-14 mb-5 text-xl font-semibold tracking-[-0.01em] first:mt-0"
                  >
                    <Spans spans={block.spans} />
                  </h2>
                );
              }
              if (block.kind === "paragraph") {
                return (
                  <p key={index} className="mt-4 first:mt-0">
                    <Spans spans={block.spans} />
                  </p>
                );
              }
              return (
                <div key={index} className="mt-4 first:mt-0">
                  <List list={block.list} />
                </div>
              );
            })}
          </article>
        </div>
      </Container>
    </main>
  );
}
