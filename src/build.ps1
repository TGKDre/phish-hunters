# Builds the Phishers pages from src\*.page.html.
#   .\build.ps1                 -> ..\dist\<id>.html       (claude.ai artifacts, leaderboard via the page database)
#   .\build.ps1 -Target swa     -> ..\swa\app\<page>.html  (Azure Static Web Apps, Microsoft sign-in, scores via /api)
# Each page: <!--META--> key=value lines (target=swa limits a page to one target), <!--CSS-->, <!--BODY-->, <!--JS-->.
# {{FILE:name}} includes a file from src; {{URL_<id>}} comes from urls.json or urls.swa.json; {{LOGO}} is the mark.
# <!--SWA-->..<!--/SWA--> appears only in the Azure build, <!--ART-->..<!--/ART--> only in the artifact build.
param([ValidateSet('artifact', 'swa')][string]$Target = 'artifact')
$ErrorActionPreference = 'Stop'
$src = $PSScriptRoot
$root = Split-Path $src
$out = if ($Target -eq 'swa') { Join-Path $root 'swa\app' } else { Join-Path $root 'dist' }
New-Item -ItemType Directory -Force $out | Out-Null
$urlFile = if ($Target -eq 'swa') { 'urls.swa.json' } else { 'urls.json' }
$urls = Get-Content (Join-Path $src $urlFile) -Raw | ConvertFrom-Json
$css = [IO.File]::ReadAllText((Join-Path $src 'common.css'))
$common = [IO.File]::ReadAllText((Join-Path $src 'common.js')) + "`n" + [IO.File]::ReadAllText((Join-Path $src "lb-$Target.js"))
$nav = @(@('hub', 'Home'), @('escape', 'Escape room'), @('spot', 'Spot the phish'), @('habits', 'Security habits'), @('potm', 'Phish of the month'))
if ($Target -eq 'swa') { $nav += , @('standings', 'Standings') }
# The Phishers mark: a rod and reel, its line and hook caught through the EspriGas dots.
$logo = '<svg viewBox="0 0 48 44" aria-hidden="true"><path d="M2.5 42 8.5 34.5" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/><path class="rod" d="M8.5 34.5 30 3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><g class="reel"><circle cx="11.6" cy="38" r="3.4" fill="none" stroke="currentColor" stroke-width="1.4"/><path class="crank" d="M11.6 38 14.6 40.3" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><circle cx="11.6" cy="38" r=".9" fill="currentColor"/></g><g class="catch"><path class="ln" d="M30 3 37 16.5" stroke="currentColor" stroke-width=".8"/><g transform="translate(24.06 17.66) scale(.62)"><circle cx="9" cy="18" r="7" fill="#f28726"/><circle class="d3" cx="21.5" cy="20.5" r="6" fill="#0021a0"/><circle cx="26" cy="10" r="3" fill="#1a9e94"/><circle cx="17" cy="7" r="4.5" fill="#e0483b"/></g><path d="M37 16.5v5a2.4 2.4 0 0 1-4.8 0v-1.6l1.4 1.2" fill="none" stroke="var(--bg)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M37 16.5v5a2.4 2.4 0 0 1-4.8 0v-1.6l1.4 1.2" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/></g></svg>'
$favicon = 'data:image/svg+xml,' + [uri]::EscapeDataString($logo.Replace('currentColor', '#232729').Replace('var(--bg)', '#f6f5f1'))
function Sect($t, $name) { $m = [regex]::Match($t, "<!--$name-->(.*?)(?=<!--(?:CSS|BODY|JS)-->|\z)", 'Singleline'); if ($m.Success) { $m.Groups[1].Value.Trim() } else { '' } }
function Keep($t) {
  $drop = if ($Target -eq 'swa') { 'ART' } else { 'SWA' }; $keep = if ($Target -eq 'swa') { 'SWA' } else { 'ART' }
  $t = [regex]::Replace($t, "<!--$drop-->.*?<!--/$drop-->", '', 'Singleline')
  $t.Replace("<!--$keep-->", '').Replace("<!--/$keep-->", '')
}
foreach ($f in Get-ChildItem $src -Filter '*.page.html') {
  $t = [IO.File]::ReadAllText($f.FullName)
  $meta = @{}; ([regex]::Match($t, '<!--META(.*?)-->', 'Singleline').Groups[1].Value -split "`n") | ForEach-Object { if ($_ -match '^\s*(\w+)=(.*)$') { $meta[$matches[1]] = $matches[2].Trim() } }
  if ($meta.target -and $meta.target -ne $Target) { continue }
  $id = $meta.id
  $t = $t.Substring($t.IndexOf('-->') + 3)
  $pcss = Sect $t 'CSS'; $body = Keep (Sect $t 'BODY'); $js = Sect $t 'JS'
  $js = [regex]::Replace($js, '\{\{FILE:([\w.-]+)\}\}', { param($m) [IO.File]::ReadAllText((Join-Path $src $m.Groups[1].Value)).Trim() })
  $links = ($nav | ForEach-Object { $cur = if ($_[0] -eq $id) { ' aria-current="page"' } else { '' }; "<a href=""{{URL_$($_[0])}}""$cur>$($_[1])</a>" }) -join ''
  $lib = if ($id -eq 'hub') { '' } else { $common }
  $script = if ($js) { "<script>`n{`n$lib`n$js`n}`n</script>" } else { '' }
  $search = if ($meta.search) { $meta.search.Replace('"', '&quot;') } else { '' }
  $title = if ($id -eq 'hub') { $meta.title } else { "$($meta.title) | Phishers" }
  $html = @"
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>$title</title>
<meta name="description" content="$search">
<meta name="claude:search" content="$search">
<link rel="icon" href="$favicon">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=Outfit:wght@200;300;400;500&display=swap" rel="stylesheet">
<style>
$css
$pcss
</style>
</head>
<body>
<header class="bar"><a class="brand" href="{{URL_hub}}">$logo Phishers<b>EspriGas</b></a><nav aria-label="Phishers games">$links</nav></header>
$body
$script
</body>
</html>
"@
  $html = $html.Replace('{{LOGO}}', $logo)
  foreach ($p in $urls.PSObject.Properties) { $html = $html.Replace("{{URL_$($p.Name)}}", $p.Value) }
  if ($html -match '\{\{') { throw "$id has an unfilled {{placeholder}}" }
  $name = if ($Target -eq 'swa' -and $id -eq 'hub') { 'index' } else { $id }
  [IO.File]::WriteAllText((Join-Path $out "$name.html"), $html, (New-Object Text.UTF8Encoding $false))
  "built $Target $name.html ($($html.Length) chars)"
}
