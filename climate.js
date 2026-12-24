import * as T from 'three'
import {sunPosition,groundShade} from './sunlight.js'

// One simulation clock drives the atmosphere, foliage, lighting and particles.
// Keep the selected state even when the player changes it while loading.
const phases=['spring','summer','autumn','winter']
let season=0, darkness=0
export function setClimate(value=0,night=false){
 const n=phases.includes(value)?phases.indexOf(value):Number(value)
 season=phases[n] ? n : 0
 darkness=T.MathUtils.clamp(Number(night)||0,0,1)
}

export const skyShader=`
 varying vec3 dir;
 uniform sampler2D tex;
 uniform vec3 zenith, horizon, middle, sunPosition;
 uniform float night, clockTime, winter;
 float random2(vec2 p){
   vec3 v=fract(p.xyx*vec3(.1031,.11369,.13787));
   v+=dot(v,v.yzx+19.19);
   return fract((v.x+v.y)*v.z);
 }
 float stars(vec2 st,float rate){
   vec2 tile=floor(st);
   float k=random2(tile);
   vec2 center=.12+.76*vec2(random2(tile+213.),random2(tile+9.));
   vec2 offset=fract(st)-center;
   float star=1.-smoothstep(.00,.034+.067*k,dot(offset,offset)*7.);
   float sparkle=.74+.26*sin(k*63.+clockTime*(1.+k*1.7));
   return star*step(rate,k)*sparkle;
 }
 void main(){
   vec3 d=normalize(dir);
   float h=max(.0,d.y);
   vec3 rgb=mix(horizon,middle,smoothstep(-.05,.43,pow(h,.78)));
   rgb=mix(rgb,zenith,smoothstep(.14,.94,h));
   if(night>.001){
     vec2 st=d.xz/(1.+h);
     float glow=stars(st*92.,.925)+.52*stars(st*187.,.902);
     rgb+=glow*vec3(.87,.96,1.)*night*smoothstep(.04,.29,h);
     vec3 moonDir=normalize(vec3(-.42,.348,-1.));
     float r=distance(d,moonDir);
     rgb+=night*vec3(.58,.75,1.)*(.32*exp(-r*9.)+.37*exp(-r*31.));
     float rock=texture2D(tex,(d.xy-moonDir.xy)*2.15+.2).r;
     vec3 moon=vec3(1.,.985,.907)*(.84+.29*rock);
     rgb=mix(rgb,moon,(1.-smoothstep(.034,.036,r))*night);
   }
   vec2 uv=d.xz/(h+.124)*vec2(.077,.16)+vec2(.422+.00038*clockTime,.541+.00012*clockTime);
   float n=texture2D(tex,uv).r;
   float edge=texture2D(tex,uv*2.31).r;
   float density=smoothstep(.561-.053*winter,.745,n+.096*(edge-.4))*(1.-smoothstep(.58,.99,h))*smoothstep(.005,.14,h);
   float shade=smoothstep(.48,.73,texture2D(tex,uv-vec2(.004,.016)).r);
   vec3 clouds=mix(vec3(1.,.996,.975),vec3(.78,.874,.97),shade);
   clouds=mix(clouds,mix(vec3(.23,.34,.535),vec3(.099,.159,.338),shade),night);
   rgb=mix(rgb,clouds,density*(.92-.44*night));
   float sun=max(dot(d,normalize(sunPosition)),0.);
   rgb+=vec3(1.,.82,.58)*(1.-night)*(.22*pow(sun,6.)+.4*pow(sun,65.)+.46*pow(sun,768.));
   gl_FragColor=vec4(rgb,1.);
 }`

