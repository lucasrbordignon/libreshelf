param(
    [Parameter(Mandatory)]
    [ValidatePattern('^(0|[1-9][0-9]{0,2})\.(0|[1-9][0-9]{0,2})\.(0|[1-9][0-9]{0,4})$')]
    [string]$Version,

    [Parameter(Mandatory)]
    [string]$WixDirectory,

    [string]$Executable
)

$ErrorActionPreference = 'Stop'
$msiVersion = [version]$Version
if ($msiVersion.Major -gt 255 -or $msiVersion.Minor -gt 255 -or $msiVersion.Build -gt 65535) {
    throw "Version $Version exceeds Windows Installer's version limits."
}

$wix = (Resolve-Path -LiteralPath $WixDirectory).Path
if ($Executable) {
    $Executable = (Resolve-Path -LiteralPath $Executable).Path
}
$root = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$output = Join-Path $root "bin/windows-$Version-x64"
$icon = Join-Path $PSScriptRoot 'LibreShelf.ico'
$resource = Join-Path $root 'libreshelf_windows_amd64.syso'
$object = Join-Path $output 'LibreShelf.wixobj'
$installer = Join-Path $output "LibreShelf-$Version-x64.msi"
New-Item -ItemType Directory -Path $output -Force | Out-Null

if (!$Executable) {
    if (Test-Path -LiteralPath $resource) {
        throw "Move the existing generated resource out of the repository before packaging: $resource"
    }
    $Executable = Join-Path $output 'libreshelf.exe'
    $previousGoWork = $env:GOWORK
    $previousGoOS = $env:GOOS
    $previousGoArch = $env:GOARCH
    $env:GOWORK = 'off'
    $env:GOOS = 'windows'
    $env:GOARCH = 'amd64'
    Push-Location $root
    try {
        go run github.com/tc-hib/go-winres@v0.3.3 simply --arch amd64 --out libreshelf --icon $icon `
            --manifest gui --product-name LibreShelf --file-description 'LibreShelf EPUB reader' `
            --original-filename libreshelf.exe --product-version "$Version.0" --file-version "$Version.0"
        if ($LASTEXITCODE) { throw 'Failed to generate Windows executable resources.' }
        go build -trimpath '-ldflags=-H windowsgui' -o $Executable .
        if ($LASTEXITCODE) { throw 'Failed to build LibreShelf.' }
    } finally {
        $env:GOWORK = $previousGoWork
        $env:GOOS = $previousGoOS
        $env:GOARCH = $previousGoArch
        Pop-Location
        if (Test-Path -LiteralPath $resource) { Remove-Item -LiteralPath $resource }
    }
}

$fileInfo = [System.Diagnostics.FileVersionInfo]::GetVersionInfo($Executable)
if ($fileInfo.ProductName -ne 'LibreShelf' -or $fileInfo.ProductVersion -ne "$Version.0") {
    throw "The executable must have ProductName LibreShelf and ProductVersion $Version.0."
}

# Keep the product code identical when rebuilding the same installer version.
$versionId = '{0:X4}{1:X4}{2:X4}' -f $msiVersion.Major, $msiVersion.Minor, $msiVersion.Build
$productCode = "181AD4C9-C698-4B39-B694-$versionId"
$license = Join-Path $root 'LICENSE'
$notice = Join-Path $root 'NOTICE'
& (Join-Path $wix 'candle.exe') -nologo -arch x64 "-dAppFile=$Executable" "-dLicenseFile=$license" `
    "-dNoticeFile=$notice" "-dIconFile=$icon" "-dProductCode=$productCode" "-dProductVersion=$Version" `
    -out $object (Join-Path $PSScriptRoot 'LibreShelf.wxs') | Out-Host
if ($LASTEXITCODE) { throw 'Failed to compile the WiX installer.' }
& (Join-Path $wix 'light.exe') -nologo -out $installer $object | Out-Host
if ($LASTEXITCODE) { throw 'Failed to link the WiX installer.' }

Get-Item -LiteralPath $installer
