# Desktop development

The shell uses the identifier `io.github.lucasrbordignon.libreshelf`. Native release metadata still needs verification with the selected Wails packaging tools.

After checking `go version`, `node --version` and `wails3 version`, resolve the matching Wails Go module from the application root:

```powershell
go get "github.com/wailsapp/wails/v3@YOUR_VERIFIED_VERSION"
task setup
task build
task test
task dev
```

The shell is currently NOT TESTED. Generate and review the npm lockfile and Go dependency sums after dependency access is available. Run `task format` before enabling strict formatting checks. The three palettes use temporary readable colors pending the mockup source and measured AA contrast. Fonts are declared as bundled npm assets, with redistribution notices to be verified at packaging.
