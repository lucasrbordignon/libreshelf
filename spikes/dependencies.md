# Spike dependency inputs

- epub.js candidate release `0.3.93` is exact in the spike package manifest. The harness records npm's installed version.
- Foliate requires a full 40-character commit SHA selected after reviewing the upstream tree. No commit has been verified under the local-only restriction. The harness refuses a floating branch or omitted revision and verifies checkout against the supplied SHA. Repo push and dispatch instructions record the SHA along with logs.
- Application Go, Node and Wails versions are supplied by the caller after executable verification.
- The SQLite module contains exact dependency versions. Its dependency sums will be generated and reviewed when module access is available.
