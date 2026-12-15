# ADR 0007 — Offline runtime and publication isolation

**Status: Proposed.** Native isolation and process-attributed traffic measurements are pending.

## Evidence to attach

- Native CSP and sandbox observations and the production bridge scope check.
- Positive receiver control, process-attributed trace and packet capture.
- Offline isolation method and restart/position restoration result.

See the [measurement runbook](network-measurement.md) for the control and capture procedure.

Bundle the interface and dependencies locally. Use Wails assets for reader content and keep desktop bindings scoped to the trusted app shell. Treat every EPUB resource as untrusted. Apply a deterministic allowlist sanitizer to publication markup, styles and SVG, and give reader documents their own deny-by-default CSP. Permit only the internal assets the reader needs. Disallow publication scripts, top-level navigation, form submission and remote references. Keep app listeners as narrow as the engine allows and remove development debugging options from packaged builds.

Render publication content in sandboxed frames with scripts disabled. A Wails URL path alone provides no origin isolation. If CFI extraction needs same-origin DOM access, require independent evidence that EPUB content cannot execute scripts, navigate privileged frames, invoke the bridge or access host files on each runtime. A stock engine that needs both same-origin and script permissions for publication frames requires further hardening before adoption.

Test startup, import, rendering, reading position and annotation persistence in a packaged test build. In an online run capture DNS, TCP and UDP activity attributable to the app and its WebView process tree. Compare with an idle system baseline and use a controlled local receiver to confirm the observation setup detects test traffic. Exercise fixtures containing passive external references and verify both the local browser observations and process trace. Repeat under denied egress to verify usability. A deny-egress run alone cannot demonstrate the absence of attempted requests. Record and attribute unexplained requests before accepting the ADR. A future user-initiated update check is the sole application-level network exception.

- [Wails asset handler API](https://pkg.go.dev/github.com/wailsapp/wails/v3/pkg/application#AssetOptions)
- [WebView2 data privacy](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/data-privacy)
