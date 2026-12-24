import * as T from 'three'

// Direction from a point on the campus to the sun. Ground shadows move
// north and east, away from it, by this many metres per metre of height.
export const shadowX=1.25,shadowZ=.62
export const sunPosition=new T.Vector3(-shadowX,1,-shadowZ)

// Bake the silhouettes of the actual buildings and trees once. The campus
// is flat enough for a single-channel mask on the roads and sports fields.
// Local depth shadows handle steps, balconies and the vertical surfaces.
export function bakeSunlight(scene,renderer,low){
 const scale=low||renderer.capabilities.maxTextureSize<3584?2:4
 const target=new T.WebGLRenderTarget(896*scale,512*scale,{
  depthBuffer:false,format:T.RedFormat,type:T.UnsignedByteType,
  generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter
 })
 const materials=new Map(),restore=[]
 function silhouette(source){
  const leaf=source.alphaTest>0?source.map:null
  if(!materials.has(leaf))materials.set(leaf,new T.ShaderMaterial({
   uniforms:{slope:{value:new T.Vector2(shadowX,shadowZ)},cutout:{value:leaf},threshold:{value:source.alphaTest}},
   side:T.DoubleSide,depthTest:false,depthWrite:false,
   vertexShader:`
    uniform vec2 slope;
    varying vec2 tex;
    varying float height;
    void main(){
     vec4 p=vec4(position,1.);
     #ifdef USE_INSTANCING
       p=instanceMatrix*p;
     #endif
     p=modelMatrix*p;
     tex=uv;
     height=p.y;
     vec2 ground=p.xz+slope*(p.y-.04);
     gl_Position=vec4(ground/vec2(448.,256.)+vec2(0.,.25),0.,1.);
    }`,
   fragmentShader:`
    uniform sampler2D cutout;
    uniform float threshold;
    varying vec2 tex;
    varying float height;
    void main(){
     if(height<.13)discard;
     ${leaf?'if(texture2D(cutout,tex).a<threshold)discard;':''}
     gl_FragColor=vec4(1.);
    }`
  }))
  return materials.get(leaf)
 }
 const prev=renderer.getRenderTarget(),shadow=renderer.shadowMap
 const enabled=shadow.enabled,needsUpdate=shadow.needsUpdate
 const clear=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha()
 try{
  scene.traverse(o=>{
   if(!o.isMesh)return
   restore.push([o,o.material,o.visible,o.frustumCulled])
   o.visible=o.castShadow&&o.visible
   if(o.visible){
    o.material=silhouette(o.material)
    o.frustumCulled=false
   }
  })
  shadow.enabled=false
  renderer.setRenderTarget(target)
  renderer.setClearColor(0,0)
  renderer.render(scene,new T.OrthographicCamera())
 }finally{
  for(const [o,material,visible,cull] of restore){
   o.material=material;o.visible=visible;o.frustumCulled=cull
  }
  renderer.setRenderTarget(prev)
  renderer.setClearColor(clear,alpha)
  shadow.enabled=enabled;shadow.needsUpdate=needsUpdate
  for(const mat of materials.values())mat.dispose()
 }
 return target
}

// The local PCF map already shades nearby surfaces. Outside its footprint,
// or in performance mode, use the baked penumbra instead. No double darkening.
export const groundShade=`
 if(night<.999){
  vec2 sunUV=climatePos.xz*vec2(1./896.,1./512.)+vec2(.5,.625);
  // A short world-space filter keeps distant silhouettes soft at every
  // quality setting, while the nearby PCF map preserves architectural detail.
  vec2 penumbra=vec2(.32/896.,.32/512.);
  float shade=texture2D(sunMask,sunUV).r*.4;
  shade+=texture2D(sunMask,sunUV+vec2(penumbra.x,0.)).r*.15;
  shade+=texture2D(sunMask,sunUV-vec2(penumbra.x,0.)).r*.15;
  shade+=texture2D(sunMask,sunUV+vec2(0.,penumbra.y)).r*.15;
  shade+=texture2D(sunMask,sunUV-vec2(0.,penumbra.y)).r*.15;
  // Sky light still reaches a sun shadow. Reduce the ground bounce gently
  // so the shaded side reads clearly without turning the paving black.
  reflectedLight.indirectDiffuse*=1.-shade*(1.-night)*.13;
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
   vec3 local=vDirectionalShadowCoord[0].xyz/vDirectionalShadowCoord[0].w;
   if(all(greaterThanEqual(local,vec3(0.)))&&all(lessThanEqual(local,vec3(1.)))) shade=0.;
  #endif
  reflectedLight.directDiffuse*=1.-shade*(1.-night)*.97;
 }`

