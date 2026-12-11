# Baut dist/ci-signature-<version>.xpi. Windows-tar statt Compress-Archive:
# PowerShell 5.1 schreibt Backslashes in Zip-Pfade, die Thunderbird nicht liest.
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
$version = (Get-Content manifest.json -Raw | ConvertFrom-Json).version
New-Item -ItemType Directory -Force dist | Out-Null
$zip = "dist/ci-signature-$version.zip"
$xpi = "dist/ci-signature-$version.xpi"
Remove-Item $zip, $xpi -ErrorAction SilentlyContinue
& "$env:SystemRoot\System32\tar.exe" -a -c -f $zip manifest.json config.js background.js lib options
Move-Item $zip $xpi
Write-Output "Gebaut: $xpi"
