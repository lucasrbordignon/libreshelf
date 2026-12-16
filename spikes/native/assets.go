package main

import (
	"archive/zip"
	"bytes"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"encoding/xml"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"path"
	"path/filepath"
	"strings"
	"sync"
	"time"
)

const chapterCSP = "default-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' blob:; font-src 'self' blob:; base-uri 'none'; form-action 'none'; object-src 'none'"

type session struct {
	expires time.Time
	resources map[string]resource
}
type resource struct { content []byte; media string }
type sessionStore struct {
	mu sync.Mutex
	dir string
	active map[string]session
}

func newSessions(dir string) *sessionStore { return &sessionStore{dir: dir, active: make(map[string]session)} }

func (store *sessionStore) middleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-Content-Type-Options", "nosniff")
		if !strings.HasPrefix(r.URL.Path, "/probe/") {
			// Foliate loads stylesheets from the sanitized archive through blob URLs.
			w.Header().Set("Content-Security-Policy", "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; style-src-elem 'self' 'unsafe-inline' blob:; connect-src 'self' blob:; frame-src 'self' blob:; img-src 'self' blob: data:; base-uri 'none'; form-action 'none'")
			next.ServeHTTP(w, r)
			return
		}
		w.Header().Set("Cache-Control", "no-store")
		route := strings.TrimPrefix(r.URL.Path, "/probe/")
		if route == "result" && r.Method == http.MethodPost {
			output := os.Getenv("LIBRESHELF_SPIKE_RESULT")
			if output == "" { http.NotFound(w, r); return }
			body, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 1<<20))
			if err != nil || !json.Valid(body) { http.Error(w, "invalid result", 400); return }
			if err := os.WriteFile(output+".tmp", body, 0600); err != nil { http.Error(w, "cannot write result", 500); return }
			if err := os.Rename(output+".tmp", output); err != nil { http.Error(w, "cannot finalize result", 500); return }
			w.WriteHeader(http.StatusNoContent)
			return
		}
		if r.Method == http.MethodPost && strings.HasPrefix(route, "open/") {
			store.start(w, strings.TrimPrefix(route, "open/"))
			return
		}
		id, name, ok := strings.Cut(route, "/")
		if !ok { http.NotFound(w, r); return }
		store.mu.Lock()
		item, found := store.active[id]
		if found && (time.Now().After(item.expires) || (name == "close" && r.Method == http.MethodPost)) {
			delete(store.active, id)
			store.mu.Unlock()
			if name == "close" && r.Method == http.MethodPost { w.WriteHeader(http.StatusNoContent) } else { http.NotFound(w, r) }
			return
		}
		store.mu.Unlock()
		if !found || r.Method != http.MethodGet { http.NotFound(w, r); return }
		if name == "sanitized.epub" {
			store.writeArchive(w, item)
			return
		}
		res, allowed := item.resources[name]
		if !allowed || !validPath(name) { http.NotFound(w, r); return }
		w.Header().Set("Content-Type", res.media)
		w.Header().Set("Content-Security-Policy", chapterCSP)
		_, _ = w.Write(res.content)
	})
}

func (store *sessionStore) start(w http.ResponseWriter, fixture string) {
	switch fixture {
	case "m0", "inline", "scripted", "passive", "traversal":
	default: http.Error(w, "unknown fixture", http.StatusBadRequest); return
	}
	resources, err := readFixture(filepath.Join(store.dir, fixture+".epub"))
	if err != nil { http.Error(w, err.Error(), http.StatusUnprocessableEntity); return }
	var id [16]byte
	if _, err := rand.Read(id[:]); err != nil { http.Error(w, "session unavailable", 500); return }
	token := hex.EncodeToString(id[:])
	store.mu.Lock()
	for key, item := range store.active {
		if time.Now().After(item.expires) { delete(store.active, key) }
	}
	if len(store.active) >= 16 {
		store.mu.Unlock()
		http.Error(w, "too many sessions", http.StatusServiceUnavailable)
		return
	}
	store.active[token] = session{time.Now().Add(2*time.Minute), resources}
	store.mu.Unlock()
	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(map[string]string{"root": "/probe/"+token+"/"})
}

func validPath(name string) bool {
	if name == "" || strings.ContainsAny(name, "\\:%\x00") { return false }
	for _, part := range strings.Split(name, "/") {
		if part == "" || part == "." || part == ".." { return false }
	}
	return true
}

