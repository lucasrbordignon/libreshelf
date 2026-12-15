$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
$source = Join-Path $PSScriptRoot 'm0.epub'
$expected = 'A295B107A5A252D771EC5F349A8A8539905F2F4BC2C5C9571BD264A1FB3CB0E3'
if ((Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash -ne $expected) {
    throw 'Original fixture SHA-256 changed.'
}
$variants = [ordered]@{
    inline = ''
    scripted = '<script>document.documentElement.dataset.bookScriptRan="true"</script>'
    passive = '<img src="http://127.0.0.1:8765/book/passive/image" alt=""/><style>@import url("http://127.0.0.1:8765/book/passive/style"); @font-face {font-family: Probe; src:url("http://127.0.0.1:8765/book/passive/font")} p {font-family: Probe, serif}</style>'
    traversal = ''
}
$inputStream = [IO.File]::OpenRead($source)
try {
    $inputZip = [IO.Compression.ZipArchive]::new($inputStream, 'Read', $true)
    try {
        foreach ($variant in $variants.GetEnumerator()) {
            $destination = Join-Path $PSScriptRoot ($variant.Key + '.epub')
            $archiveStream = [IO.File]::Create($destination)
            try {
                $outputZip = [IO.Compression.ZipArchive]::new($archiveStream, 'Create', $true)
                try {
                    foreach ($entry in $inputZip.Entries) {
                        $compression = if ($entry.FullName -eq 'mimetype') { 'NoCompression' } else { 'Optimal' }
                        $outputEntry = $outputZip.CreateEntry($entry.FullName, $compression)
                        $outputEntry.LastWriteTime = $entry.LastWriteTime
                        $reader = [IO.StreamReader]::new($entry.Open())
                        try { $content = $reader.ReadToEnd() } finally { $reader.Dispose() }
                        if ($entry.FullName -eq 'EPUB/text/chapter.xhtml') {
                            $content = $content.Replace('</body>', $variant.Value + '</body>')
                        }
                        $writer = [IO.StreamWriter]::new($outputEntry.Open(), [Text.UTF8Encoding]::new($false))
                        try { $writer.Write($content) } finally { $writer.Dispose() }
                    }
                    if ($variant.Key -eq 'traversal') {
                        $entry = $outputZip.CreateEntry('../synthetic-boundary-marker.txt')
                        $writer = [IO.StreamWriter]::new($entry.Open())
                        try { $writer.Write('Synthetic ZIP name validation fixture.') } finally { $writer.Dispose() }
                    }
                } finally { $outputZip.Dispose() }
            } finally { $archiveStream.Dispose() }
            Get-FileHash -LiteralPath $destination -Algorithm SHA256
        }
    } finally { $inputZip.Dispose() }
} finally { $inputStream.Dispose() }
