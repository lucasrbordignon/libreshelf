param([string]$Path = (Join-Path $PSScriptRoot 'm0.epub'))

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
$entries = [ordered]@{
    'mimetype' = 'application/epub+zip'
    'META-INF/container.xml' = '<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container" version="1.0"><rootfiles><rootfile full-path="EPUB/book.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'
    'EPUB/book.opf' = '<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">urn:uuid:433f9614-27d3-4e8a-8bf1-f3312273261a</dc:identifier><dc:title>Libreshelf M0 fixture</dc:title><dc:language>en</dc:language><meta property="dcterms:modified">2026-12-15T00:00:00Z</meta></metadata><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/><item id="chapter" href="text/chapter.xhtml" media-type="application/xhtml+xml"/><item id="css" href="book.css" media-type="text/css"/></manifest><spine><itemref idref="chapter"/></spine></package>'
    'EPUB/nav.xhtml' = '<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><title>Contents</title></head><body><nav epub:type="toc"><ol><li><a href="text/chapter.xhtml#passage">A passage</a></li></ol></nav></body></html>'
    'EPUB/book.css' = 'p { line-height: 1.5; }'
    'EPUB/text/chapter.xhtml' = '<html xmlns="http://www.w3.org/1999/xhtml"><head><title>A passage</title><link rel="stylesheet" href="../book.css"/></head><body><p id="passage">Read <em>between</em> the lines. Café.</p></body></html>'
}
$file = [IO.File]::Create($Path)
try {
    $archive = [IO.Compression.ZipArchive]::new($file, [IO.Compression.ZipArchiveMode]::Create, $true)
    try {
        foreach ($item in $entries.GetEnumerator()) {
            $compression = if ($item.Key -eq 'mimetype') { 'NoCompression' } else { 'Optimal' }
            $entry = $archive.CreateEntry($item.Key, $compression)
            $entry.LastWriteTime = [DateTimeOffset]::Parse('2026-12-15T00:00:00Z')
            $bytes = [Text.Encoding]::UTF8.GetBytes($item.Value)
            $stream = $entry.Open()
            try { $stream.Write($bytes, 0, $bytes.Length) } finally { $stream.Dispose() }
        }
    } finally { $archive.Dispose() }
} finally { $file.Dispose() }

$file = [IO.File]::OpenRead($Path)
try {
    $archive = [IO.Compression.ZipArchive]::new($file, [IO.Compression.ZipArchiveMode]::Read, $true)
    try {
        if ($archive.Entries.Count -ne $entries.Count -or $archive.Entries[0].FullName -ne 'mimetype') {
            throw 'Unexpected archive layout'
        }
        foreach ($item in $entries.GetEnumerator()) {
            $reader = [IO.StreamReader]::new($archive.GetEntry($item.Key).Open())
            try { if ($reader.ReadToEnd() -cne $item.Value) { throw "Unexpected content at $($item.Key)" } }
            finally { $reader.Dispose() }
        }
    } finally { $archive.Dispose() }
} finally { $file.Dispose() }
Write-Output "PASS: $($entries.Count) EPUB entries, first entry is mimetype, and contents match."
