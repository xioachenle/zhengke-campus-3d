// Multi-resolution library and clock-tower pictogram, in Windows DIB format.
// The app icon is built locally, without font, image or toolkit dependencies.
const fs = require('node:fs')
const sizes = [16,24,32,48,64,128,256]
const head = Buffer.alloc(6 + sizes.length * 16)
head.writeUInt16LE(1,2)
head.writeUInt16LE(sizes.length,4)
let offset = head.length
const icons = sizes.map((size,i) => {
  const entry = 6 + i * 16
  const stride = Math.ceil(size / 32) * 4
  const buf = Buffer.alloc(40 + size * size * 4 + stride * size)
  head[entry] = head[entry + 1] = size % 256
  head.writeUInt16LE(1, entry + 4)
  head.writeUInt16LE(32, entry + 6)
  head.writeUInt32LE(buf.length, entry + 8)
  head.writeUInt32LE(offset, entry + 12)
  offset += buf.length
  buf.writeInt32LE(40)
  buf.writeInt32LE(size, 4)
  buf.writeInt32LE(size * 2, 8)
  buf.writeUInt16LE(1, 12)
  buf.writeUInt16LE(32, 14)
  for(let h = 0; h < size; ++h) for(let w = 0; w < size; ++w){
    const pixel = 40 + 4*((size - 1 - h) * size + w)
    const x=(w+.5)*64/size, y=(h+.5)*64/size
    if(Math.hypot(Math.max(0,Math.abs(x-32)-17),Math.max(0,Math.abs(y-32)-17)) > 14.5){
      buf[40+size*size*4+(size-1-h)*stride+(w>>3)] |= 128>>(w%8)
      continue
    }
    const rect = (a,b,c,d) => x>=a && x<=c && y>=b && y<=d
    let color = [14,115-y,146-y*.66]
    if(rect(9,26,45,29.9) || rect(8,49,56,53) ||
       [11,19,27,35,43,51].some(a=>rect(a,a<40?27:11,a+3.8,51))
       || rect(44,11,54,14)) color = [255,250,227]
    if(Math.hypot(x-49,y-20)<5)color=[255,191,75]
    if(rect(12,43,39,45))color=[108,236,216]
    buf[pixel]=color[2];buf[pixel+1]=color[1];buf[pixel+2]=color[0];buf[pixel+3]=255
  }
  return buf
})
fs.writeFileSync('campus.ico', Buffer.concat([head,...icons]))
