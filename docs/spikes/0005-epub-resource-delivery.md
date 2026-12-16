# ADR 0005 — EPUB resource delivery

**Status: Proposed.** Native validation is required for acceptance.

## Evidence to attach

- Native runner, WebView version and spike commit.
- Engine versions, fixture hash, asset status and header logs.
- Range CFI, selected text and results after restart, resize and typography change.
- Measured resource use and outcome of sanitized archive fallback.

Use Wails v3 asset middleware with in-process, on-demand publication resources. Start with the epub.js custom request adapter. The app opens each book through a narrow Go binding that issues a short-lived reader session. The asset handler resolves package and chapter paths through the publication manifest, applies size and media-type restrictions, and serves sanitized chapter content. Close revokes the session. Use `no-store` for session resources. A bounded ArrayBuffer containing a sanitized publication is the fallback if resource delivery is incompatible with an otherwise supported WebView.

App-ready evidence requires the same fixture to open in WebView2, WKWebView and WebKitGTK. Verify TOC fragments, relative CSS and chapter requests, closing a session, and refusal to serve paths outside the publication model. Record range CFI round trips across restart, resizing and typography changes. Exercise cross-inline text search and capture the memory impact of the data path. Evaluate both engines with the security requirements of ADR 0007. Record pinned revisions, upstream maintenance evidence and any downstream patches before accepting the ADR.

[Wails asset handler API](https://pkg.go.dev/github.com/wailsapp/wails/v3/pkg/application#AssetOptions)
