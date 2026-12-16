import { Call } from "@wailsio/runtime";
import { useEffect, useState } from "react";
import { FormattedReader } from "./reader/FormattedReader";

type LibraryBook = { id: string; title: string; authors: string };
type ReadingChapter = { index: number; count: number; paragraphs: string[] };

export function App() {
  const [theme, setTheme] = useState("light");
  const [status, setStatus] = useState<string>();
  const [books, setBooks] = useState<LibraryBook[] | null>(null);
  const [libraryError, setLibraryError] = useState<string>();
  const [importing, setImporting] = useState(false);
  const [selected, setSelected] = useState<LibraryBook>();
  const [reading, setReading] = useState<{
    book: LibraryBook;
    chapter: ReadingChapter;
  }>();
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    let active = true;
    void Call.ByName("main.DesktopService.Books").then(
      (result: LibraryBook[]) => {
        if (active) setBooks(result);
      },
      () => {
        if (active) setLibraryError("Could not load the library.");
      },
    );
    return () => {
      active = false;
    };
  }, []);

  async function importBook() {
    setImporting(true);
    setLibraryError(undefined);
    try {
      setBooks(await Call.ByName("main.DesktopService.ImportEPUB"));
    } catch (error) {
      setLibraryError(
        error instanceof Error ? error.message : "Could not import the EPUB.",
      );
    } finally {
      setImporting(false);
    }
  }

  async function readChapter(book: LibraryBook, index: number) {
    setOpening(true);
    setLibraryError(undefined);
    try {
      const chapter = await Call.ByName(
        "main.DesktopService.ReadChapter",
        book.id,
        index,
      );
      setReading({ book, chapter });
    } catch (error) {
      setLibraryError(
        error instanceof Error ? error.message : "Could not open the chapter.",
      );
    } finally {
      setOpening(false);
    }
  }

  async function verifyConnection() {
    try {
      const name = await Call.ByName("main.DesktopService.ProductName");
      setStatus(
        name === "libreshelf"
          ? "Desktop connection available"
          : "Unexpected desktop response",
      );
    } catch {
      setStatus("Desktop connection unavailable");
    }
  }

  return (
    <main
      data-theme={theme}
      className="grid min-h-screen grid-cols-[240px_1fr]"
    >
      <aside className="flex flex-col border-r p-5">
        <h1 className="text-xl font-bold">libreshelf</h1>
        <p className="mt-auto">Offline • Local Only</p>
      </aside>
      <section className="p-8" aria-label="Library">
        <label htmlFor="theme">Theme </label>
        <select
          id="theme"
          value={theme}
          onChange={(event) => setTheme(event.target.value)}
        >
          <option value="light">Light</option>
          <option value="dark">Dark</option>
          <option value="sepia">Sepia</option>
        </select>
        <p className="mt-4">
          <button onClick={verifyConnection}>Check desktop connection</button>
        </p>
        <p role="status">{status}</p>
        <div className="mt-8 flex items-center justify-between gap-4">
          <h2 className="text-2xl font-bold">Library</h2>
          <button
            onClick={importBook}
            disabled={importing || (!books && !libraryError)}
          >
            {importing ? "Importing…" : "Import EPUB"}
          </button>
        </div>
        {libraryError && <p role="alert">{libraryError}</p>}
        {selected && !reading && (
          <article className="mt-6" aria-label="EPUB reader">
            <div className="flex flex-wrap gap-4">
              <button disabled={opening} onClick={() => setSelected(undefined)}>
                Back to library
              </button>
              <button
                disabled={opening}
                onClick={() => readChapter(selected, -1)}
              >
                Text preview
              </button>
            </div>
            <h3 className="my-4 text-xl font-bold">{selected.title}</h3>
            <FormattedReader key={selected.id} bookId={selected.id} />
          </article>
        )}
        {reading && (
          <article
            className="mx-auto mt-6 max-w-[66ch]"
            aria-label="EPUB text preview"
          >
            <button
              onClick={() => {
                setReading(undefined);
                setSelected(undefined);
              }}
              disabled={opening}
            >
              Back to library
            </button>
            <h3 className="mt-4 text-xl font-bold">{reading.book.title}</h3>
            <p className="mt-2">
              Text preview · Chapter {reading.chapter.index + 1} of{" "}
              {reading.chapter.count}
            </p>
            <div className="my-6 space-y-4 font-serif text-lg leading-relaxed">
              {reading.chapter.paragraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
            <nav className="flex justify-between" aria-label="Chapters">
              <button
                disabled={opening || reading.chapter.index === 0}
                onClick={() =>
                  readChapter(reading.book, reading.chapter.index - 1)
                }
              >
                Previous chapter
              </button>
              <button
                disabled={
                  opening || reading.chapter.index + 1 >= reading.chapter.count
                }
                onClick={() =>
                  readChapter(reading.book, reading.chapter.index + 1)
                }
              >
                Next chapter
              </button>
            </nav>
          </article>
        )}
        {!selected && books?.length === 0 && (
          <p className="mt-4">Your library is empty.</p>
        )}
        {!selected && !!books?.length && (
          <ul className="mt-4 divide-y">
            {books.map((book) => (
              <li key={book.id} className="py-3">
                <h3 className="font-semibold">
                  <button disabled={opening} onClick={() => setSelected(book)}>
                    {book.title}
                  </button>
                </h3>
                {book.authors && <p>{book.authors}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
