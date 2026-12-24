const fs=require('fs'),path=require('path')
process.chdir(__dirname)
const bundle=require('esbuild').buildSync({entryPoints:['viewer.js'],bundle:true,write:false,minify:true,loader:{'.glb':'binary'},target:'es2022',format:'esm'}).outputFiles[0].text
const js='<script type="module">'+bundle.replace(/<\/script/gi,'<\\/script')+'</script>'
const content=fs.readFileSync('template.html','utf8').replace('<!--SCRIPT-->',()=>js)
const license=fs.readFileSync(fs.existsSync('THREE-LICENSE.txt')?'THREE-LICENSE.txt':'../THREE-LICENSE.txt','utf8')
fs.writeFileSync('Winter-Thanos.html',content.replace('</body>',()=>'<!-- '+license+' -->\n</body>'))
console.log('Winter-Thanos.html',content.length)