// The library GLB, classroom glazing and gatehouses share a reflective
// material. Use the world-space wall axis so adjacent panes agree on a room.
export const glassShader=`
 varying vec3 wp,wn;
 uniform float night;
 uniform vec3 horizon;
 uniform float distanceFog;
 float room(vec2 x){return fract(sin(dot(x,vec2(14.61,39.73)))*8123.51);}
 void main(){
   vec3 ray=reflect(normalize(wp-cameraPosition),wn);
   float a=dot(ray.xz,vec2(5.,9.));
   float h=ray.y+.026*sin(19.*a)+.041*cos(9.*a)+.049*sin(2.*a);
   float sky=smoothstep(-.08,.19,h);
   vec3 c=mix(vec3(.106,.214,.27),vec3(.39,.63,.78),sky);
   c+=.018*sin(3.*floor(wp.x*.62)+2.*floor(wp.y*.47));
   c*=.91+.21*abs(ray.x);
   c+=.14*smoothstep(.26,.54,h);
   if(night>.001){
     float axis=abs(wn.z)>.5?wp.x:wp.z;
     vec2 pane=vec2(axis/3.32,(wp.y-.56)/3.86);
     float roll=room(floor(pane));
     vec2 uv=fract(pane);
     float glow=smoothstep(.31,.36,roll)*(.54+.46*roll);
     float blinds=.83+.17*smoothstep(.01,.19,abs(fract(uv.x*3.)-.5));
     vec3 warm=mix(vec3(1.,.65,.35),vec3(1.,.897,.636),roll);
     vec3 inside=warm*blinds*(.76+.24*uv.y)*glow;
     c=mix(c,c*vec3(.20,.33,.43)+inside,night);
   }
   float z=distance(wp,cameraPosition)*distanceFog;
   gl_FragColor=vec4(mix(c,horizon,1.-exp(-z*z)),1.);
 }`

// A few shared material variants avoid per-frame CPU work on the thousands
// of instanced plants, facade walls and rooftop details.
const weatherShaders={
 deciduous:`
   vec3 raw=diffuseColor.rgb;
   if(season<.5) diffuseColor.rgb*=vec3(1.21,1.28,1.05);
   else if(season<1.5) diffuseColor.rgb*=vec3(.75,1.13,1.43);
   else if(season<2.5) diffuseColor.rgb=mix(vec3(.19,.03,.003),vec3(1.38,.82,.031),smoothstep(.023,.54,raw.g));
   else diffuseColor.rgb=mix(vec3(.021,.042,.053),vec3(1.12,1.22,1.28),smoothstep(.044,.39,raw.g));
 `,
 blossom:`
   vec3 raw=diffuseColor.rgb;
   if(season<.5){
    float bloom=smoothstep(.033,.52,raw.g);
    diffuseColor.rgb=mix(vec3(.46,.077,.14),vec3(1.53,.86,1.08),bloom);
    diffuseColor.rgb+=.44*smoothstep(.4,.68,raw.g);
   }
   else if(season<1.5) diffuseColor.rgb*=vec3(1.02,1.22,1.18);
   else if(season<2.5) diffuseColor.rgb=mix(vec3(.19,.008,.004),vec3(1.39,.30,.032),smoothstep(.026,.5,raw.g));
   else diffuseColor.rgb=mix(vec3(.059,.041,.043),vec3(1.15,1.22,1.29),smoothstep(.041,.38,raw.g));
 `,
 fir:`
   if(winter>.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.69,1.32,1.21),smoothstep(.076,.443,diffuseColor.g));
 `,
 hedge:`
   if(season>1.5&&season<2.5)diffuseColor.rgb*=vec3(1.41,.89,.83);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.916,1.)*(.77+.23*diffuseColor.g),winter*(.15+.82*topFace));
 `,
 base:`
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.842,.923,1.),winter*topFace*.89);
 `,
 grass:`
   if(season<.5)diffuseColor.rgb*=vec3(1.085,1.19,1.29);
   else if(season<1.5)diffuseColor.rgb*=vec3(.70,1.04,1.23);
   else if(season<2.5)diffuseColor.rgb*=vec3(1.659,.927,.693);
   else diffuseColor.rgb=vec3(.769,.841,.955)*(.94+.14*diffuseColor.g);
 `,
 pavement:`
   if(winter>.5){
     float frost=smoothstep(.29,.79,texture2D(cloudField,climatePos.xz*.019).r);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.862,.918,1.),.086+.59*frost);
   }
 `,
 facade:`
   if(night>.001){
     bool curtain=paneGrid.y>8.;
     vec2 cell=vMapUv*(curtain?vec2(1.,3.):paneGrid);
     float k=fract(sin(dot(floor(cell)+windowSeed,vec2(23.3,41.81)))*529.21);
     float pane=smoothstep(.023,.086,sampledDiffuseColor.b-sampledDiffuseColor.r)*(1.-topFace);
     vec3 warmth=mix(vec3(.92,.54,.207),vec3(.581,.719,.89),step(.93,k));
     if(curtain){
       warmth=mix(vec3(.061,.103,.19),vec3(.238,.223,.17),k)*max(.27,sampledDiffuseColor.b);
       pane*=1.-smoothstep(.65,.93,fract(cell.y))*.53;
     }
     totalEmissiveRadiance+=warmth*night*pane*smoothstep(.36,.41,k)*(.29+.49*k)*(.68+.32*fract(cell.y));
   }
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.92,1.),winter*topFace*.9);
 `,
 windows:`
   float k=fract(sin(dot(windowSeed,vec2(23.3,41.81)))*529.21);
   totalEmissiveRadiance+=vec3(.91,.52,.21)*night*smoothstep(.4,.49,k)*(.29+.57*k);
 `
}

