package main

import (
	"embed"
	"io/fs"
	"log"
	"os"
	"path/filepath"
	"runtime"

	"github.com/wailsapp/wails/v3/pkg/application"
)

//go:embed all:ui/dist
var assets embed.FS

func main() {
	site, err := fs.Sub(assets, "ui/dist")
	if err != nil {
		log.Fatal(err)
	}
	sessions := newSessions("../fixtures")
	var windows application.WindowsOptions
	if runtime.GOOS == "windows" {
		cache, err := os.UserCacheDir()
		if err != nil {
			log.Fatal(err)
		}
		windows.WebviewUserDataPath = filepath.Join(cache, "libreshelf-spike", "webview2")
	}
	app := application.New(application.Options{
		Name:    "libreshelf native spike",
		Windows: windows,
		Assets: application.AssetOptions{
			Handler:    application.AssetFileServerFS(site),
			Middleware: sessions.middleware,
		},
	})
	windowURL := "/"
	if os.Getenv("LIBRESHELF_SPIKE_RESULT") != "" {
		windowURL += "?auto=1"
	}
	app.Window.NewWithOptions(application.WebviewWindowOptions{
		Title: "libreshelf native spike", URL: windowURL, Width: 1000, Height: 760,
	})
	if err := app.Run(); err != nil {
		log.Fatal(err)
	}
}
