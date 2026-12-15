param(
    [string]$Output = "update-candidates.json",
    [int]$MaxPages = 2
)

$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$root = Split-Path -Parent $PSScriptRoot
$base = 'https://9y.bfage.com'
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)

function Get-Utf8Page([string]$url) {
    $tmp = [System.IO.Path]::GetTempFileName()
    try {
        Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 40 -MaximumRedirection 8 -OutFile $tmp -Headers @{
            'User-Agent' = 'Mozilla/5.0 (compatible; 9y-updates-feed/1.0)'
        } | Out-Null
        return [System.IO.File]::ReadAllText($tmp, [System.Text.Encoding]::UTF8)
    } finally {
        Remove-Item $tmp -ErrorAction SilentlyContinue
    }
}

function Get-PlainText([string]$html) {
    $body = [regex]::Replace($html, '(?s)<(script|style)[^>]*>.*?</\1>', ' ')
    $body = [regex]::Replace($body, '<br\s*/?>', "`n")
    $body = [regex]::Replace($body, '</p\s*>', "`n")
    $body = [regex]::Replace($body, '</li\s*>', "`n")
    $body = [regex]::Replace($body, '<[^>]+>', ' ')
    $body = [System.Net.WebUtility]::HtmlDecode($body)
    $body = [regex]::Replace($body, "`r", '')
    $body = [regex]::Replace($body, "[ \t]+", ' ')
    $body = [regex]::Replace($body, " *`n *", "`n")
    $body = [regex]::Replace($body, "`n{3,}", "`n`n")
    return $body.Trim()
}

# known ids already curated into updates.js (source: data/updates.js, live/main: updates.js)
$known = @{}
foreach ($p in @((Join-Path $root 'data/updates.js'), (Join-Path $root 'updates.js'))) {
    if (-not (Test-Path $p)) { continue }
    $u = [IO.File]::ReadAllText($p, [Text.Encoding]::UTF8)
    foreach ($m in [regex]::Matches($u, '"id"\s*:\s*"(\d+)"')) { $known[$m.Groups[1].Value] = $true }
}

# title filter: only updates that are coming/came (update/revision/version/patch/preview notices)
$kwUpdate  = [string][char]0x66F4 + [char]0x65B0  # 更新
$kwRevision= [string][char]0x6539 + [char]0x7248  # 改版
$kwVersion = [string][char]0x7248 + [char]0x672C  # 版本
$kwPatchS  = [string][char]0x8865 + [char]0x4E01  # 补丁
$kwPatchT  = [string][char]0x88DC + [char]0x4E01  # 補丁
$kwPrevS   = [string][char]0x9884 + [char]0x544A  # 预告
$kwPrevT   = [string][char]0x9810 + [char]0x544A  # 預告

$seen = @{}
$candidates = @()

# list 4 = announcements (primary source for update notices)
for ($page = 1; $page -le $MaxPages; $page++) {
    $url = "$base/news/lists/4?page=$page"
    try { $html = Get-Utf8Page $url } catch { Write-Warning "List fetch failed: $url $_"; break }
    $rx = [regex]'(?s)<li class="newsListItem clearfix">.*?href="(/news/detail/(\d+))"[^>]*>\s*(.*?)\s*</a>.*?<span class="newsListItemTime">\s*(.*?)\s*</span>'
    $matches = $rx.Matches($html)
    if ($matches.Count -eq 0) { break }
    foreach ($m in $matches) {
        $id = $m.Groups[2].Value
        if ($seen.ContainsKey($id)) { continue }
        $seen[$id] = $true
        $title = [regex]::Replace($m.Groups[3].Value, '<[^>]+>', '').Trim()
        $title = [System.Net.WebUtility]::HtmlDecode([regex]::Replace($title, '\s+', ' '))
        $listDate = [regex]::Replace($m.Groups[4].Value, '\s+', ' ').Trim()

        $isUpdate = ($title -match [regex]::Escape($kwUpdate)) -or
                    ($title -match [regex]::Escape($kwRevision)) -or
                    ($title -match [regex]::Escape($kwVersion)) -or
                    ($title -match [regex]::Escape($kwPatchS)) -or
                    ($title -match [regex]::Escape($kwPatchT)) -or
                    ($title -match [regex]::Escape($kwPrevS)) -or
                    ($title -match [regex]::Escape($kwPrevT))
        if (-not $isUpdate) { continue }

        $candidates += [pscustomobject]@{
            id       = $id
            listDate = $listDate
            title    = $title
            url      = "$base/news/detail/$id"
            known    = [bool]$known.ContainsKey($id)
        }
    }
}