// A single tiled mask adds settled petals and leaves to actual ground
// materials so they receive the same light and shadows as the paving.
function litterMask(canvas){
 const mask=canvas(1024,1024,g=>{
   let seed=6486
   const random=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
   g.fillStyle='#000';g.fillRect(0,0,1024,1024)
   g.globalCompositeOperation='lighter'
   for(let i=0;i<175;i++){
     const u=1024*random(),v=1024*random()
     const n=1+Math.floor(random()**2*8)
     for(let j=0;j<n;j++){
       const x=u+(random()-.5)*97,y=v+(random()-.5)*87
       const rot=random()*Math.PI*2,size=2+random()*2.5
       g.fillStyle='rgb('+Math.round(141+random()*114)+',0,0)'
       g.beginPath();g.ellipse(x,y,size,size*.61,rot,0,Math.PI*2);g.fill()
       if(random()<.51){
         g.save();g.translate(x,y);g.rotate(rot)
         g.scale(size*1.56,size*1.56)
         g.fillStyle='rgb(0,'+Math.round(142+random()*113)+',0)'
         g.beginPath();g.moveTo(-1,0);g.quadraticCurveTo(-.08,.98,1,0)
         g.quadraticCurveTo(-.08,-.98,-1,0);g.fill()
         g.restore()
       }
     }
   }
 })
 mask.wrapS=mask.wrapT=T.RepeatWrapping
 mask.colorSpace=T.NoColorSpace
 return mask
}
const settled=`
 if(season==0.||season==2.){
   vec2 mask=texture2D(groundCover,climatePos.xz/16.).rg;
   float strength=season==0.?mask.r:mask.g;
   vec3 tint=season==0.?vec3(1.,.39,.563):mix(vec3(.65,.084,.015),vec3(.97,.38,.033),strength);
   diffuseColor.rgb=mix(diffuseColor.rgb,tint,strength);
 }
`

