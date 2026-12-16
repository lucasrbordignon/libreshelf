package main

import (
	"archive/zip"
	"bytes"
	"context"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"
)

func TestLibraryReopensAtSavedChapter(t *testing.T) {
	ctx := context.Background()
	dir := t.TempDir()
	path := makeReadingFixture(t, dir)
	l, err := openLibrary(dir)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { l.db.Close() })
	for range 2 {
		if err := l.importBook(ctx, path); err != nil {
			t.Fatal(err)
		}
	}
	books, err := l.books(ctx)
	if err != nil || len(books) != 1 || books[0].Title != "Reading fixture" {
		t.Fatalf("books = %+v, err = %v", books, err)
	}
	response := httptest.NewRecorder()
	l.servePublication(http.NotFoundHandler()).ServeHTTP(response, httptest.NewRequest(http.MethodGet, publicationPrefix+books[0].ID, nil))
	original, err := os.ReadFile(path)
	if err != nil || response.Code != http.StatusOK || !bytes.Equal(response.Body.Bytes(), original) {
		t.Fatalf("stored EPUB differs from the import, status = %d, err = %v", response.Code, err)
	}
	position := "epubcfi(/6/4!/4/2/1:0)"
	if err := (&DesktopService{library: l}).SaveReadingPosition(ctx, books[0].ID, position, 50); err != nil {
		t.Fatal(err)
	}
	if _, err := l.chapter(ctx, books[0].ID, 1); err != nil {
		t.Fatal(err)
	}
	if err := l.db.Close(); err != nil {
		t.Fatal(err)
	}
	reopened, err := openLibrary(dir)
	if err != nil {
		t.Fatal(err)
	}
	defer reopened.db.Close()
	if saved, err := (&DesktopService{library: reopened}).ReadingPosition(ctx, books[0].ID); err != nil || saved != position {
		t.Fatalf("formatted position = %q, err = %v", saved, err)
	}
	books, err = reopened.books(ctx)
	if err != nil || len(books) != 1 || books[0].Progress != 50 || !books[0].Started || books[0].Size != int64(len(original)) {
		t.Fatalf("saved library state = %+v, err = %v", books, err)
	}
	chapter, err := reopened.chapter(ctx, books[0].ID, -1)
	if err != nil || chapter.Index != 1 || chapter.Count != 2 || len(chapter.Paragraphs) != 1 || chapter.Paragraphs[0] != "Read between the lines." {
		t.Fatalf("chapter = %+v, err = %v", chapter, err)
	}
}

func makeReadingFixture(t *testing.T, dir string) string {
	t.Helper()
	path := filepath.Join(dir, "reading.epub")
	file, err := os.Create(path)
	if err != nil {
		t.Fatal(err)
	}
	defer file.Close()
	archive := zip.NewWriter(file)
	entries := []struct{ name, contents string }{
		{"mimetype", "application/epub+zip"},
		{"META-INF/container.xml", `<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container" version="1.0"><rootfiles><rootfile full-path="book.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`},
		{"book.opf", `<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">urn:uuid:58c02bcb-97ac-4f25-82dc-11270d8a144a</dc:identifier><dc:title>Reading fixture</dc:title><dc:language>en</dc:language><meta property="dcterms:modified">2026-12-16T00:00:00Z</meta></metadata><manifest><item id="one" href="one.xhtml" media-type="application/xhtml+xml"/><item id="two" href="two.xhtml" media-type="application/xhtml+xml"/><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/></manifest><spine><itemref idref="one"/><itemref idref="two"/></spine></package>`},
		{"one.xhtml", `<html xmlns="http://www.w3.org/1999/xhtml"><body><p>First chapter.</p></body></html>`},
		{"two.xhtml", `<html xmlns="http://www.w3.org/1999/xhtml"><body><p>Read <em>between</em> the lines.</p></body></html>`},
		{"nav.xhtml", `<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><body><nav epub:type="toc"><ol><li><a href="one.xhtml">One</a></li><li><a href="two.xhtml">Two</a></li></ol></nav></body></html>`},
	}
	for _, entry := range entries {
		writer, err := archive.CreateHeader(&zip.FileHeader{Name: entry.name, Method: zip.Store})
		if err != nil {
			t.Fatal(err)
		}
		if _, err := io.WriteString(writer, entry.contents); err != nil {
			t.Fatal(err)
		}
	}
	if err := archive.Close(); err != nil {
		t.Fatal(err)
	}
	return path
}
