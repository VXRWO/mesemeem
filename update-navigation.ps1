$ErrorActionPreference = 'Stop'
$root = 'C:\mesemeem\meow.average'
$items = @(
 @('meow.html','Главная'), @('tem-sobytia/sobytiya.html','Выставки и события'),
 @('about.html','О музее'), @('posetitelyu.html','Посетителям'),
 @('pushkinskaya-karta.html','Пушкинская карта'), @('detyam.html','Детям'),
 @('virtualnyj-muzej.html','Виртуальный музей'), @('tem-fondi/fondy.html','Фонды'),
 @('izdaniya.html','Издания'), @('sponsory.html','Партнёры'),
 @('nauchnye-opisaniya.html','Научные описания'),
 @('otsenka/nezavisimaya-otsenka.html','Оценка качества'),
 @('gosudarstvennoe-zadanie.html','Государственное задание'), @('np-kultura.html','НП «Культура»'),
 @('corrup/anti-corruption.html','Противодействие коррупции'), @('docs.html','Документы'),
 @('dopolnitelnoe-obrazovanie.html','Образование'), @('pravila-poseshheniya.html','Правила посещения')
)
foreach ($item in $items) {
 if (-not (Test-Path -LiteralPath (Join-Path $root $item[0]))) { throw "Missing target: $($item[0])" }
}
$utf8 = [Text.UTF8Encoding]::new($false)
$files = Get-ChildItem -LiteralPath $root -Recurse -Filter *.html
foreach ($file in $files) {
 $relative = $file.FullName.Substring($root.Length + 1).Replace('\','/')
 $prefix = '../' * (($relative -split '/').Count - 1)
 $links = foreach ($item in $items) {
   $current = if ($relative -eq $item[0]) { ' aria-current="page"' } else { '' }
   '    <a href="' + $prefix + $item[0] + '"' + $current + '>' + $item[1] + '</a>'
 }
 $nav = "<nav class=`"museum-nav`" aria-label=`"Основное меню`">`n" +
 '<button class="museum-nav-toggle" type="button" aria-expanded="false" aria-controls="museum-nav-links" hidden>Меню <span aria-hidden="true">☰</span></button>' +
 "`n<div id=`"museum-nav-links`" class=`"museum-nav-links`">`n" + ($links -join "`n") + "`n</div>`n</nav>"
 $html = [IO.File]::ReadAllText($file.FullName)
 $navPattern = [regex]::new('(?is)<nav\b[^>]*>.*?</nav>')
 if ($navPattern.IsMatch($html)) { $html = $navPattern.Replace($html, $nav, 1) }
 else { $html = [regex]::new('(?i)<body\b[^>]*>').Replace($html, {param($m) $m.Value + "`n" + $nav}, 1) }
 $html = [regex]::Replace($html, '(?is)<script\b[^>]*src=["''][^"'']*navigation\.js["''][^>]*>\s*</script>', '')
 $html = [regex]::new('(?i)</head>').Replace($html, "<script defer src=`"${prefix}navigation.js`"></script>`n</head>", 1)
 $html = [regex]::Replace($html, '(?i)(src=["''])(?:\.\./)*meowjs\.js(["''])', '${1}' + $prefix + 'meowjs.js${2}')
 [IO.File]::WriteAllText($file.FullName, $html, $utf8)
}
Write-Output "Updated navigation on $($files.Count) pages. All 18 destinations exist."
