package main

import (
	"archive/zip"
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestManifestAndRevocation(t *testing.T) {
	h := newSessions("../fixtures").middleware(http.NotFoundHandler())
	request := func(method, pathname string) *httptest.ResponseRecorder {
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, httptest.NewRequest(method, pathname, nil))
		return rec
	}
	opened := request("POST", "/probe/open/m0")
	if opened.Code != 200 { t.Fatal(opened.Code, opened.Body) }
	var body map[string]string
	if err := json.Unmarshal(opened.Body.Bytes(), &body); err != nil { t.Fatal(err) }
	root := body["root"]
	chapter := request("GET", root+"EPUB/text/chapter.xhtml")
	if chapter.Code != 200 || chapter.Header().Get("Cache-Control") != "no-store" ||
		!strings.Contains(chapter.Body.String(), "<em>between</em>") { t.Fatal(chapter.Code, chapter.Body) }
	if chapter.Header().Get("Content-Security-Policy") != chapterCSP { t.Fatal("missing publication CSP") }
	archive := request("GET", root+"sanitized.epub")
	assembled, err := zip.NewReader(bytes.NewReader(archive.Body.Bytes()), int64(archive.Body.Len()))
	if archive.Code != 200 || err != nil || len(assembled.File) == 0 || assembled.File[0].Name != "mimetype" {
		t.Fatal("invalid sanitized archive", archive.Code, err)
	}
	if unexpected := request("GET", root+"mimetype"); unexpected.Code != 404 { t.Fatal(unexpected.Code) }
	if closed := request("POST", root+"close"); closed.Code != 204 { t.Fatal(closed.Code) }
	if revoked := request("GET", root+"EPUB/book.opf"); revoked.Code != 404 { t.Fatal(revoked.Code) }
	t.Log("manifest resource, cache header, publication CSP, sanitized archive, and session revocation verified")
}
