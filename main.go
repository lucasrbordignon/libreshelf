package main

import (
	"embed"
	"io/fs"
	"log"
	"net/http"

	"github.com/wailsapp/wails/v3/pkg/application"
)

//go:embed all:frontend/dist
var frontend embed.FS

const applicationID = "io.github.lucasrbordignon.libreshelf"

type DesktopService struct{}

func (*DesktopService) ProductName() string { return "libreshelf" }

func main() {
	site, err := fs.Sub(frontend, "frontend/dist")
	if err != nil { log.Fatal(err) }
	app := application.New(application.Options{
		Name: "libreshelf",
		Services: []application.Service{application.NewService(&DesktopService{})},
		Assets: application.AssetOptions{
			Handler: application.AssetFileServerFS(site),
			Middleware: shellCSP,
		},
	})
	app.Window.NewWithOptions(application.WebviewWindowOptions{
		Title: "libreshelf", Width: 1160, Height: 780, URL: "/",
	})
	if err := app.Run(); err != nil { log.Fatal(err) }
}

func shellCSP(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Security-Policy", "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		next.ServeHTTP(w, r)
	})
}
