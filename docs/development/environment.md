# Windows environment

## Node 24 and 26 frontend review

### Original mockup proposal and lockfile follow-up

| Check | Status | Observation |
|---|---|---|
| Mockup interactions | PASS | Chrome automation verified the three themes, search, library and reader navigation, contents toggle, text sizing, focus restoration and the 390 px layout. |
| Screenshot samples | PASS | The extraction script returned 21 exact RGB samples across Light, derived Dark and Sepia. |
| Theme contrast | PASS | The CSS token check passed all 36 role-specific AA checks. Standalone browser mockup coverage and token contrast are distinct from desktop accessibility testing. |
| npm and package lock | BLOCKED | `curl.exe -I --max-time 8` could not resolve either `registry.npmjs.org` or `nodejs.org`. The only npm on PATH was the inactive nvm shim and the checkout lacks a lockfile. |
| Project typecheck, Vitest and Wails build | NOT TESTED | No project installation was available. |

### Local formatting and lint verification

The bundled Node executable ran existing local copies of Prettier 3.8.1 and ESLint 9.39.2 directly. Prettier initially reported style differences in `App.tsx`, `App.test.tsx` and `styles.css`. After formatting those files, Prettier passed across `frontend/`. ESLint applied the project configuration using locally available copies of its dependencies and reported six files with zero diagnostics. These are standalone checks. The project's resolved dependency graph, typecheck, Vitest and Wails build still require the original lockfile and project installation.

The contributor default remains Node 24 in `.nvmrc`. The frontend engine and Windows setup accept Node 24 or newer. Native CI covers Node 24 and 26 on each runner OS.

The maintainer reported running installation, typecheck, lint and tests with Node `v26.13.1` and npm `11.20.0`. The message contained placeholders for the command outputs, so this run has no terminal results to verify. No npm command was executed in this session.

| Check | Status | Observation |
|---|---|---|
| Package lock and exact dependency pins | NOT TESTED | No `frontend/package-lock.json` was visible in this checkout or elsewhere in the workspace. Git did not list a tracked lockfile or an ignore rule for the expected path. Existing manifest ranges remain pending review against the actual resolutions. |
| Direct dependency usage | PASS | Static review found uses in application imports, CSS, tests, build configuration or development scripts for every listed direct dependency. |
| Install, typecheck, lint and tests | NOT TESTED | Maintainer execution was reported. Command outputs were not provided, and this session did not rerun npm. |
| Actual mockup colors and contrast | NOT TESTED | No mockup directory or source images were visible. Theme values were left unchanged. |

## Frontend follow-up

Node 24 remains the baseline. No alternate baseline or user executable path was supplied. I prepended the directory of the working bundled executable discovered through `where.exe node`. The refreshed session then reported:

```text
> where.exe node
C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt\dependencies\node\bin\node.exe
C:\Users\lucas\AppData\Local\Author Software\nvm\.nodejs\node.exe
> node --version
v24.22.3
> where.exe npm
C:\Users\lucas\AppData\Local\Author Software\nvm\.nodejs\npm.exe
```

The working Node directory has no npm executable. The only discovered npm was the previously failing nvm shim. The package registry probe returned `curl: (6) Could not resolve host: registry.npmjs.org`.

| Check | Status | Observation |
|---|---|---|
| Node 24 and PATH | PASS | The bundled Node printed `v24.22.3` after its directory was prepended. |
| `npm install`, lockfile, `npm ci`, typecheck, lint, Vitest, Wails build | NOT TESTED | This follow-up had no working npm or registry resolution. Previous attempts are recorded below. |
| `go test -race` | NOT TESTED | `Get-Command gcc -All` found no C compiler. The Linux CI race step remains configured. |
| Real mockup sampling | NOT TESTED | The extraction script reported the missing `docs/design/mockups` directory. |
| Provisional CSS contrast | PASS | All 15 tested pairs met their thresholds after the Light sidebar border adjustment. See [tokens.md](../design/tokens.md). |

Windows setup validates its explicit `-NodeBin` and uses the npm executable in that directory. It stops with a diagnostic if the directory contains only Node. The PowerShell parser reported no syntax errors. The Light sidebar border changed from `#899089` to `#838b83`, raising the measured border-to-surface ratio from 2.87:1 to 3.07:1. Dark is labeled derived and remains provisional.

## Refreshed PATH verification

