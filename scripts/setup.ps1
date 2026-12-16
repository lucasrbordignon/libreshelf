param(
    [string]$GoVersion,
    [string]$WailsVersion,
    [string]$NodeBin
)

$ErrorActionPreference = 'Stop'

function Invoke-Checked([string]$Program, [string[]]$Arguments) {
    Write-Output ('> ' + $Program + ' ' + ($Arguments -join ' '))
    & $Program @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$Program exited with code $LASTEXITCODE" }
}

function Add-SessionPath([string]$Directory) {
    if (Test-Path -LiteralPath $Directory) {
        $env:Path = "$Directory;$env:Path"
    }
}

if ($NodeBin) {
    $NodeBin = (Resolve-Path -LiteralPath $NodeBin).Path
    if (-not (Test-Path -LiteralPath (Join-Path $NodeBin 'node.exe') -PathType Leaf)) {
        throw "No node.exe in -NodeBin: $NodeBin"
    }
    $npmInNodeBin = @('npm.cmd', 'npm.exe') | ForEach-Object { Join-Path $NodeBin $_ } |
        Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } | Select-Object -First 1
    if (-not $npmInNodeBin) {
        throw "No npm.cmd or npm.exe alongside node.exe in -NodeBin: $NodeBin"
    }
    Add-SessionPath $NodeBin
}
elseif (Test-Path -LiteralPath "$env:ProgramFiles\nodejs\node.exe") {
    Add-SessionPath "$env:ProgramFiles\nodejs"
}

$nodeRange = (Get-Content -LiteralPath (Join-Path $PSScriptRoot '../frontend/package.json') -Raw | ConvertFrom-Json).engines.node
if ($nodeRange -notmatch '^>=(\d+)$') { throw "Unsupported Node engine constraint: $nodeRange" }
$minimumNodeMajor = [int]$Matches[1]
$nodeVersion = if (Get-Command node -ErrorAction SilentlyContinue) { node --version }
if ($nodeVersion -notmatch '^v(\d+)\.' -or [int]$Matches[1] -lt $minimumNodeMajor) {
    throw "Activate Node $minimumNodeMajor or newer with npm, or pass -NodeBin pointing to its bin directory. Reported: $nodeVersion"
}

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    Invoke-Checked winget @('install','--id','Git.Git','--exact')
    Add-SessionPath "$env:ProgramFiles\Git\cmd"
}
if (-not (Get-Command go -ErrorAction SilentlyContinue)) {
    if (-not $GoVersion) { throw 'Supply -GoVersion to install the selected Go candidate.' }
    Invoke-Checked winget @('install','--id','GoLang.Go','--exact','--version',$GoVersion)
    Add-SessionPath "$env:ProgramFiles\Go\bin"
}
if (-not (Get-Command task -ErrorAction SilentlyContinue)) {
    Invoke-Checked winget @('install','--id','Task.Task','--exact')
}
Invoke-Checked git @('--version')
Invoke-Checked go @('version')
Invoke-Checked node @('--version')
if ($NodeBin) { Invoke-Checked $npmInNodeBin @('--version') }
else { Invoke-Checked npm @('--version') }
foreach ($tool in 'git','go','node','npm') { Invoke-Checked where.exe @($tool) }

$goBin = go env GOBIN
if ($LASTEXITCODE -ne 0) { throw 'go env GOBIN failed' }
if (-not $goBin) { $goBin = Join-Path (go env GOPATH) 'bin' }
foreach ($name in 'wails3','golangci-lint','govulncheck') {
    if ((Get-Command $name -ErrorAction SilentlyContinue) -or
        (Test-Path -LiteralPath (Join-Path $goBin "$name.exe"))) { continue }
    switch ($name) {
        'wails3' {
            if (-not $WailsVersion) { throw 'Supply -WailsVersion to install the selected Wails candidate.' }
            Invoke-Checked go @('install',"github.com/wailsapp/wails/v3/cmd/wails3@$WailsVersion")
        }
        'golangci-lint' { Invoke-Checked go @('install','github.com/golangci/golangci-lint/v2/cmd/golangci-lint@latest') }
        'govulncheck' { Invoke-Checked go @('install','golang.org/x/vuln/cmd/govulncheck@latest') }
    }
}
Add-SessionPath $goBin
Invoke-Checked where.exe @('wails3')
Invoke-Checked wails3 @('version')
Invoke-Checked wails3 @('doctor')
