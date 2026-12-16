param(
    [Parameter(Mandatory)][string]$WailsVersion,
    [Parameter(Mandatory)][ValidatePattern('^[0-9a-f]{40}$')][string]$FoliateCommit,
    [switch]$OriginalFixtureOnly
)

$ErrorActionPreference = 'Stop'
$env:GOWORK = 'off'
$evidence = Join-Path $PSScriptRoot 'evidence'
New-Item -ItemType Directory -Force $evidence | Out-Null
$results = [ordered]@{
    'Toolchain' = 'NOT TESTED'
    'M0-022/023 SQLite and migration' = 'NOT TESTED'
    'M0-024 Fixture' = 'NOT TESTED'
    'M0-025 Asset unit assertions' = 'NOT TESTED'
    'M0-026–028 Native renderer' = 'NOT TESTED'
    'M0-029/030 Local network checks' = 'NOT TESTED — see local runbook'
}

function Invoke-Step([string]$Command, [string[]]$Arguments) {
    Write-Output ("> " + $Command + " " + ($Arguments -join ' '))
    & $Command @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$Command exited with code $LASTEXITCODE" }
}

function Record-Check([string]$Name, [scriptblock]$Action) {
    try {
        & $Action
        $results[$Name] = 'PASS'
    } catch {
        $results[$Name] = 'FAIL'
        Write-Output "$Name failed: $_"
    }
}