// Pack architectural uplights, pools beneath streetlamps and soft contact
// shadows in three channels of one static campus-space illumination field.
function bakeLighting(plots,bulbs){
 const W=1792,H=1024
 const data=new Uint8Array(W*H*4)
 function paint(x,z,w,d,c,power){
   const x0=Math.max(0,Math.floor((x-w)*2+W/2)),x1=Math.min(W,(x+w)*2+W/2)
   const y0=Math.max(0,Math.floor((z-d)*2+H/2+128)),y1=Math.min(H,(z+d)*2+H/2+128)
   for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){
     const a=Math.abs((i-W*.5+.5)*.5-x)
     const b=Math.abs((j-H*.5-128+.5)*.5-z)
     let v
     if(c===2){
       const dx=Math.max(0,a-w+4),dz=Math.max(0,b-d+4)
       v=1-Math.min(1,Math.sqrt(dx*dx+dz*dz)*.25)
     }else v=1-Math.min(1,(a/w)**2+(b/d)**2)
     const k=(j*W+i)*4+c
     data[k]=Math.max(data[k],Math.min(255,v*v*power*255))
   }
 }
 for(const [x,z,w,d,name,type] of plots){
   if(type||name==='南苑天桥'||name==='音乐厅')continue
   paint(x,z,w*.5+4,d*.5+4,2,.87)
   if(name&&w>15)for(let k of [-1,1]){
     paint(x+k*w*.39,z+d*.5,4.6,5,0,.59)
     paint(x+k*w*.39,z-d*.5,4.6,5,0,.42)
   }
 }
 for(let k=0;k<bulbs.length;k+=3)paint(bulbs[k],bulbs[k+2],11,11,1,.87)
 for(let side of [-1,1]){
   for(let x of [4,12,20,28,34,40.6,50.5,57])paint(x*side,1,4,6,0,1)
   for(let x of [2.5,8,13])paint(x*side,122.6,5,4.1,0,.86)
   for(let z of [131,135.2,139.4])paint(15*side,z,4.7,4,1,.71)
   paint(33*side,130,8.1,8,1,.93)
   paint(23*side,126,7,6.5,1,.77)
   paint(23*side,141,9,9,1,.64)
   paint(33*side,125,8,9,2,.89)
   paint(side*14,98,4,25,2,.54)
   paint(101+side*18,-208,5,6,0,.83)
   paint(286+side*17,-24,5,6,0,.79)
   paint(151+side*5,-3,4,5,0,.71)
   paint(151+side*13,-2,5,6,0,.83)
   paint(151+side*7.6,7.5,3.6,4.4,1,.7)
   paint(151+side*30,1.4,8.8,7,1,.56)
 }
 for(let i=-3;i<=3;i++){
   const a=(i+.5)*.446
   paint(-122+Math.sin(a)*17.7,-8+Math.cos(a)*17.7,4.2,4.2,0,.97)
 }
 paint(34.2,9.35,7.3,9.1,0,.97)
 paint(-146.5,4.95,6.5,4.2,0,.78)
 paint(-159.5,4.95,6.5,4.2,0,.78)
 paint(0,124,16,9,2,.64)
 const field=new T.DataTexture(data,W,H)
 field.magFilter=T.LinearFilter;field.minFilter=T.LinearMipmapLinearFilter
 field.generateMipmaps=true;field.needsUpdate=true
 return field
}

