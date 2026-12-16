import { Call } from "@wailsio/runtime";
import { useEffect, useState } from "react";
import { FormattedReader } from "./reader/FormattedReader";

type LibraryBook = {
  id: string;
  title: string;
  authors: string;
  size: number;
  progress: number;
  started: boolean;
  lastReadAt: number;
};

type ReadingChapter = { index: number; count: number; paragraphs: string[] };

const storageSize = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 1,
  style: "unit",
  unit: "megabyte",
  unitDisplay: "narrow",
});

function Cover({
  book,
  small = false,
}: {
  book: LibraryBook;
  small?: boolean;
}) {
  let color = 0;
  for (const character of book.title)
    color = (color + (character.codePointAt(0) ?? 0)) % 4;
  return (
    <div
      className={small ? "cover small" : "cover"}
      data-tone={color}
      aria-hidden="true"
    >
      <span>{book.title}</span>
      {!small && book.authors && <small>{book.authors}</small>}
    </div>
  );
}

function Progress({ book }: { book: LibraryBook }) {
  return (
    <progress
      value={book.progress}
      max={100}
      aria-label={book.title + " reading progress"}
    />
  );
}

export function App() {
  const [theme, setTheme] = useState("light");
  const [books, setBooks] = useState<LibraryBook[] | null>(null);
  const [query, setQuery] = useState("");
  const [libraryError, setLibraryError] = useState<string>();
  const [importing, setImporting] = useState(false);
  const [selected, setSelected] = useState<LibraryBook>();
  const [chapter, setChapter] = useState<ReadingChapter>();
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
      setQuery("");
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
      setChapter(
        await Call.ByName("main.DesktopService.ReadChapter", book.id, index),
      );
    } catch (error) {
      setLibraryError(
        error instanceof Error ? error.message : "Could not open the chapter.",
      );
    } finally {
      setOpening(false);
    }
  }

  async function backToLibrary() {
    setSelected(undefined);
    setChapter(undefined);
    setLibraryError(undefined);
    try {
      setBooks(await Call.ByName("main.DesktopService.Books"));
    } catch {
      setLibraryError("Could not refresh the library.");
    }
  }

  const search = query.trim().toLocaleLowerCase();
  const visibleBooks = books?.filter((book) =>
    (book.title + " " + book.authors).toLocaleLowerCase().includes(search),
  );
  const resume = books?.reduce<LibraryBook | undefined>(
    (latest, book) =>
      book.started &&
      book.progress < 100 &&
      (!latest || book.lastReadAt > latest.lastReadAt)
        ? book
        : latest,
    undefined,
  );
  const size = books?.reduce((total, book) => total + book.size, 0) ?? 0;

  return (
    <div className="app-shell" data-theme={theme}>
      <header className="toolbar">
        <strong className="wordmark">
          <img src="/libreshelf-logo.png" alt="" width={26} height={26} />
          libreshelf
        </strong>
        <label htmlFor="theme">Theme</label>
        <select
          id="theme"
          value={theme}
          onChange={(event) => setTheme(event.target.value)}
        >
          <option value="light">Light</option>
          <option value="dark">Dark</option>
          <option value="sepia">Sepia</option>
        </select>
      </header>
      {selected ? (
        <main aria-label="EPUB reader">
          {libraryError && (
            <p className="error reader-error" role="alert">
              {libraryError}
            </p>
          )}
          {!chapter ? (
            <FormattedReader
              key={selected.id}
              bookId={selected.id}
              title={selected.title}
              theme={theme}
              opening={opening}
              onBack={() => void backToLibrary()}
              onText={() => void readChapter(selected, -1)}
            />
          ) : (
            <>
              <div className="reader-bar">
                <button disabled={opening} onClick={() => void backToLibrary()}>
                  Back to library
                </button>
                <button
                  disabled={opening}
                  onClick={() => setChapter(undefined)}
                >
                  Formatted view
                </button>
                <span className="reader-progress">
                  Text preview · Chapter {chapter.index + 1} of {chapter.count}
                </span>
              </div>
              <div className="reading chapter">
                <h1>{selected.title}</h1>
                {chapter.paragraphs.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
                <nav className="page-turns" aria-label="Chapters">
                  <button
                    disabled={opening || chapter.index === 0}
                    onClick={() =>
                      void readChapter(selected, chapter.index - 1)
                    }
                  >
                    Previous chapter
                  </button>
                  <button
                    disabled={opening || chapter.index + 1 >= chapter.count}
                    onClick={() =>
                      void readChapter(selected, chapter.index + 1)
                    }
                  >
                    Next chapter
                  </button>
                </nav>
              </div>
            </>
          )}
        </main>
      ) : (
        <div className="layout">
          <aside className="sidebar" aria-label="Library navigation">
            <nav>
              <a href="#library-title" aria-current="page">
                Library
              </a>
              {resume && <a href="#continue-title">Continue reading</a>}
            </nav>
            <footer>
              <strong>Offline · Local Only</strong>
              {books && (
                <span>
                  {books.length} {books.length === 1 ? "book" : "books"} ·{" "}
                  {storageSize.format(size / 1_000_000)}
                </span>
              )}
            </footer>
          </aside>
          <main className="library" aria-labelledby="library-title">
            <div className="library-heading">
              <h1 id="library-title">Your library</h1>
              <div className="library-actions">
                <input
                  type="search"
                  aria-label="Search books"
                  placeholder="Search books"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
                <button
                  className="primary"
                  onClick={() => void importBook()}
                  disabled={importing || (!books && !libraryError)}
                >
                  {importing ? "Importing…" : "Import"}
                </button>
              </div>
            </div>
            {libraryError && (
              <p className="error" role="alert">
                {libraryError}
              </p>
            )}
            {resume && !search && (
              <section className="continue" aria-labelledby="continue-title">
                <Cover book={resume} small />
                <div>
                  <h2 id="continue-title">Continue reading</h2>
                  <h3>{resume.title}</h3>
                  <p className="muted">{resume.authors || "Reading"}</p>
                  <Progress book={resume} />
                </div>
                <button className="primary" onClick={() => setSelected(resume)}>
                  Resume
                </button>
              </section>
            )}
            <section className="all-books" aria-labelledby="books-title">
              <h2 id="books-title">All books</h2>
              {books?.length === 0 && (
                <div className="empty-library">
                  <h3>Your library is empty.</h3>
                  <p>Import an EPUB to start reading.</p>
                </div>
              )}
              {books && books.length > 0 && visibleBooks?.length === 0 && (
                <p className="muted">No books match this search.</p>
              )}
              {!!visibleBooks?.length && (
                <div className="book-list">
                  {visibleBooks.map((book) => (
                    <article key={book.id}>
                      <button
                        className="book-button"
                        aria-label={book.title}
                        onClick={() => setSelected(book)}
                      >
                        <Cover book={book} />
                        <span className="book-title">{book.title}</span>
                      </button>
                      {book.authors && <p>{book.authors}</p>}
                      <Progress book={book} />
                      <p>
                        {book.progress === 100
                          ? "Completed"
                          : book.started
                            ? "Reading · " + book.progress + "%"
                            : "New"}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </main>
        </div>
      )}
    </div>
  );
}