try {
    Record-Check 'Toolchain' {
        Invoke-Step go @('version')
        Invoke-Step node @('--version')
        Invoke-Step npm @('--version')
        Invoke-Step go @('install',"github.com/wailsapp/wails/v3/cmd/wails3@$WailsVersion")
        $goBin = go env GOBIN
        if (-not $goBin) { $goBin = Join-Path (go env GOPATH) 'bin' }
        $env:PATH = "$goBin$([IO.Path]::PathSeparator)$env:PATH"
        Invoke-Step wails3 @('version')
        Invoke-Step wails3 @('doctor')
    }
    Record-Check 'M0-022/023 SQLite and migration' {
        Push-Location (Join-Path $PSScriptRoot 'sqlite')
        try { Invoke-Step go @('test','-mod=mod','-count=1','-v','./...') }
        finally { Pop-Location }
    }
    Record-Check 'M0-024 Fixture' {
        if ($OriginalFixtureOnly) {
            $fixture = Join-Path $PSScriptRoot 'fixtures/m0.epub'
            $expected = 'A295B107A5A252D771EC5F349A8A8539905F2F4BC2C5C9571BD264A1FB3CB0E3'
            if ((Get-FileHash -LiteralPath $fixture -Algorithm SHA256).Hash -ne $expected) {
                throw 'Original fixture SHA-256 changed.'
            }
        } else {
            & (Join-Path $PSScriptRoot 'fixtures/New-Variants.ps1')
        }
    }
    Record-Check 'M0-025 Asset unit assertions' {
        Push-Location (Join-Path $PSScriptRoot 'native')
        try { Invoke-Step go @('test','-count=1','-v','assets.go','assets_test.go') }
        finally { Pop-Location }
    }
    if ($results['Toolchain'] -eq 'PASS' -and $results['M0-024 Fixture'] -eq 'PASS') {
        Record-Check 'M0-026–028 Native renderer' {
            Push-Location (Join-Path $PSScriptRoot 'native')
            try {
                $vendor = Join-Path (Get-Location) 'ui/vendor/foliate-js'
                if (-not (Test-Path -LiteralPath (Join-Path $vendor '.git'))) {
                    New-Item -ItemType Directory -Force (Split-Path -Parent $vendor) | Out-Null
                    Invoke-Step git @('clone','--no-checkout','https://github.com/johnfactotum/foliate-js.git',$vendor)
                }
                Invoke-Step git @('-C',$vendor,'checkout','--detach',$FoliateCommit)
                Invoke-Step git @('-C',$vendor,'submodule','update','--init','--recursive')
                $actualCommit = git -C $vendor rev-parse HEAD
                if ($LASTEXITCODE -ne 0 -or $actualCommit -ne $FoliateCommit) { throw 'Foliate commit verification failed' }
                Write-Output "Foliate commit: $actualCommit"
                Invoke-Step npm @('--prefix','ui','install')
                Invoke-Step npm @('--prefix','ui','list','epubjs','--depth=0')
                $env:VITE_ORIGINAL_FIXTURE_ONLY = $OriginalFixtureOnly.ToString().ToLowerInvariant()
                $fixtures = if ($OriginalFixtureOnly) { @('m0') } else { @('m0','scripted','passive','traversal') }
                Invoke-Step npm @('--prefix','ui','run','build')
                Invoke-Step go @('get',"github.com/wailsapp/wails/v3@$WailsVersion")
                Invoke-Step go @('mod','tidy')
                $binary = Join-Path (Get-Location) $(if ($IsWindows) { 'bin/spike.exe' } else { 'bin/spike' })
                New-Item -ItemType Directory -Force (Split-Path -Parent $binary) | Out-Null
                Invoke-Step go @('build','-o',$binary,'.')
                $passFailures = [System.Collections.Generic.List[string]]::new()
                foreach ($pass in 1, 2) {
                    $env:LIBRESHELF_SPIKE_RESULT = Join-Path $evidence ("native-" + [guid]::NewGuid() + ".json")
                    $stdout = Join-Path $evidence "native-$pass.stdout.log"
                    $stderr = Join-Path $evidence "native-$pass.stderr.log"
                    $start = @{ FilePath = $binary; PassThru = $true; RedirectStandardOutput = $stdout; RedirectStandardError = $stderr }
                    if ($IsWindows) { $start.WindowStyle = 'Hidden' }
                    if ($IsLinux -and -not $env:DISPLAY) {
                        $start.FilePath = 'xvfb-run'
                        $start.ArgumentList = @('-a', ('"' + $binary + '"'))
                    }
                    $process = Start-Process @start
                    try {
                        $deadline = [DateTime]::UtcNow.AddSeconds(45)
                        while (-not (Test-Path -LiteralPath $env:LIBRESHELF_SPIKE_RESULT) -and
                               -not $process.HasExited -and [DateTime]::UtcNow -lt $deadline) {
                            Start-Sleep -Milliseconds 300
                            $process.Refresh()
                        }
                        if (-not (Test-Path -LiteralPath $env:LIBRESHELF_SPIKE_RESULT)) {
                            throw "Native pass $pass produced no browser evidence. See the raw application logs."
                        }
                        $raw = Get-Content -LiteralPath $env:LIBRESHELF_SPIKE_RESULT -Raw
                        Write-Output $raw
                        $runs = $raw | ConvertFrom-Json
                        $checks = @($runs | ForEach-Object { $_.evidence -split "\r?\n" } |
                            Where-Object { $_ } | ForEach-Object { $_ | ConvertFrom-Json })
                        if ($pass -eq 2) {
                            $epub = $runs | Where-Object { $_.engine -eq 'epub.js' -and $_.fixture -eq 'm0' }
                            $anchors = $epub.evidence -split "\r?\n" | Where-Object { $_ } | ForEach-Object { $_ | ConvertFrom-Json }
                            $restored = $anchors | Where-Object {
                                $_.check -eq 'range CFI' -and $_.status -eq 'PASS' -and $_.detail.reusedSavedRange
                            }
                            if ($restored) { Write-Output 'PASS: restart reused the saved EPUB CFI.' }
                            else { $passFailures.Add('Restart did not reuse the saved EPUB CFI.') }
                        }
                        if (($checks | Where-Object status -eq FAIL) -or -not ($checks | Where-Object status -eq PASS)) {
                            throw "Native pass $pass reported failed or missing assertions."
                        }
                        foreach ($engine in 'epub.js','foliate-js') {
                            foreach ($fixture in $fixtures) {
                                $entry = $runs | Where-Object { $_.engine -eq $engine -and $_.fixture -eq $fixture }
                                $expected = if ($fixture -eq 'traversal') { 'unsafe archive rejected' } else {
                                    @('manifest boundary','TOC fragment','relative CSS','search crosses em','range CFI','revoked session')
                                    if ($fixture -ne 'm0') { 'sanitized publication DOM' }
                                }
                                $observed = @($entry.evidence -split "\r?\n" | Where-Object { $_ } |
                                    ForEach-Object { $_ | ConvertFrom-Json } | Where-Object status -eq PASS |
                                    Select-Object -ExpandProperty check)
                                foreach ($assertion in $expected) {
                                    if ($assertion -notin $observed) { throw "Missing $engine/$fixture assertion: $assertion" }
                                }
                            }
                        }
                    } catch {
                        $passFailures.Add($_.Exception.Message)
                    } finally {
                        if (-not $process.HasExited) { Stop-Process -Id $process.Id -ErrorAction SilentlyContinue }
                    }
                }
                if ($passFailures.Count -gt 0) { throw ($passFailures -join ' ') }
            } finally {
                Remove-Item Env:LIBRESHELF_SPIKE_RESULT -ErrorAction SilentlyContinue
                Remove-Item Env:VITE_ORIGINAL_FIXTURE_ONLY -ErrorAction SilentlyContinue
                Pop-Location
            }
        }
    } else {
        $results['M0-026–028 Native renderer'] = 'BLOCKED — toolchain or fixtures'
    }
} finally {
    $os = [Environment]::OSVersion.VersionString
    @('| OS | Check | Status |','|---|---|---|') +
        @($results.GetEnumerator() | ForEach-Object { "| $os | $($_.Key) | $($_.Value) |" }) |
        Set-Content (Join-Path $evidence 'summary.md')
    Get-Content (Join-Path $evidence 'summary.md')
}
if ($results.Values -contains 'FAIL') { exit 1 }
