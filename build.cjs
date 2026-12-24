const fs=require('fs')
let js=require('esbuild').buildSync({entryPoints:['main.js'],bundle:true,write:false,minify:true,loader:{'.glb':'binary','.font':'dataurl'},target:'es2020'}).outputFiles[0].text
let html=fs.readFileSync('game.html','utf8').replace('<!--SCRIPT-->',()=>'<script>'+js.replace(/<\/script/gi,'<\\/script')+'</script>')
html=html.replace('</body>',()=> '<!-- Third-party licenses'+String.fromCharCode(10)+['OFL.txt','THREE-LICENSE.txt'].map(f=>fs.readFileSync(f,'utf8')).join(String.fromCharCode(10))+'--></body>')
html=html.replace('/*STYLE*/',()=>fs.readFileSync('game.css','utf8').replace('title.font','data:font/ttf;base64,'+fs.readFileSync('title.font').toString('base64')))
fs.writeFileSync('index.html',html)
console.log('game:',html.length,'bytes')