This run rebuilt the session PATH from the Windows machine and user values, with the inherited session entries retained. The project uses Node 24 LTS, as confirmed earlier. The latest request included placeholders for the tool output and Node choice, so the results below come from this session.

```text
> go version
Get-Command: C:\Program Files\Go\bin\go.exe
go version go1.27.5 windows/amd64
Exit: 0
> task --version
Get-Command: C:\Users\lucas\go\bin\task.exe
3.55.0
Exit: 0
> wails3 version
Get-Command: C:\Users\lucas\go\bin\wails3.exe
v3.1.0
Exit: 0
> wails3 doctor
Get-Command: C:\Users\lucas\go\bin\wails3.exe
Wails v3.1.0 › Wails Doctor
# System
┌─────────────────────────────────────────┐
| Name              | Windows 10 Pro      |
| Version           | 2009 (Build: 26300) |
| ID                | 26H2                |
| Branding          | Windows 11 Pro      |
| Platform          | windows             |
| Architecture      | amd64               |
| Go WebView2Loader | true                |
| WebView2 Version  | 158.0.4370.61       |
└─────────────────────────────────────────┘
# Build Environment
┌──────────────────────────────────────────────────────────────────┐
| Wails CLI      | v3.1.0                                          |
| Go Version     | go1.27.5                                        |
| -buildmode     | exe                                             |
| -compiler      | gc                                              |
| CGO_ENABLED    | 0                                               |
| DefaultGODEBUG | tracebacklabels=0,x509sslcertoverrideplatform=0 |
| GOAMD64        | v1                                              |
| GOARCH         | amd64                                           |
| GOOS           | windows                                         |
└──────────────────────────────────────────────────────────────────┘
# Dependencies
┌──────────────────────────────────────────────────────────────────────────────────────────────────────────────────┐
| *Android SDK               | Not found. Set ANDROID_HOME (install via Android Studio or the command-line tools). |
| MSIX Packaging Tool        | Not Installed                                                                       |
| MakeAppx.exe (Windows SDK) | Not Installed                                                                       |
| NSIS                       | Not Installed                                                                       |
| SignTool.exe (Windows SDK) | Not Installed                                                                       |
| npm                        |                                                                                     |
| docker                     | *Docker version 29.9.3, build 5457199 (daemon not running)                          |
|                                                                                                                  |
└──────────────────────────────────────────── * - Optional Dependency ─────────────────────────────────────────────┘
# Signing
┌────────────────────────────────────────┐
| macOS Signing   | Not configured       |
| Windows Signing | Not configured       |
| Linux Signing   | Not configured (GPG) |
└────────────────────────────────────────┘
# Checking for issues
 SUCCESS  No issues found
# Diagnosis
 WARNING  There are some items above that need addressing!
Need documentation? Run: wails3 docs
 ♥   If Wails is useful to you or your company, please consider sponsoring the project: wails3 sponsor
Exit: 0
```

The doctor exited 0. The diagnostic warning and unavailable packaging/signing tools are shown above. `Get-Command` resolved Node and npm to the nvm shims. Both version commands reported that no active Node version was configured. `nvm list` returned `No versions installed.` and reported access denials for session activation. No alternate npm executable appeared in `Get-Command npm -All`. A Node distribution lookup returned `curl: (6) Could not resolve host: nodejs.org`.

| Check | Status | Result |
|---|---|---|
| Go, Task, and Wails version checks | PASS | All three exited 0. |
| Wails Doctor | PASS | Exited 0 with the warning shown in the transcript. |
| `go vet ./...` | PASS | Exit 0. |
| `go test -race ./...` | NOT TESTED | Go refused to start the tests with `-race requires cgo; enable cgo by setting CGO_ENABLED=1`. Doctor reported `CGO_ENABLED=0` and `Get-Command gcc,clang` found no compiler. |
| `go test ./...` | PASS | `ok github.com/lucasrbordignon/go-epub 1.544s`. |
| `go test -run '^$' -fuzz '^FuzzOpen$' -fuzztime=30s` | PASS | Exit 0. Go reported 8,127 executions and seven new interesting inputs. The package completed in 32.617s. |
| `npm install` | FAIL | npm shim returned `Node.js v>=24.0.0 <25 is not installed or cannot be found.` No lockfile was generated. |
| `npm ci`, typecheck, lint, Vitest | NOT TESTED | npm installation did not reach the package manager. |
| `wails3 build` | FAIL | Wails started `npm --prefix frontend run build`. The npm shim reported `Node.js v24.x.x is not installed or cannot be found.` and the build exited 1. |
| Mockup extraction script | PASS | A synthetic three-pixel PNG returned the expected `#FFFFFF`, `#000000`, and `#F0DCBE` values. |
| Actual mockup colors | NOT TESTED | Both workspace and app-relative `docs/design/mockups/` paths were missing. See [tokens.md](../design/tokens.md). |

