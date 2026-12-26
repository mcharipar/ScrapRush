param([switch]$Publish, [string]$GitHub = 'gh')
$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    & ./build.ps1
    python android/build.py
    if ($LASTEXITCODE) { throw 'Android build failed' }
    $version = ([xml](Get-Content android/AndroidManifest.xml -Raw)).manifest.versionName
    Get-FileHash dist/ScrapRush.exe,dist/ScrapRush.apk
    if ($Publish) {
        if (git status --porcelain) { throw 'Commit all changes before publishing' }
        $commit = git rev-parse HEAD
        git push origin HEAD:main
        if ($LASTEXITCODE) { throw 'Source push failed' }
        & $GitHub release create "v$version" dist/ScrapRush.exe dist/ScrapRush.apk --target $commit --title "Scrap Rush $version" --generate-notes
        if ($LASTEXITCODE) { throw 'Release failed' }
    }
} finally { Pop-Location }