const lightPass=`
 vec3 field=texture2D(siteLight,climatePos.xz*vec2(1./896.,1./512.)+vec2(.5,.625)).rgb;
 outgoingLight*=1.-field.b*.38*(1.-smoothstep(.05,2.8,climatePos.y));
 if(night>.001){
   float uplight=field.r*(1.-smoothstep(3.,26.,climatePos.y));
   float pool=field.g*(1.-smoothstep(.05,7.,climatePos.y));
   outgoingLight+=night*diffuseColor.rgb*(vec3(.66,.32,.11)*uplight+vec3(.48,.3,.095)*pool);
 }
`
const masonryNames=['Sandstone','Ivory','Terracotta','Granite','Step','Brick','Warm','Copper','Garden']
function seasonalMaterials(scene,base,maps,skins,uniforms){
 const treated=new Set(), leaves=[]
 scene.traverse(o=>{
   const mat=o.material
   if(!o.isMesh||o.isSkinnedMesh||!mat||Array.isArray(mat)||treated.has(mat))return
   const src=mat.map?.source
   let kind=mat.userData.plant
   if(kind&&kind!=='hedge')leaves.push(mat)
   if(mat===base||mat.isMeshStandardMaterial&&masonryNames.includes(mat.name))kind='base'
   if(!kind&&mat.isMeshLambertMaterial&&o.isInstancedMesh&&o.geometry.type!=='PlaneGeometry')kind='base'
   if(src&&src===maps.grass?.source)kind='grass'
   if(src&&mat.isMeshLambertMaterial&&!o.isInstancedMesh&&o.geometry.type==='PlaneGeometry'&&
      !mat.transparent&&Math.abs(o.rotation.x+Math.PI/2)<.001&&o.position.y<.12&&kind!=='grass')kind='pavement'
   if(mat.userData.windows==='glass')kind='windows'
   else if(src&&(mat.userData.windows||skins.some(s=>src===s.source)))kind='facade'
   if(!kind)return
   treated.add(mat)
   mat.customProgramCacheKey=()=>('ZIT-climate-'+kind)
   mat.onBeforeCompile=shader=>{
     Object.assign(shader.uniforms,uniforms)
     const top=kind==='base'||kind==='hedge'||kind==='facade'
     const floor=kind==='grass'||kind==='pavement'
     if(floor)shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',
       '#include <lights_fragment_end>\n'+groundShade)
     const windows=kind==='facade'||kind==='windows'
     const lit=!['fir','deciduous','blossom','windows'].includes(kind)
     if(kind==='fir'||kind==='deciduous'||kind==='blossom'){
       // Each branch sways with the surrounding trees, but the base stays fixed.
       shader.vertexShader='uniform float clockTime;\n'+shader.vertexShader.replace(
         '#include <begin_vertex>',`#include <begin_vertex>
         #ifdef USE_INSTANCING
          vec3 centre=instanceMatrix[3].xyz;
          float gust=sin(clockTime*1.17+dot(centre.xz,vec2(.23,.11)));
          float flicker=sin(clockTime*2.8+centre.y+position.x*4.);
          transformed.x+=(.011*gust+.0045*flicker)*uv.y*uv.y;
         #endif`)
       // Avoid a dark streak where a curved cluster is seen edge-on.
       shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`
         #ifndef FLAT_SHADED
          diffuseColor.a*=smoothstep(.005,.18,abs(dot(normalize(vNormal),normalize(vViewPosition))));
         #endif
         #include <alphatest_fragment>`)
     }
     if(windows){
       shader.uniforms.paneGrid={value:new T.Vector2(...(kind==='facade'&&mat.userData.windows||[6,3]))}
       shader.vertexShader='varying vec2 windowSeed;\n'+shader.vertexShader.replace(
         '#include <begin_vertex>',`#include <begin_vertex>
          #ifdef USE_INSTANCING
           windowSeed=instanceMatrix[3].xz+instanceMatrix[3].y*.041;
          #else
           windowSeed=modelMatrix[3].xz;
          #endif`)
     }
     if(top)shader.vertexShader='varying float topFace;\n'+shader.vertexShader.replace(
       '#include <defaultnormal_vertex>',
       '#include <defaultnormal_vertex>\n topFace=smoothstep(.56,.96,(normalize(transformedNormal)*mat3(viewMatrix)).y);')
     if(lit){
       shader.vertexShader='varying vec3 climatePos;\n'+shader.vertexShader.replace(
         '#include <project_vertex>','#include <project_vertex>\n climatePos=mvPosition.xyz*mat3(viewMatrix)+cameraPosition;')
       shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',lightPass+'\n#include <opaque_fragment>')
     }
     shader.fragmentShader=`uniform float night, winter, season;
       uniform sampler2D cloudField;
       ${floor?'uniform sampler2D groundCover, sunMask;':''}
       ${lit?'varying vec3 climatePos; uniform sampler2D siteLight;':''}
       ${windows?'varying vec2 windowSeed; uniform vec2 paneGrid;':''}
       ${top?'varying float topFace;':''}
       `+shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n'+weatherShaders[kind]+(floor?settled:''))
   }
 })
 return leaves
}