## Node 24 baseline and verification on December 15, 2026

Node 24 LTS is the project baseline. The root `.nvmrc`, the frontend engine range, native CI and the Windows setup script use this baseline. The existing bundled executable returned `v24.22.3` by absolute path. The npm shim did not have access to a compatible installation. No exact Go or Wails version was selected from this session.

The Windows shell did not resolve Go, Task or Wails. Checking the machine and user PATH and common installation directories did not expose those binaries. WSL returned `Wsl/E_ACCESSDENIED`. Download checks with `curl.exe -I --max-time 8` returned `curl: (6) Could not resolve host: go.dev` and `curl: (6) Could not resolve host: nodejs.org`.

### Actual command output

The shell attempted `go version`, `node --version`, `npm --version`, `task --version`, `wails3 version` and `wails3 doctor` in that order.

```text
go:
Line |
  16 |  go version
     |  ~~
     | The term 'go' is not recognized as a name of a cmdlet, function, script file, or executable program.
Check the spelling of the name, or if a path was included, verify that the path is correct and try again.
No active Node.js version is configured. Run `nvm install <version>` then `nvm use <version>`.
No active Node.js version is configured. Run `nvm install <version>` then `nvm use <version>`.
task:
Line |
  19 |  task --version
     |  ~~~~
     | The term 'task' is not recognized as a name of a cmdlet, function, script file, or executable program.
Check the spelling of the name, or if a path was included, verify that the path is correct and try again.
wails3:
Line |
  20 |  wails3 version
     |  ~~~~~~
     | The term 'wails3' is not recognized as a name of a cmdlet, function, script file, or executable program.
Check the spelling of the name, or if a path was included, verify that the path is correct and try again.
wails3:
Line |
  21 |  wails3 doctor
     |  ~~~~~~
     | The term 'wails3' is not recognized as a name of a cmdlet, function, script file, or executable program.
Check the spelling of the name, or if a path was included, verify that the path is correct and try again.
```

### Verification results

| Repository | Check | Result | Observation |
|---|---|---|---|
| Workspace | Node 24 executable | PASS | Bundled executable printed `v24.22.3`. |
| Workspace | Setup PowerShell syntax | PASS | PowerShell AST parser reported no errors. |
| Workspace | Product naming in tracked files | PASS | A case-insensitive whole-word Git search reported no matches for the retired product name in either product repository or the local spike records. |
| go-epub | `go vet ./...` | NOT TESTED | Shell could not find Go. |
| go-epub | `go test ./... -race` | NOT TESTED | Shell could not find Go. No CGO error was observed. |
| go-epub | `go test -run xxx -fuzz '^FuzzOpen$' -fuzztime=30s` | NOT TESTED | Shell could not find Go. `FuzzOpen` was the only target found. |
| libreshelf | `npm ci` | NOT TESTED | The npm shim exited 1 before npm ran. The frontend also has no `package-lock.json`; generate it once npm and the registry are reachable. |
| libreshelf | `npm run typecheck`, `npm run lint`, `npm test` | NOT TESTED | The shim reported `Node.js v>=24.0.0 <25 is not installed or cannot be found.` and exited 1 for each command. |
| libreshelf | `wails3 build` | NOT TESTED | Shell could not find Wails. |
| libreshelf | Mockup color sampling | NOT TESTED | No matching mockup files were available. Theme CSS still has provisional colors. |

### Changes made

- Aligned contributor tooling and CI on Node 24 LTS. A configuration check confirmed that `.nvmrc`, the npm engine range and the CI version-file reference agree.
- Added a standalone frontend typecheck script and reused it in the build.
- Production code was left unchanged because no compiler or test runner reached it.

## Earlier Windows preflight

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

If no existing Node installation has npm, activate a Node 24 LTS distribution that includes npm. Go 1.27.5 and Wails v3.1.0 were historical candidates. Go module directives describe a source language floor.
