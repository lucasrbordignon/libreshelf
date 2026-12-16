# Local preparation status

## Follow-up on Windows

The original fixture passed relative CSS and inline phrase search with epub.js and Foliate in WebView2 after setting a writable profile directory. On a second process launch with the same profile, epub.js also resolved the saved CFI. The search result CFI was checked against the exact phrase spanning the inline emphasis.

The follow-up used Windows 11 build 26300, WebView2 `159.0.4402.55`, Wails `v3.1.0` and Go `1.27.5`. The same changes still need a native run on macOS and Ubuntu.

## GitHub Actions validation

The [desktop build and test matrix](https://github.com/lucasrbordignon/libreshelf/actions/runs/49809246072) passed on Windows, macOS and Ubuntu 24.04 with Node 24 and 26. The [go-epub CI](https://github.com/lucasrbordignon/go-epub/actions/runs/49809242545) passed.

In the [original EPUB smoke test](https://github.com/lucasrbordignon/libreshelf/actions/runs/49809476920), the toolchain, SQLite migration and rollback, original fixture verification and asset unit assertions passed on all three runners.

| Native check | Windows and macOS | Ubuntu 24.04 |
|---|---|---|
| Table of contents fragment | Passed with both renderers | No browser evidence |
| Relative stylesheet | Failed with both renderers | No browser evidence |
| Phrase spanning inline emphasis | Passed with Foliate. Failed with epub.js | No browser evidence |
| CFI after resize and typography changes | Passed with both renderers | No browser evidence |

WebKitGTK stopped on Ubuntu after `bwrap` failed to set up its UID map. A [second run](https://github.com/lucasrbordignon/libreshelf/actions/runs/49810411355) confirmed that epub.js restored the saved CFI after restarting on Windows and macOS. The overall renderer checks still failed. Native binding isolation and network measurements remain unverified.

## Initial preparation

- PASS — the original fixture copied into both repositories has SHA-256 `a295b107a5a252d771ec5f349a8a8539905f2f4bc2c5c9571bd264a1fb3cb0e3`, printed by `Get-FileHash -Algorithm SHA256`.
- PASS — PowerShell parsed `setup.ps1`, `Run-Spikes.ps1`, `New-Fixture.ps1` and `New-Variants.ps1` without AST diagnostics. Parsing did not execute these scripts.
- BLOCKED — Windows denied execution of the winget launcher while attempting the candidate Go installation. The locally found Node executable is v24.22.3 and the npm shim has no active installation.
- NOT TESTED — Go builds, dependency resolution, fixture variant generation, SQLite/Goose, both renderers, native asset delivery, WebView isolation, CI and local traffic captures.
- NOT TESTED — Foliate revision, Wails API compatibility, and renderer-to-renderer CFI equivalence. The native spike exposes no bindings, so the sanitized DOM assertions alone cannot establish production binding isolation.
- NOT TESTED — macOS and Ubuntu setup scripts.

ADR 0005 and ADR 0007 remain Proposed. The automated evidence contains per-check observations and distinguishes fixture sanitization from outbound traffic measurement.
