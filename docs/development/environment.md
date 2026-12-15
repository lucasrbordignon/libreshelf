# Windows environment

The original Node shim had no active version. The session PATH was changed to prefer the existing Codex runtime Node executable. It contains no npm.

| Command | Recorded output | Status |
|---|---|---|
| `where.exe go` | No files found for the given patterns | BLOCKED |
| `go version` | The term 'go' is not recognized as a name of a cmdlet, function, script file, or executable program. | BLOCKED |
| `where.exe node` | `C:\Users\lucas\AppData\Local\Author Software\nvm\.nodejs\node.exe` and `C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt\dependencies\node\bin\node.exe` | PASS |
| `node --version` | Initially `No active Node.js version is configured. Run nvm install <version> then nvm use <version>.` After session PATH change, `v24.22.3`. | PASS for existing Node 24 |
| `where.exe npm` | `C:\Users\lucas\AppData\Local\Author Software\nvm\.nodejs\npm.exe` | PASS |
| `npm --version` | `No active Node.js version is configured. Run nvm install <version> then nvm use <version>.` | BLOCKED |
| `where.exe git` | `C:\Program Files\Git\cmd\git.exe` and the Codex runtime Git executable | PASS |
| `git --version` | `git version 2.56.1.windows.1` | PASS |
| `where.exe task` | No files found for the given patterns | BLOCKED |
| WebView2 registry version | `pv    REG_SZ    158.0.4370.61` | PASS for runtime presence |
| `winget install --id GoLang.Go --exact --version 1.27.5` | Failed to start `C:\Users\lucas\AppData\Local\Microsoft\WindowsApps\winget.exe`. Windows reported `Não é possível o acesso ao arquivo pelo sistema.` | BLOCKED |
| golangci-lint and govulncheck installs | Deferred after winget failed and Go was unavailable | NOT TESTED |

## Wails verification transcript

```text
> wails3 version
The term 'wails3' is not recognized as a name of a cmdlet, function, script file, or executable program.
> wails3 doctor
The term 'wails3' is not recognized as a name of a cmdlet, function, script file, or executable program.
```

No tools were installed. The macOS and Ubuntu setup scripts were written and are NOT TESTED. No NSIS installation is needed.

## Resume from an interactive Windows terminal

```powershell
winget install --id GoLang.Go --exact --version 1.27.5
winget install --id Task.Task --exact
# Run only if Git is missing.
winget install --id Git.Git --exact
# In a new terminal, activate an existing installation that includes npm.
nvm list
nvm use <installed-node-version>
go version
node --version
npm --version
go install github.com/wailsapp/wails/v3/cmd/wails3@v3.1.0
go install github.com/golangci/golangci-lint/v2/cmd/golangci-lint@latest
go install golang.org/x/vuln/cmd/govulncheck@latest
$env:Path = "$(go env GOPATH)\bin;$env:Path"
wails3 version
wails3 doctor
```

If no existing Node installation has npm, choose a supported Node distribution after confirming the desired version. Node 24 was verified only as an executable here. Go 1.27.5, Node 26 and Wails v3.1.0 remain candidates. Go module directives describe a source language floor.
