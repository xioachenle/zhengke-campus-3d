param([switch]$Test, [string]$Html = '..\index.html')
$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath $PSScriptRoot
try {
    $sdkVersion = '1.0.4314.35'
    $sha256 = '90778DEB1B77E36292828B4B5833C9255C27533F40E0DDD55891AE718944EDC4'
    $nupkg = "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$sdkVersion/microsoft.web.webview2.$sdkVersion.nupkg"
    $htmlPath = (Resolve-Path -LiteralPath $Html).Path
    if (!(Test-Path webview.zip)) {
        node -e "fetch(process.argv[1]).then(async r=>{if(!r.ok)throw Error(r.status);require('fs').writeFileSync('webview.zip',Buffer.from(await r.arrayBuffer()))})" $nupkg
        if ($LASTEXITCODE) { throw 'WebView2 SDK download failed.' }
    }
    if ((Get-FileHash webview.zip -Algorithm SHA256).Hash -ne $sha256) { throw 'Unexpected SDK checksum.' }
    if (!(Test-Path sdk/lib/net462/Microsoft.Web.WebView2.Core.dll)) {
        Expand-Archive -LiteralPath webview.zip -DestinationPath sdk -Force
    }
    $csc = "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
    $libs = 'sdk\lib\net462'
    $target = if ($Test) { 'SmokeTest.exe' } else { '灭建国游郑科-3.2.exe' }
    $opts = @('/nologo','/target:winexe','/platform:x64','/optimize+','/codepage:65001',
         "/out:$target", '/win32manifest:app.manifest', '/win32icon:campus.ico',
         '/reference:System.Drawing.dll', '/reference:System.Windows.Forms.dll',
         "/resource:$htmlPath,game.html",
         '/resource:sdk\runtimes\win-x64\native\WebView2Loader.dll,WebView2Loader.dll',
         '/resource:sdk\LICENSE.txt,LICENSE.txt', '/resource:sdk\NOTICE.txt,NOTICE.txt')
    foreach ($name in 'Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.WinForms.dll') {
        $opts += "/reference:$libs\$name"
        $opts += "/resource:$libs\$name,$name"
    }
    if ($Test) { $opts += '/define:TEST' }
    node icon.cjs
    if ($LASTEXITCODE) { throw 'Icon build failed.' }
    & $csc @opts Program.cs SmokeTest.cs
    if ($LASTEXITCODE) { throw 'C# build failed.' }
    Get-Item -LiteralPath $target | Select-Object FullName,Length,LastWriteTime
} finally { Pop-Location }