foreach ($item in $candidates) {
    try {
        $detail = Get-Utf8Page $item.url
        # prefer detail title
        $t = [regex]::Match($detail, '(?s)<div class="modCont newsContModCont">.*?<a class="modTitLink"[^>]*>\s*(.*?)\s*</a>')
        if ($t.Success) {
            $dt = [System.Net.WebUtility]::HtmlDecode([regex]::Replace([regex]::Replace($t.Groups[1].Value, '<[^>]+>', ''), '\s+', ' ').Trim())
            if ($dt) { $item.title = $dt }
        }
        # date from content
        $d = [regex]::Match($detail, '(20\d{2})[-/年.](\d{1,2})[-/月.](\d{1,2})')
        $date = if ($d.Success) { '{0}-{1:D2}-{2:D2}' -f $d.Groups[1].Value, [int]$d.Groups[2].Value, [int]$d.Groups[3].Value } else { '' }
        $item | Add-Member -NotePropertyName date -NotePropertyValue $date

        $b = [regex]::Match($detail, '(?s)<div[^>]*class="[^"]*newsContText[^"]*"[^>]*>(.*?)</div>\s*</div>')
        $text = if ($b.Success) { Get-PlainText $b.Groups[1].Value } else { '' }
        if ($text.Length -gt 6000) { $text = $text.Substring(0, 6000) + "`n[truncated]" }
        $item | Add-Member -NotePropertyName content -NotePropertyValue $text

        $status = 'unknown'
        if ($date) {
            try { $status = if (([datetime]$date) -gt (Get-Date).Date) { 'coming' } else { 'came' } } catch { $status = 'unknown' }
        }
        $item | Add-Member -NotePropertyName status -NotePropertyValue $status
    } catch {
        Write-Warning "Could not fetch $($item.url): $($_.Exception.Message)"
        $item | Add-Member -NotePropertyName date -NotePropertyValue ''
        $item | Add-Member -NotePropertyName content -NotePropertyValue ''
        $item | Add-Member -NotePropertyName status -NotePropertyValue 'unknown'
    }
    Start-Sleep -Milliseconds 200
}

$candidates = @($candidates | Sort-Object @{Expression={ if ($_.date) { $_.date } else { '0000-00-00' } }; Descending=$true }, @{Expression={[int]$_.id}; Descending=$true })

$outPath = $Output
if (-not [System.IO.Path]::IsPathRooted($outPath)) { $outPath = Join-Path $root $Output }
$outDir = Split-Path -Parent $outPath
if (-not (Test-Path $outDir)) { New-Item -ItemType Directory -Path $outDir -Force | Out-Null }
$json = $candidates | ConvertTo-Json -Depth 6
[System.IO.File]::WriteAllText($outPath, $json + [Environment]::NewLine, $utf8NoBom)

$report = @()
$report += "update candidates: $($candidates.Count)"
$report += "known (already in updates.js): $(($candidates | Where-Object { $_.known }).Count)"
$report += "new: $(($candidates | Where-Object { -not $_.known }).Count)"
$report += ''
foreach ($c in $candidates) {
    $flag = if ($c.known) { 'known' } else { 'NEW' }
    $report += "[$flag][$($c.status)] $($c.date) #$($c.id) $($c.title)"
}
$reportPath = [System.IO.Path]::ChangeExtension($outPath, '.report.txt')
[System.IO.File]::WriteAllText($reportPath, ($report -join [Environment]::NewLine) + [Environment]::NewLine, $utf8NoBom)

Write-Output "Wrote $($candidates.Count) update candidates to $outPath"
Write-Output "Report: $reportPath"



