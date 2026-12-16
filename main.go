package main

import (
	"context"
	"embed"
	"io/fs"
	"log"
	"net/http"
	"path/filepath"

	"github.com/wailsapp/wails/v3/pkg/application"
)

//go:embed all:frontend/dist
var frontend embed.FS

//go:embed frontend/public/libreshelf-logo.png
var appIcon []byte

const applicationID = "io.github.lucasrbordignon.libreshelf"

type DesktopService struct{ library *library }

func (*DesktopService) ProductName() string { return "libreshelf" }

func (s *DesktopService) Books(ctx context.Context) ([]LibraryBook, error) {
	return s.library.books(ctx)
}

func (s *DesktopService) ReadChapter(ctx context.Context, id string, index int) (ReadingChapter, error) {
	return s.library.chapter(ctx, id, index)
}

func (s *DesktopService) ImportEPUB(ctx context.Context) ([]LibraryBook, error) {
	path, err := application.Get().Dialog.OpenFile().AddFilter("EPUB", "*.epub").PromptForSingleSelection()
	if err != nil {
		return nil, err
	}
	if path != "" {
		if err := s.library.importBook(ctx, path); err != nil {
			return nil, err
		}
	}
	return s.library.books(ctx)
}

func main() {
	site, err := fs.Sub(frontend, "frontend/dist")
	if err != nil {
		log.Fatal(err)
	}
	dir, err := dataDirectory()
	if err != nil {
		log.Fatal(err)
	}
	library, err := openLibrary(dir)
	if err != nil {
		log.Fatal(err)
	}
	defer library.db.Close()
	app := application.New(application.Options{
		Name:     "libreshelf",
		Icon:     appIcon,
		Services: []application.Service{application.NewService(&DesktopService{library: library})},
		Windows:  application.WindowsOptions{WebviewUserDataPath: filepath.Join(dir, "webview2")},
		Assets: application.AssetOptions{
			Handler: application.AssetFileServerFS(site),
			Middleware: func(next http.Handler) http.Handler {
				return shellCSP(library.servePublication(next))
			},
		},
	})
	app.Window.NewWithOptions(application.WebviewWindowOptions{
		Title: "libreshelf", Width: 1160, Height: 780, URL: "/",
	})
	if err := app.Run(); err != nil {
		log.Fatal(err)
	}
}

func shellCSP(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Security-Policy", "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; style-src-elem 'self' 'unsafe-inline' blob:; font-src 'self' blob:; img-src 'self' data: blob:; connect-src 'self'; frame-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		next.ServeHTTP(w, r)
	})
}
