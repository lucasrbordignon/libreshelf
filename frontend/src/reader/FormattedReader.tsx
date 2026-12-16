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

type ReaderProps = {
  bookId: string;
  title: string;
  theme: string;
  opening: boolean;
  onBack: () => void;
  onText: () => void;
};

export function FormattedReader({
  bookId,
  title,
  theme,
  opening,
  onBack,
  onText,
}: ReaderProps) {
  const host = useRef<HTMLDivElement>(null);
  const currentRendition = useRef<Rendition | null>(null);
  const saves = useRef(Promise.resolve());
  const [links, setLinks] = useState<ChapterLink[]>([]);
  const [location, setLocation] = useState<Location>();
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string>();
  const [contentsOpen, setContentsOpen] = useState(true);
  const [textSize, setTextSize] = useState(20);
  const [progress, setProgress] = useState<number>();

  useEffect(() => {
    const viewer = host.current;
    if (!viewer) return;
    const controller = new AbortController();
    const book = epub({ replacements: "blobUrl" });
    let sectionCount = 0;

    function relocated(next: Location) {
      if (controller.signal.aborted) return;
      setLocation(next);
      const position = next.start?.cfi;
      if (!position) return;
      const page = next.start.displayed;
      const sectionProgress = page?.total ? (page.page - 1) / page.total : 0;
      const percent = next.atEnd
        ? 100
        : Math.min(
            99,
            Math.max(
              0,
              Math.round(
                (100 * (next.start.index + sectionProgress)) /
                  Math.max(1, sectionCount),
              ),
            ),
          );
      setProgress(percent);
      saves.current = saves.current
        .then(async () => {
          await Call.ByName(
            "main.DesktopService.SaveReadingPosition",
            bookId,
            position,
            percent,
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
        book.spine.each(() => {
          sectionCount++;
        });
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

  useEffect(() => {
    const viewer = host.current;
    const rendition = currentRendition.current;
    if (!viewer || !rendition || !ready) return;
    const palette = getComputedStyle(viewer);
    rendition.themes.override(
      "color",
      palette.getPropertyValue("--text").trim(),
      true,
    );
    rendition.themes.override(
      "background-color",
      palette.getPropertyValue("--background").trim(),
      true,
    );
    rendition.themes.fontSize(textSize + "px");
  }, [ready, theme, textSize]);

  useEffect(() => {
    const viewer = host.current;
    if (ready && viewer)
      currentRendition.current?.resize(viewer.clientWidth, viewer.clientHeight);
  }, [ready, contentsOpen]);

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
      <div className="reader-bar">
        <button
          disabled={opening}
          onClick={() => void saves.current.then(onBack)}
        >
          Back to library
        </button>
        <button
          disabled={!links.length}
          aria-controls="reader-contents"
          aria-expanded={contentsOpen && links.length > 0}
          onClick={() => setContentsOpen(!contentsOpen)}
        >
          Contents
        </button>
        {error && (
          <button disabled={opening} onClick={onText}>
            Text preview
          </button>
        )}
        <span className="reader-progress">
          {progress === undefined ? "" : progress + "%"}
        </span>
        <details
          className="type-settings"
          onKeyDown={(event) => {
            if (event.key !== "Escape" || !event.currentTarget.open) return;
            event.currentTarget.open = false;
            event.currentTarget.querySelector("summary")?.focus();
          }}
        >
          <summary aria-label="Typography">Aa</summary>
          <div className="type-panel">
            <label htmlFor="reader-size">Text size</label>
            <input
              id="reader-size"
              type="range"
              min={16}
              max={32}
              value={textSize}
              onChange={(event) => setTextSize(Number(event.target.value))}
            />
          </div>
        </details>
      </div>
      <div
        className={
          contentsOpen && links.length
            ? "reader-layout"
            : "reader-layout contents-closed"
        }
      >
        <aside
          id="reader-contents"
          className="sidebar"
          hidden={!contentsOpen || !links.length}
        >
          <nav aria-label="Table of contents">
            {links.map(({ href, label }, index) => (
              <button
                key={index}
                className="contents-link"
                aria-current={
                  href === activeLink?.href ? "location" : undefined
                }
                onClick={() =>
                  void navigate((rendition) => rendition.display(href))
                }
              >
                {label}
              </button>
            ))}
          </nav>
        </aside>
        <div className="reading">
          <h1 className="reading-kicker">{title}</h1>
          {error && <p role="alert">{error}</p>}
          {!ready && !error && <p role="status">Opening EPUB…</p>}
          <div
            ref={host}
            className="reader-host"
            style={{ maxWidth: "min(100%, " + textSize * 37 + "px)" }}
            aria-label="Formatted EPUB"
          />
          {ready && (
            <nav className="page-turns" aria-label="Pages">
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
      </div>
    </div>
  );
}
