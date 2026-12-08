$ErrorActionPreference = 'Stop'
$siteRoot = Join-Path $PSScriptRoot 'meow.average'
$encoding = [Text.UTF8Encoding]::new($false)
$files = Get-ChildItem -LiteralPath $siteRoot -Filter *.html -Recurse
foreach ($file in $files) {
    $html = [IO.File]::ReadAllText($file.FullName)
    if ($html -notmatch '(?i)</head\s*>') { throw "Missing head: $($file.FullName)" }
    $relative = $file.FullName.Substring($siteRoot.Length + 1)
    $depth = ($relative -split '[\\/]').Count - 1
    $href = ('../' * $depth) + 'stylemeow.css'
    $html = [regex]::Replace($html, '(?is)<link\b[^>]*\bhref\s*=\s*["''][^"'']*\bstylemeow\.css["''][^>]*>\s*', '')
    $headEnd = [regex]::new('(?i)</head\s*>')
    $html = $headEnd.Replace($html, "<link rel=`"stylesheet`" href=`"$href`">`n</head>", 1)
    [IO.File]::WriteAllText($file.FullName, $html, $encoding)
}
Write-Output "Connected shared stylesheet: $($files.Count) pages"
foreach ($file in $files) {
    $html = [IO.File]::ReadAllText($file.FullName)
    $links = [regex]::Matches($html, '<link rel="stylesheet" href="([^"]*stylemeow\.css)">')
    if ($links.Count -ne 1) { throw "Duplicate or missing stylesheet: $file" }
    if (-not (Test-Path -LiteralPath (Join-Path $file.DirectoryName $links[0].Groups[1].Value))) {
        throw "Broken CSS path: $file"
    }
}
Write-Output 'All shared stylesheet paths verified.'
