param([string]$Html = '..\index.html')
$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath $PSScriptRoot
try {
    & .\build.ps1 -Test -Html $Html
    $game = (Resolve-Path -LiteralPath .\SmokeTest.exe).Path
    $process = Start-Process -FilePath $game -WorkingDirectory $PWD.Path -WindowStyle Hidden -PassThru -Wait
    $log = Get-Content -Raw -Encoding UTF8 -LiteralPath .\result.log
    Write-Output $log
    if ($process.ExitCode -ne 0) { throw 'Test host failed.' }
    foreach ($check in 'Check-in = true', 'PNG captured = 1600x1000', 'Fullscreen = True', 'Window restored = True', 'Map open = true', 'Done') {
        if (!$log.Contains($check)) { throw "Missing result for $check" }
    }
} finally { Pop-Location }
