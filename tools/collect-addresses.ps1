# Collects groups of addresses whose operator answers only connections from Ukraine (Poltava).
# Run it on a computer in Ukraine whenever there is power; it continues where it stopped.
#   powershell -ExecutionPolicy Bypass -File tools\collect-addresses.ps1 [-Hours 2] [-Crawler yasno-dnem] [-First "kryvyi-rih,dnipro"]
param([double]$Hours = 2, [string]$Crawler = "poltava", [string]$First = "")
$ErrorActionPreference = "Stop"
$repo = Split-Path -Parent $PSScriptRoot
$cache = Join-Path (Split-Path -Parent $repo) "koly-cache"

# The data code needs Python 3.13 or newer; pick it even when an older one is the default.
$py = $null; $pyArgs = @()
if (Get-Command py -ErrorAction SilentlyContinue) {
  foreach ($v in "3.14", "3.13") {
    try { & py "-$v" -c "" 2>$null; if ($LASTEXITCODE -eq 0) { $py = "py"; $pyArgs = @("-$v"); break } } catch { }
  }
}
if (-not $py -and (Get-Command python -ErrorAction SilentlyContinue)) {
  try { & python -c "import sys; sys.exit(sys.version_info < (3, 13))" 2>$null; if ($LASTEXITCODE -eq 0) { $py = "python" } } catch { }
}
if (-not $py) {
  Write-Host "Python 3.13 or newer is needed. Install it with:  winget install Python.Python.3.13"
  Write-Host "or from https://www.python.org/downloads/ (tick 'Add to PATH'), then run this again."
  exit 1
}

Write-Host "Updating..."
git -C $repo pull --quiet
# Install the dependencies only when they changed since the last run.
$reqs = @((Join-Path $repo "data\requirements.txt"), (Join-Path $repo "data\houses\requirements.txt"))
$stampFile = Join-Path (Split-Path -Parent $repo) "koly-addresses\requirements.stamp"
$stamp = ((Get-FileHash $reqs -Algorithm SHA256).Hash -join "") + "|" + ($pyArgs -join "")
if (-not (Test-Path $stampFile) -or (Get-Content $stampFile -Raw).Trim() -ne $stamp) {
  & $py @pyArgs -m pip install --quiet --disable-pip-version-check -r $reqs[0] -r $reqs[1]
  if ($LASTEXITCODE -ne 0) { Write-Host "Could not install what the collector needs (see above)."; exit 1 }
  New-Item -ItemType Directory -Force (Split-Path -Parent $stampFile) | Out-Null
  Set-Content $stampFile $stamp
}

git -C $repo fetch --quiet origin houses-cache
if (Test-Path $cache) { git -C $cache checkout --quiet --detach origin/houses-cache }
else { git -C $repo worktree add --quiet --detach $cache origin/houses-cache }

Write-Host "Collecting for $Hours h. You can stop with Ctrl+C; what is found so far is kept."
Push-Location (Join-Path $repo "data")
$extra = @(); if ($First) { $extra = @("--first", $First) }
try { & $py @pyArgs -m houses.local --cache (Join-Path $cache "cache") --crawler $Crawler --hours $Hours @extra }
finally { Pop-Location }

$file = "cache/$Crawler.json.gz"
git -C $cache add cache
git -C $cache diff --cached --quiet
if ($LASTEXITCODE -eq 0) { Write-Host "Nothing new."; exit 0 }
git -C $cache commit --quiet -m "houses: $Crawler"
for ($attempt = 1; $attempt -le 4; $attempt++) {
  $pushed = $false
  try { git -C $cache push --quiet origin HEAD:houses-cache 2>$null; $pushed = ($LASTEXITCODE -eq 0) } catch { }
  if ($pushed) { Write-Host "Saved. The map picks it up within a couple of hours."; exit 0 }
  # The GitHub workflow saved the same branch meanwhile: put our answers on top of its copy.
  Write-Host "The cache changed on GitHub meanwhile, merging..."
  $mine = Join-Path $env:TEMP "koly-$Crawler.json.gz"
  Copy-Item (Join-Path $cache $file) $mine -Force
  git -C $cache fetch --quiet origin houses-cache
  git -C $cache reset --quiet --hard origin/houses-cache
  Push-Location (Join-Path $repo "data")
  try { & $py @pyArgs -m houses.local --cache (Join-Path $cache "cache") --crawler $Crawler --merge $mine }
  finally { Pop-Location }
  git -C $cache add cache
  git -C $cache commit --quiet -m "houses: $Crawler"
}
Write-Host "Could not save to GitHub. Run the script again later: what was found is kept in $cache."
exit 1
