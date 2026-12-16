# Native spike runbook

The entire suite is NOT TESTED. Keep spike execution separate until the maintainer confirms toolchain and network access. Use the original fixture at `spikes/fixtures/m0.epub` with SHA-256 `a295b107a5a252d771ec5f349a8a8539905f2f4bc2c5c9571bd264a1fb3cb0e3`.

1. From the prepared `libreshelf-spike` worktree, confirm the branch. In a terminal with the verified toolchain, record versions and choose the upstream Foliate revision. The second command prints the full revision currently at upstream HEAD for review.

   ```powershell
   git branch --show-current
   git ls-remote https://github.com/johnfactotum/foliate-js.git HEAD
   go version
   node --version
   npm --version
   wails3 version
   wails3 doctor
   ```

2. Set the exact Wails version including its `v` prefix, and the reviewed full Foliate SHA. Run the harness from the repository root.

   ```powershell
   ./spikes/Run-Spikes.ps1 -WailsVersion $env:WAILS_VERSION -FoliateCommit $env:FOLIATE_COMMIT
   ```

3. For GitHub Actions, first create the repositories. Run the following from the primary `libreshelf` worktree. The workflow must exist on the default branch for manual dispatch. Copy only the manual workflow into that branch, keeping experimental code on the spike branch. Configure `origin` as described in the repository README and use your Git identity for the publication commit.

   ```powershell
   git switch main
   git restore --source=spike/m0-native -- .github/workflows/spike-native.yml
   git add .github/workflows/spike-native.yml
   git commit -m 'ci: register manual spike workflow'
   git push -u origin main
   git push -u origin spike/m0-native
   gh workflow run spike-native.yml --ref spike/m0-native -f go_version=$env:GO_VERSION -f node_version=$env:NODE_VERSION -f wails_version=$env:WAILS_VERSION -f foliate_commit=$env:FOLIATE_COMMIT
   gh run list --workflow spike-native.yml --branch spike/m0-native
   gh run watch $env:SPIKE_RUN_ID
   gh run download $env:SPIKE_RUN_ID --dir spikes/evidence/github
   ```

4. Review each renderer/fixture JSON record. Keep separate results for EPUB layout/search, stored range anchors, and the book script marker. Check the second native process for the same persisted range. If native WebView UI cannot run on a hosted runner, retain the raw failure and mark the assertions that did not execute NOT TESTED. Native bridge isolation needs an explicit platform-specific check because the spike exposes no production bindings.
5. Run the [network measurement](network-measurement.md) locally and attach the capture and receiver controls. Complete the [report template](report-template.md), then add observed evidence to ADR 0005 and ADR 0007 and review their status.