// Draw every little weather element in a single instanced pass. Coordinates
// wrap in world space, so turning the camera or pausing keeps them in place.
function drifting(scene,uniforms){
 const geometry=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
 let state=87262
 const rnd=()=>((state=Math.imul(state,16807)>>>0)/4294967296)
 const seeds=Float32Array.from({length:4*1260},rnd)
 geometry.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4))
 const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms,
   vertexShader:`
    attribute vec4 seed;
    uniform float season, night, clockTime;
    varying vec2 p;
    varying vec4 tint;
    void main(){
      float t=clockTime;
      float phase=seed.w*300.;
      float a=t*(.79+seed.z)+phase;
      float size;
      vec3 col;
      float speed;
      float breadth=.64+.34*sin(phase+2.*t);
      vec3 drift=vec3(.79*t+.88*sin(a),0.,.38*t+.38*cos(a));
      if(season<.5){
        col=mix(vec3(.981,.43,.63),vec3(1.,.961,.969),seed.x);
        size=.127; speed=.76;
      }else if(season<1.5){
        col=mix(vec3(1.,.947,.717),vec3(.947,1.,.456),night);
        drift=vec3(.73*sin(a*1.53),.32*sin(a),.68*cos(a*1.1));
        size=.098+.083*night; speed=0.; breadth=1.;
      }else if(season<2.5){
        col=mix(vec3(.94,.285,.037),vec3(1.,.807,.19),seed.y);
        size=.196; speed=1.;
      }else{
        col=vec3(.97,.99,1.); size=.087; speed=1.67; breadth=1.;
        drift=vec3(.48*t+.36*sin(a),0.,.57*t+.21*cos(a));
      }
      vec3 wp=vec3(seed.x*42.,seed.y*13.,seed.z*42.)+drift;
      wp.xz=mod(wp.xz-cameraPosition.xz+21.,42.)+cameraPosition.xz-21.;
      wp.y=mod(wp.y-t*speed*(.72+.43*seed.w),13.);
      if(season>.5&&season<1.5)wp.y*=.38;
      float r=distance(wp,cameraPosition);
      vec4 view=viewMatrix*vec4(wp,1.);
      float angle=t*(1.+seed.x)*1.6+phase;
      vec2 offset=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*(position.xy*vec2(1.,breadth));
      view.xy+=offset*size*(.66+.91*seed.w);
      p=uv*2.-1.;
      float alpha=smoothstep(1.28,3.9,r)*(1.-smoothstep(14.,21.,r))*smoothstep(.18,.93,wp.y);
      if(season>.5&&season<1.5)alpha*=.4+.39*sin(a)+.19*night;
      tint=vec4(col,alpha);
      gl_Position=projectionMatrix*view;
    }`,
   fragmentShader:`
    varying vec4 tint;
    varying vec2 p;
    uniform float season;
    void main(){
      float r=length(p);
      vec4 color=tint;
      if(season<.5){
         r=length(vec2(p.x,p.y*(1.25-.40*p.x)))+.26*smoothstep(.32,.95,p.x)*exp(-15.*abs(p.y));
      }else if(season>1.5&&season<2.5){
         r=abs(p.y)+p.x*p.x;
         color.g+=.119*(1.-smoothstep(.01,.094,abs(p.y)));
      }else if(season<1.5){
         color.a*=exp(-3.89*r*r);
      }
      color.a*=1.-smoothstep(.57,1.,r);
      gl_FragColor=color;
    }`
 })
 const mesh=new T.Mesh(geometry,mat)
 mesh.frustumCulled=false
 mesh.renderOrder=5
 scene.add(mesh)
 return (alt,mode)=>{
   mesh.visible=alt<21
   geometry.instanceCount=Math.round([266,126,182,1260][season]*(mode==='fast'?.63:1))
 }
}

// Read the existing lamp heads once, keeping these effects aligned with
// the street furniture without hundreds of point lights.
function lampGlows(scene,uniforms,plots){
 const lamps=[],matrix=new T.Matrix4()
 for(const mesh of scene.children){
   if(!mesh.isInstancedMesh||!mesh.material.isMeshBasicMaterial||mesh.geometry.type!=='CylinderGeometry')continue
   for(let i=0;i<mesh.count;i++){
     mesh.getMatrixAt(i,matrix)
     const [x,y,z]=matrix.elements.slice(12)
     if(Math.abs(y-7.67)<.02)lamps.push(x,y,z)
   }
 }
 uniforms.siteLight={value:bakeLighting(plots,lamps)}
 if(!lamps.length)return ()=>{}
   const geometry=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry())
   geometry.setAttribute('centerPos',new T.InstancedBufferAttribute(new Float32Array(lamps),3))
   geometry.instanceCount=lamps.length/3
   const material=new T.ShaderMaterial({
     uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
     vertexShader:`
       attribute vec3 centerPos;
       uniform float distanceFog;
       varying vec2 p;
       varying float fade;
       void main(){
        vec4 v=viewMatrix*vec4(centerPos,1.);
        float r=length(v.xyz);
        fade=exp(-pow(r*distanceFog,2.));
        p=uv*2.-1.;
        v.xy+=position.xy*(5.6+min(r*.029,6.));
        v.z+=.28;
        gl_Position=projectionMatrix*v;
       }`,
     fragmentShader:`
       uniform float night;
       varying vec2 p;
       varying float fade;
       void main(){
         float r=length(p);
         float strength=.48*exp(-4.7*r)+.53*exp(-17.*r);
         gl_FragColor=vec4(1.,.73,.32,strength*fade*night*(1.-smoothstep(.8,1.,r)));
       }`
   })
   const o=new T.Mesh(geometry,material)
   o.renderOrder=2
   scene.add(o)
   o.frustumCulled=false
   return ()=>{o.visible=darkness>0}
}

