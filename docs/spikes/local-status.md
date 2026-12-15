# Local preparation status

- PASS — the original fixture copied into both repositories has SHA-256 `a295b107a5a252d771ec5f349a8a8539905f2f4bc2c5c9571bd264a1fb3cb0e3`, printed by `Get-FileHash -Algorithm SHA256`.
- PASS — PowerShell parsed `setup.ps1`, `Run-Spikes.ps1`, `New-Fixture.ps1` and `New-Variants.ps1` without AST diagnostics. Parsing did not execute these scripts.
- BLOCKED — Windows denied execution of the winget launcher while attempting the candidate Go installation. The locally found Node executable is v24.22.3 and the npm shim has no active installation.
- NOT TESTED — Go builds, dependency resolution, fixture variant generation, SQLite/Goose, both renderers, native asset delivery, WebView isolation, CI and local traffic captures.
- NOT TESTED — Foliate revision, Wails API compatibility, and renderer-to-renderer CFI equivalence. The native spike exposes no bindings, so the sanitized DOM assertions alone cannot establish production binding isolation.
- NOT TESTED — macOS and Ubuntu setup scripts.

ADR 0005 and ADR 0007 remain Proposed. The automated evidence contains per-check observations and distinguishes fixture sanitization from outbound traffic measurement.
