$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath $PSScriptRoot
try {
 Add-Type -AssemblyName System.IO.Compression.FileSystem
 $files = @(
 'README.md','CAMPUS.md','index.html','package.json','package-lock.json','build.cjs','game.html','game.css','main.js','world.js',
 'title.font','album.js','beacons.js','climate.js','campusExtras.js','player.js','figurine/player.glb','figurine/player.py',
 'figurine/Winter-Thanos.blend','figurine/model.py','figurine/denim.py',
 'district.js','gate.js','sports.js','landmarks.js','vegetation.js','pedestrians.js','sunlight.js','OFL.txt','THREE-LICENSE.txt','name.font',
 'Library.blend','Academics.blend','library.glb','academics.glb','masonry.py','library.py','academics.py','release.ps1',
 'desktop/灭建国游郑科-3.2.exe','desktop/Program.cs','desktop/SmokeTest.cs','desktop/icon.cjs','desktop/app.manifest',
 'desktop/build.ps1','desktop/test.ps1','desktop/README.md','desktop/preview.png',
 'qa/README.md','qa/bench.cjs','qa/run.cjs','qa/roam.cjs','qa/flight.cjs','qa/touch.cjs','qa/browser.cjs',
 'qa/gate.cjs','qa/photos.cjs','qa/preview.cjs','qa/navigation.cjs','qa/v3-map.jpg',
 'qa/grounds.cjs','qa/beautify.cjs','qa/pedestrians.cjs','qa/garden-east.jpg','qa/garden-above.jpg','qa/garden-academic.jpg',
 'qa/v3-spawn.jpg','qa/v3-photo.jpg','qa/v3-night.jpg','qa/v3-season0.jpg','qa/v3-season1.jpg','qa/v3-season2.jpg')
 $output = Join-Path $PSScriptRoot '灭建国游郑科-3.2.zip'
 if (Test-Path -LiteralPath $output) { $output=Join-Path $PSScriptRoot ('灭建国游郑科-3.2-'+(Get-Date -Format 'yyyyMMdd-HHmmss')+'.zip') }
 $zip = [System.IO.Compression.ZipFile]::Open($output,[System.IO.Compression.ZipArchiveMode]::Create)
 try {
   foreach ($file in $files) {
     $source=(Resolve-Path -LiteralPath $file).Path
     [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$source,$file) | Out-Null
   }
 } finally {$zip.Dispose()}
 $verify=[System.IO.Compression.ZipFile]::OpenRead($output)
 try {
  foreach($file in $files){
   $stream=$verify.GetEntry($file).Open()
   try{
    if((Get-FileHash -InputStream $stream).Hash -ne (Get-FileHash -LiteralPath $file).Hash){throw "ZIP verification failed: $file"}
   } finally {$stream.Dispose()}
  }
  Write-Output "Verified $($files.Count) archive files."
 } finally {$verify.Dispose()}
 Get-Item -LiteralPath $output | Select-Object FullName, Length
} finally {Pop-Location}
