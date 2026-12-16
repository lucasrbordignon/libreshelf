# Native spike report

- Commit `[spike SHA]`
- Actions run `[URL]`
- Pinned epub.js `0.3.93`
- Verified Foliate commit `[full SHA from git rev-parse HEAD]`

| Check | windows-latest | macos-latest | ubuntu-24.04 | Logs and evidence |
|---|---|---|---|---|
| Runtime versions and doctor | NOT TESTED | NOT TESTED | NOT TESTED | |
| GTK4 / WebKitGTK | N/A | N/A | NOT TESTED | |
| M0-022 FTS5 accent and prefix | NOT TESTED | NOT TESTED | NOT TESTED | |
| M0-023 Goose initial, reopen, rollback | NOT TESTED | NOT TESTED | NOT TESTED | |
| M0-024 original hash and generated fixture logs | NOT TESTED | NOT TESTED | NOT TESTED | |
| M0-025 route scope, cache and revocation | NOT TESTED | NOT TESTED | NOT TESTED | |
| M0-026 TOC, CSS and search per engine | NOT TESTED | NOT TESTED | NOT TESTED | |
| M0-027 range CFI after restart, resize and typography per engine | NOT TESTED | NOT TESTED | NOT TESTED | |
| M0-028 script marker and binding isolation | NOT TESTED | NOT TESTED | NOT TESTED | |
| M0-029/030 network and offline | NOT TESTED | NOT TESTED | NOT TESTED | Local receiver and capture required |

For each PASS quote the assertion output and identify its raw artifact. Use FAIL for an executed unsuccessful assertion and BLOCKED when a prerequisite prevented execution. DNS failures or a missing receiver control provide no network conclusion. A sanitized DOM check covers the fixture sanitizer. It does not independently validate the WebView bridge.