func readFixture(filename string) (map[string]resource, error) {
	info, err := os.Stat(filename)
	if err != nil { return nil, err }
	if info.Size() > 1<<20 { return nil, errors.New("fixture archive exceeds limit") }
	z, err := zip.OpenReader(filename)
	if err != nil { return nil, err }
	defer z.Close()
	if len(z.File) > 32 { return nil, errors.New("fixture entry count exceeds limit") }
	files := make(map[string][]byte)
	size := 0
	for _, f := range z.File {
		if !validPath(f.Name) || f.Mode()&os.ModeSymlink != 0 || files[f.Name] != nil { return nil, errors.New("invalid fixture entry") }
		if f.UncompressedSize64 > 1<<16 { return nil, errors.New("fixture entry exceeds limit") }
		r, err := f.Open()
		if err != nil { return nil, err }
		data, err := io.ReadAll(io.LimitReader(r, 1<<16+1))
		r.Close()
		size += len(data)
		if err != nil || len(data) > 1<<16 || size > 1<<20 { return nil, errors.New("cannot read bounded fixture") }
		files[f.Name] = data
	}
	const packagePath = "EPUB/book.opf"
	const containerPath = "META-INF/container.xml"
	if string(files["mimetype"]) != "application/epub+zip" { return nil, errors.New("wrong fixture media type") }
	// The original fixture has a fixed container path and package layout.
	if !bytes.Contains(files[containerPath], []byte(`full-path="EPUB/book.opf"`)) { return nil, errors.New("unexpected fixture container") }
	var opf struct {
		Items []struct { Href string `xml:"href,attr"`; Media string `xml:"media-type,attr"` } `xml:"manifest>item"`
	}
	if err := xml.Unmarshal(files[packagePath], &opf); err != nil { return nil, err }
	result := map[string]resource{
		containerPath: {files[containerPath], "application/xml"},
		packagePath: {files[packagePath], "application/oebps-package+xml"},
	}
	for _, item := range opf.Items {
		if !validPath(item.Href) { return nil, errors.New("invalid manifest href") }
		name := path.Join(path.Dir(packagePath), item.Href)
		data, exists := files[name]
		if !exists { return nil, fmt.Errorf("missing resource %q", name) }
		switch item.Media {
		case "application/xhtml+xml":
			data, err = sanitizeChapter(data)
			if err != nil { return nil, err }
		case "text/css":
			if strings.TrimSpace(string(data)) != "p { line-height: 1.5; }" { return nil, errors.New("CSS exceeds fixture allowlist") }
		default:
			return nil, errors.New("resource media type is outside fixture allowlist")
		}
		result[name] = resource{data, item.Media}
	}
	return result, nil
}

// sanitizeChapter accepts only the tags and attributes used by the synthetic fixtures.
func sanitizeChapter(data []byte) ([]byte, error) {
	decoder := xml.NewDecoder(bytes.NewReader(data))
	var result bytes.Buffer
	depth, dropped := 0, 0
	tags := map[string]bool{"html":true,"head":true,"title":true,"link":true,"body":true,"p":true,"em":true,"nav":true,"ol":true,"li":true,"a":true}
	for {
		token, err := decoder.Token()
		if err == io.EOF { break }
		if err != nil { return nil, err }
		switch element := token.(type) {
		case xml.StartElement:
			depth++
			if depth > 64 { return nil, errors.New("XHTML depth exceeded") }
			if dropped > 0 || !tags[element.Name.Local] { dropped++; continue }
			result.WriteString("<"+element.Name.Local)
			for _, attr := range element.Attr {
				name := attr.Name.Local
				value := attr.Value
				switch {
				case name == "id":
				case name == "href" && (value == "../book.css" || value == "text/chapter.xhtml#passage"):
				case name == "rel" && value == "stylesheet":
				case attr.Name.Space == "http://www.idpf.org/2007/ops" && name == "type" && value == "toc": name = "epub:type"
				default: continue
				}
				result.WriteString(" "+name+"=\"")
				if err := xml.EscapeText(&result, []byte(value)); err != nil { return nil, err }
				result.WriteString("\"")
			}
			if element.Name.Local == "html" { result.WriteString(` xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"`) }
			result.WriteByte('>')
		case xml.EndElement:
			depth--
			if dropped > 0 { dropped--; continue }
			result.WriteString("</"+element.Name.Local+">")
		case xml.CharData:
			if dropped == 0 { if err := xml.EscapeText(&result, element); err != nil { return nil, err } }
		}
	}
	return result.Bytes(), nil
}

func (store *sessionStore) writeArchive(w http.ResponseWriter, item session) {
	var payload bytes.Buffer
	writer := zip.NewWriter(&payload)
	first, err := writer.CreateHeader(&zip.FileHeader{Name:"mimetype", Method:zip.Store})
	if err == nil { _, err = io.WriteString(first, "application/epub+zip") }
	for name, res := range item.resources {
		if err != nil { break }
		var handle io.Writer
		handle, err = writer.Create(name)
		if err == nil { _, err = handle.Write(res.content) }
	}
	closeErr := writer.Close()
	if err != nil || closeErr != nil { http.Error(w, "cannot create fixture archive", 500); return }
	w.Header().Set("Content-Type", "application/epub+zip")
	_, _ = w.Write(payload.Bytes())
}
