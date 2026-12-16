param(
    [string]$MockupDirectory = (Join-Path $PSScriptRoot '../docs/design/mockups'),
    [string]$OutputPath = (Join-Path $PSScriptRoot '../docs/design/tokens.md')
)

$ErrorActionPreference = 'Stop'
if (-not (Test-Path -LiteralPath $MockupDirectory -PathType Container)) {
    throw "Mockup directory does not exist: $MockupDirectory"
}

$samplesPath = Join-Path $MockupDirectory 'samples.csv'
$samples = @(Import-Csv -LiteralPath $samplesPath)
if ($samples.Count -eq 0) { throw 'No sample coordinates were supplied.' }
Add-Type -AssemblyName System.Drawing
$rows = [System.Collections.Generic.List[string]]::new()
$seen = @{}
foreach ($sample in $samples) {
    if ($sample.Theme -notin 'Light', 'Dark', 'Sepia' -or
        $sample.Token -notmatch '^[a-z][a-z0-9-]+$' -or
        $sample.File -notmatch '^[\w .-]+\.(png|jpg|jpeg|bmp)$') {
        throw "Invalid sample row: $sample"
    }
    $key = "$($sample.Theme)/$($sample.Token)"
    if ($seen.ContainsKey($key)) { throw "Duplicate sample: $key" }
    $seen[$key] = $true
    if ($sample.X -notmatch '^\d+$' -or $sample.Y -notmatch '^\d+$') {
        throw "Invalid coordinates for $key"
    }
    $x = [int]$sample.X
    $y = [int]$sample.Y
    $image = [System.Drawing.Bitmap]::new((Join-Path $MockupDirectory $sample.File))
    try {
        if ($x -ge $image.Width -or $y -ge $image.Height) { throw "Sample outside image: $key" }
        $pixel = $image.GetPixel($x, $y)
        $hex = '#{0:X2}{1:X2}{2:X2}' -f $pixel.R, $pixel.G, $pixel.B
        if ($pixel.A -ne 255) { throw "Sample must be opaque: $key" }
        $rows.Add("| $($sample.Theme) | $($sample.Token) | ``$hex`` | $($sample.File) | $x, $y |")
    } finally {
        $image.Dispose()
    }
}
foreach ($theme in 'Light', 'Dark', 'Sepia') {
    if (-not ($samples | Where-Object Theme -eq $theme)) { throw "Missing theme: $theme" }
}

@('# Mockup color tokens', '', '| Theme | Token | RGB | Source | Pixel |', '|---|---|---|---|---|') + $rows.ToArray() |
    Set-Content -LiteralPath $OutputPath -Encoding utf8