// Shader-based sky and glass use display RGB. Scene fog and Three.js lights
// use linear colors instead, so convert the horizon to sRGB only for the sky.
const palettes=[
 [0xd8eaf6,0x5faee7,0x2465bd,0xfff0da,0xfffaff,0xbbd0f2,2.43,1.77],
 [0xbfdff6,0x439be4,0x1356a9,0xfff6e5,0xecfaff,0xbdd0ef,2.62,1.61],
 [0xffe0bc,0x85b2e2,0x3062ad,0xffd499,0xfff1eb,0xbecafa,2.82,1.77],
 [0xe3edf8,0xaccbe5,0x6592ca,0xfceee8,0xf5fdff,0xbcd9ff,1.85,1.94],
 [0x354a74,0x13295d,0x070e28,0xb0cfff,0x8babfd,0x7087bf,.57,.59]
]
const nightColors=palettes[4],temp=new T.Color()
function mix(target,i){
 return target.setHex(palettes[season][i]).lerp(temp.setHex(nightColors[i]),darkness)
}
export function createClimate({scene,light,glass,base,maps,skins,wings,canvas,plots=[],sunlight}){
 const hemi=scene.children.find(o=>o.isHemisphereLight)
 const sky=scene.children.find(o=>o.material?.fragmentShader===skyShader).material
 const shared={
   night:{value:darkness},season:{value:season},winter:{value:+(season===3)},
   distanceFog:{value:scene.fog.density},clockTime:{value:0},
   horizon:{value:new T.Color()},middle:{value:new T.Color()},zenith:{value:new T.Color()},
   cloudField:sky.uniforms.tex,groundCover:{value:litterMask(canvas)},
   sunPosition:{value:sunPosition},sunMask:{value:sunlight.texture}
 }
 Object.assign(sky.uniforms,shared)
 Object.assign(glass.uniforms,shared)
 const leaves=seasonalMaterials(scene,base,maps,skins,shared)
 const flowers=scene.children.find(o=>o.material?.userData.flowers)?.material
 const lamps=lampGlows(scene,shared,plots),weather=drifting(scene,shared)
 const fill=new T.PointLight(0xffe0b6,0,7.5,2)
 const bounce=new T.DirectionalLight(0xfff2e1,0)
 bounce.position.set(.17,.14,1)
 scene.add(fill,bounce)
 let lastSeason=-1,lastDark=-1
 return {update(x,z,time,alt,dt,mode,camera){
   shared.clockTime.value=time
   shared.distanceFog.value=scene.fog.density
   if(season!==lastSeason||darkness!==lastDark){
     lastSeason=season;lastDark=darkness
     shared.night.value=darkness;shared.season.value=season
     shared.winter.value=+(season===3)
     mix(scene.fog.color,0)
     shared.horizon.value.copy(scene.fog.color).convertLinearToSRGB()
     mix(shared.middle.value,1).convertLinearToSRGB()
     mix(shared.zenith.value,2).convertLinearToSRGB()
     mix(light.color,3);mix(hemi.color,4);mix(hemi.groundColor,5)
     light.intensity=T.MathUtils.lerp(palettes[season][6],nightColors[6],darkness)
     hemi.intensity=T.MathUtils.lerp(palettes[season][7]*.94,nightColors[7],darkness)
     bounce.intensity=.96*(1-darkness)
     light.shadow.intensity=1-.64*darkness
     wings.visible=darkness<.57&&season!==3
     if(flowers)flowers.visible=season!==3
     for(const mat of leaves){
       const bloom=season===0&&mat.userData.plant==='blossom'
       mat.emissive.setHex(bloom?0x673546:season===2?0x402012:season===3?0x15233e:0x102411)
       mat.emissive.multiplyScalar(1-darkness*.88)
     }
     lamps()
   }
   weather(alt,mode)
   const dx=camera?camera.position.x-x:0,dz=camera?camera.position.z-z:1
   const length=Math.max(.1,Math.hypot(dx,dz))
   fill.position.set(x+dx/length*2.08,Math.max(alt-2.8,2.93),z+dz/length*2.08)
   fill.intensity=alt>13?0:.55+darkness*5.05
 }}
}
