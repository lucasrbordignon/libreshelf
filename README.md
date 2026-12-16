# LibreShelf

A local desktop EPUB reader for Windows, macOS and Linux. Import EPUB files into your library, browse the table of contents, adjust reading appearance, and resume where you left off.

LibreShelf is available under the [Apache-2.0 license](LICENSE). The app stores its library locally. See the [privacy policy](PRIVACY.md) for details.

## Windows installer

See [GitHub Releases](https://github.com/lucasrbordignon/libreshelf/releases) for published builds. To uninstall the Windows package, open **Settings → Apps → Installed apps** and choose **Uninstall** for LibreShelf. The local library is stored separately under `%LOCALAPPDATA%\libreshelf`.

The Windows preview includes an unsigned x64 MSI and a SHA-256 checksum. A local build requires Go, Node.js 24 or later, PowerShell, and WiX 3.14.1 binaries:

```powershell
npm --prefix frontend ci
npm --prefix frontend run build
./build/windows/package.ps1 -Version 0.1.4 -WixDirectory C:\path\to\wix
```

Use a higher MSI version for each release. The shared `go.work` lives in the parent workspace. Set `GOWORK=off` when checking standalone builds.

## Code signing policy

Windows release candidates are currently unsigned. The project plans to apply for free code signing from [SignPath.io](https://about.signpath.io/) with a certificate provided by [SignPath Foundation](https://signpath.org/).

- Committer, reviewer and signing approver: [Lucas Rodrigues Bordignon](https://github.com/lucasrbordignon).
- The maintainer reviews outside contributions and approves each release signing request. Team members with repository and signing access must enable multi-factor authentication on both services.
- See the [privacy policy](PRIVACY.md) for how LibreShelf handles data.
