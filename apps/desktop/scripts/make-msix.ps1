# Noor Li Ummi - builds the MSIX package for the Microsoft Store from a release build (tauri build).
# The package is NOT signed: the Store signs it. To install it locally for a test it must be signed with a test
# certificate first (see README, "MSIX"). The identity comes from Partner Center once the owner reserves the name;
# the defaults below are a test identity that the Store will not accept.
#
#   pwsh scripts/make-msix.ps1 -Arch x64
#   pwsh scripts/make-msix.ps1 -Arch arm64 -Exe src-tauri/target/aarch64-pc-windows-msvc/release/noorliummi.exe
param(
  [ValidateSet('x64', 'arm64')][string]$Arch = 'x64',
  [string]$Exe = '',
  [string]$Out = '',
  [string]$IdentityName = $(if ($env:MSIX_IDENTITY_NAME) { $env:MSIX_IDENTITY_NAME } else { 'NoorLiUmmi.Desktop.Test' }),
  [string]$Publisher = $(if ($env:MSIX_PUBLISHER) { $env:MSIX_PUBLISHER } else { 'CN=Noor Li Ummi Test' }),
  [string]$PublisherDisplay = $(if ($env:MSIX_PUBLISHER_DISPLAY) { $env:MSIX_PUBLISHER_DISPLAY } else { 'Noor Li Ummi' })
)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$conf = Get-Content (Join-Path $root 'src-tauri/tauri.conf.json') -Raw -Encoding UTF8 | ConvertFrom-Json
# The Store wants four numbers with the last one 0.
$version = "$($conf.version).0"
if (-not $Exe) { $Exe = Join-Path $root 'src-tauri/target/release/noorliummi.exe' }
if (-not (Test-Path $Exe)) { throw "No build at $Exe (run: pnpm build)" }
if (-not $Out) { $Out = Join-Path $root "src-tauri/target/msix/noorliummi-windows-$($conf.version)-$Arch.msix" }

# MakeAppx from the Windows SDK (on GitHub's windows-latest too).
$makeappx = Get-Command makeappx.exe -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source
if (-not $makeappx) {
  $makeappx = Get-ChildItem "${env:ProgramFiles(x86)}\Windows Kits\10\bin\*\x64\makeappx.exe" -ErrorAction SilentlyContinue |
    Sort-Object { [version]($_.Directory.Parent.Name) } | Select-Object -Last 1 -ExpandProperty FullName
}
if (-not $makeappx) { throw 'makeappx.exe not found (Windows SDK)' }

$stage = Join-Path $root "src-tauri/target/msix/stage-$Arch"
if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
New-Item -ItemType Directory -Force (Join-Path $stage 'Assets') | Out-Null
Copy-Item $Exe (Join-Path $stage 'noorliummi.exe')
foreach ($logo in 'StoreLogo', 'Square44x44Logo', 'Square71x71Logo', 'Square150x150Logo') {
  Copy-Item (Join-Path $root "src-tauri/icons/$logo.png") (Join-Path $stage "Assets/$logo.png")
}
$utf8 = New-Object System.Text.UTF8Encoding $false
$m = [IO.File]::ReadAllText((Join-Path $root 'msix/AppxManifest.xml'), $utf8)
$esc = { param($s) [Security.SecurityElement]::Escape($s) }
$m = $m.Replace('{{IDENTITY_NAME}}', (& $esc $IdentityName)).Replace('{{PUBLISHER}}', (& $esc $Publisher)).
  Replace('{{PUBLISHER_DISPLAY}}', (& $esc $PublisherDisplay)).Replace('{{VERSION}}', $version).Replace('{{ARCH}}', $Arch)
if ($m -match '\{\{[A-Z_]+\}\}') { throw 'Unfilled value in AppxManifest.xml' }
[IO.File]::WriteAllText((Join-Path $stage 'AppxManifest.xml'), $m, $utf8)

New-Item -ItemType Directory -Force (Split-Path -Parent $Out) | Out-Null
& $makeappx pack /o /h SHA256 /d $stage /p $Out
if ($LASTEXITCODE) { throw "makeappx failed ($LASTEXITCODE)" }
$h = (Get-FileHash $Out -Algorithm SHA256).Hash
"MSIX: $Out"
"SHA-256: $h"
