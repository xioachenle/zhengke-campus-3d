const {chromium}=require('playwright')
module.exports=()=>chromium.launch({executablePath:chromium.executablePath(),args:['--enable-unsafe-swiftshader']})

