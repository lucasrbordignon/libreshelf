import { Call } from "@wailsio/runtime";
import DOMPurify from "dompurify";
import epub from "epubjs";
import type Rendition from "epubjs/types/rendition";
import type { Location } from "epubjs/types/rendition";
import { useEffect, useRef, useState } from "react";

type ChapterLink = { href: string; label: string; subitems?: ChapterLink[] };

function sanitizeChapter(doc: Document) {
  for (const link of doc.querySelectorAll("link")) {
    if (link.getAttribute("rel")?.toLowerCase() !== "stylesheet") link.remove();
  }
  DOMPurify.sanitize(doc.documentElement, {
    IN_PLACE: true,
    WHOLE_DOCUMENT: true,
    ADD_TAGS: ["link"],
    FORBID_TAGS: [
      "base",
      "meta",
      "iframe",
      "frame",
      "object",
      "embed",
      "form",
      "svg",
      "math",
    ],
    FORBID_ATTR: ["srcdoc", "target", "ping"],
  });
  for (const link of doc.querySelectorAll("a[href]")) {
    const href = link.getAttribute("href") ?? "";
    if (/^[\s]*([a-z][a-z0-9+.-]*:|[/\\])/i.test(href)) {
      link.removeAttribute("href");
    }
  }
}

function chapterLinks(items: ChapterLink[]): ChapterLink[] {
  return items.flatMap((item) => [item, ...chapterLinks(item.subitems ?? [])]);
}

export function FormattedReader({ bookId }: { bookId: string }) {
  const host = useRef<HTMLDivElement>(null);
  const currentRendition = useRef<Rendition | null>(null);
  const [links, setLinks] = useState<ChapterLink[]>([]);
  const [location, setLocation] = useState<Location>();
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    const viewer = host.current;
    if (!viewer) return;
    const controller = new AbortController();
    const book = epub({ replacements: "blobUrl" });
    let writes = Promise.resolve();

    function relocated(next: Location) {
      if (controller.signal.aborted) return;
      setLocation(next);
      const position = next.start?.cfi;
      if (!position) return;
      writes = writes
        .then(async () => {
          await Call.ByName(
            "main.DesktopService.SaveReadingPosition",
            bookId,
            position,
          );
        })
        .catch(() => {
          if (!controller.signal.aborted)
            setError("Could not save the reading position.");
        });
    }

    async function openBook(container: HTMLElement) {
      try {
        const [response, saved]: [Response, string] = await Promise.all([
          fetch(`/publication/${encodeURIComponent(bookId)}`, {
            signal: controller.signal,
          }),
          Call.ByName("main.DesktopService.ReadingPosition", bookId),
        ]);
        if (!response.ok) throw new Error("Could not load the EPUB.");
        const data = await response.arrayBuffer();
        if (controller.signal.aborted) return;
        await book.open(data, "binary");
        await book.ready;
        if (controller.signal.aborted) return;
        book.spine.hooks.content.register(sanitizeChapter);
        const rendition = book.renderTo(container, {
          width: "100%",
          height: "100%",
          spread: "none",
          allowScriptedContent: false,
        });
        currentRendition.current = rendition;
        rendition.on("relocated", relocated);
        const navigation = await book.loaded.navigation;
        if (controller.signal.aborted) return;
        setLinks(
          chapterLinks(navigation.toc).filter(({ href }) =>
            book.spine.get(href),
          ),
        );
        try {
          await rendition.display(saved || undefined);
        } catch (error) {
          if (!saved) throw error;
          await rendition.display();
        }
        if (!controller.signal.aborted) setReady(true);
      } catch {
        if (!controller.signal.aborted)
          setError(
            "Could not open the formatted EPUB. Text preview is available.",
          );
      }
    }

    void openBook(viewer);
    return () => {
      controller.abort();
      currentRendition.current?.off("relocated", relocated);
      currentRendition.current = null;
      book.destroy();
    };
  }, [bookId]);

  async function navigate(action: (rendition: Rendition) => Promise<void>) {
    if (!currentRendition.current) return;
    try {
      await action(currentRendition.current);
    } catch {
      setError("Could not navigate to that page.");
    }
  }

  const currentHref = location?.start.href;
  const activeLink =
    links.find(({ href }) => href === currentHref) ??
    links.find(({ href }) => href.split("#", 1)[0] === currentHref);

  return (
    <div>
      {error && <p role="alert">{error}</p>}
      {!ready && !error && <p role="status">Opening EPUB…</p>}
      {ready && links.length > 0 && (
        <label>
          Contents{" "}
          <select
            value={activeLink?.href ?? ""}
            onChange={(event) => {
              const href = event.target.value;
              if (href) void navigate((rendition) => rendition.display(href));
            }}
          >
            <option value="" disabled>
              Choose a chapter
            </option>
            {links.map(({ href, label }, index) => (
              <option key={index} value={href}>
                {label}
              </option>
            ))}
          </select>
        </label>
      )}
      <div
        ref={host}
        className="my-4 h-[65vh] min-h-72"
        aria-label="Formatted EPUB"
      />
      {ready && (
        <nav className="flex justify-between" aria-label="Pages">
          <button
            disabled={!location || location.atStart}
            onClick={() => void navigate((rendition) => rendition.prev())}
          >
            Previous page
          </button>
          <button
            disabled={!location || location.atEnd}
            onClick={() => void navigate((rendition) => rendition.next())}
          >
            Next page
          </button>
        </nav>
      )}
    </div>
  );
}
