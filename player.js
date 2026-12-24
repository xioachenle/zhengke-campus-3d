import * as T from 'three'
import {shadowX,shadowZ} from './sunlight.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import model from './figurine/player.glb'

const {sin, cos, sqrt, PI} = Math
const {clamp, smoothstep, lerp, damp} = T.MathUtils

// The large campus shadow map only redraws occasionally. Give the character
// an independent, foot-sized contact shadow that follows every step.
function contactShadow() {
  const size = 64, pixels = new Uint8Array(size*size*4)
  for (let y=0; y<size; y++) for (let x=0; x<size; x++) {
    const u = (x+.5)/size*2-1, v = (y+.5)/size*2-1
    const alpha = Math.max(0, 1-u*u-v*v)
    pixels.set([255,255,255,Math.round(255*alpha*alpha)], (y*size+x)*4)
  }
  const map = new T.DataTexture(pixels,size,size)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  const shadow = new T.Mesh(new T.PlaneGeometry(1.42,1.12), new T.MeshBasicMaterial({
    map, color:0x171a2c, transparent:true, depthWrite:false, toneMapped:false
  }))
  shadow.rotation.x = -PI/2
  return shadow
}

// Project the actual skinned silhouette into a tiny light-space texture.
// A separate pass avoids redrawing the campus shadow atlas for every step.
function movingShadow(scene,actor){
  const mask=new T.WebGLRenderTarget(160,160,{depthBuffer:false})
  const white=new T.MeshBasicMaterial({depthTest:false,depthWrite:false,side:T.DoubleSide})
  const camera=new T.OrthographicCamera(-2.5,2.5,2.5,-2.5,.01,12)
  camera.rotation.x=-PI/2
  const shear=new T.Matrix4().makeShear(0,0,0,0,shadowX,-shadowZ)
  shear.setPosition(6*shadowX,-6*shadowZ,0)
  camera.projectionMatrix.multiply(shear)
  const mat=new T.ShaderMaterial({
    uniforms:{mask:{value:mask.texture},strength:{value:.32}},
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 t;void main(){t=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 t;uniform sampler2D mask;uniform float strength;
      void main(){
        float a=0.;
        for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)
          a+=texture2D(mask,t+vec2(float(x),float(y))*.006).r;
        gl_FragColor=vec4(.065,.085,.163,a*strength/9.);
      }`
  })
  const plane=new T.Mesh(new T.PlaneGeometry(5,5),mat)
  plane.rotation.x=-PI/2
  scene.add(plane)
  const actors=new T.Scene()
  actors.add(actor)
  scene.add(actors)
  const oldColor=new T.Color()
  return (renderer,lift,night,enabled)=>{
    plane.visible=actor.visible&&enabled
    if(!plane.visible)return
    const p=actor.position
    plane.position.set(p.x+shadowX,p.y-lift+.004,p.z+shadowZ)
    camera.position.copy(plane.position);camera.position.y+=6
    mat.uniforms.strength.value=night?.17:.32
    const target=renderer.getRenderTarget(),alpha=renderer.getClearAlpha()
    renderer.getClearColor(oldColor)
    const refresh=renderer.shadowMap.needsUpdate
    renderer.shadowMap.needsUpdate=false
    renderer.setRenderTarget(mask)
    renderer.setClearColor(0,0)
    actors.overrideMaterial=white
    renderer.render(actors,camera)
    actors.overrideMaterial=null
    renderer.setRenderTarget(target)
    renderer.setClearColor(oldColor,alpha)
    renderer.shadowMap.needsUpdate=refresh
  }
}

function characterMaterial(shader) {
  // Keep the clothing's baked occlusion while adding a broad portrait fill.
  // This scales with albedo so the black spectacle rims stay dark at night.
  shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
    #include <emissivemap_fragment>
    float rim = pow(1.0-clamp(dot(normal,normalize(vViewPosition)),0.0,1.0),3.0);
    totalEmissiveRadiance += diffuseColor.rgb * (0.31 + vec3(0.44,0.55,0.75)*rim);
  `)
}

function leg(rig, side) {
  return {
    thigh:rig['Thigh'+side], shin:rig['Shin'+side], foot:rig['Foot'+side],
    tilt:0, height:0, reach:0
  }
}

// Stride in the local YZ plane. The heel and toe have separate pivots during
// the loaded portion of the cycle. The returning foot clears the pavement.
function stride(leg, phase, amount, run, jump, side) {
  const t = phase*2
  const swing = Math.max(0,t-1)
  const stride = amount * (.27+.118*run)
  const reach = t<=1 ? 1-2*t : -cos(PI*swing)
  const angle = t<=1
    ? -.145*(1-smoothstep(t,0,.3)) + .36*smoothstep(t,.62,1)
    : .36+.47*sin(swing*PI) - .505*smoothstep(swing,.26,1)
  leg.tilt = lerp(angle*amount,side>0 ? .55 : -.18,jump)
  leg.reach = lerp(stride*reach,-side*.285,jump)
  leg.height = .268*cos(leg.tilt) + (leg.tilt>0 ? .545 : -.316)*sin(leg.tilt)
    + amount*(.105+.078*run)*sin(swing*PI) + jump*.087
  return leg.height + sqrt(.692**2 - leg.reach**2)
}

function bend(leg,hip) {
  const y = hip-leg.height, z = leg.reach
  const knee = Math.acos(clamp((y*y+z*z-.37**2-.322**2)/(2*.37*.322),-1,1))
  const thigh = Math.atan2(z,y) + Math.atan2(.322*sin(knee),.37+.322*cos(knee))
  leg.thigh.rotation.x = -thigh
  leg.shin.rotation.x = knee
  leg.foot.rotation.x = leg.tilt + thigh - knee
}

// root is placed at the soles and faces +Z. Use metres, seconds, and speed
// in m/s. Passing the jump height keeps the contact shadow on the ground.
export async function createPlayer(scene) {
  const {scene:root} = await new GLTFLoader().parseAsync(model.buffer,'')
  root.name = '灭建国'
  const rig = {}
  root.traverse(part=>{
    rig[part.name] = part
    if(!part.isMesh) return
    part.castShadow = false
    part.receiveShadow = true
    part.material.onBeforeCompile = characterMaterial
  })
  const shadow = contactShadow()
  root.add(shadow)
  const project=movingShadow(scene,root)
  const a = leg(rig,'A'), b = leg(rig,'B')
  const inv = new T.Quaternion()
  let phase=0, time=0, movement=0, running=0, jump=0

  function update(dt, speed=0, airborne=0, pose=0) {
    const velocity = Math.abs(speed)
    const flying = Boolean(airborne)
    const lift = typeof airborne==='number' ? airborne : 0
    const peace = pose===2
    const step = clamp(dt,0,.1)
    time += step
    shadow.visible = !flying || lift>0
    shadow.position.set(0,.006-lift,.055)
    shadow.material.opacity = .56/(1+lift*2)
    shadow.scale.setScalar(1+.38*lift)

    if(pose) {
      movement = running = jump = 0
    } else {
      movement = damp(movement, smoothstep(velocity,0,2.9), 14, step)
      running = damp(running, smoothstep(velocity,5,11), 10, step)
      jump = damp(jump, flying ? 1 : 0, flying ? 17 : 25, step)
      phase = (phase + step*movement*(1.23+.76*running)*(1-jump*.89))%1
    }
    const breath = sin(time*2.42)
    const sway = sin(phase*PI*2)*movement
    const swing = cos(phase*PI*2)*movement
    const maxA = stride(a,phase,movement,running,jump,-1)
    const maxB = stride(b,(phase+.5)%1,movement,running,jump,1)
    const hip = Math.min(.953-.006*movement-(.03+.041*running)*swing*swing,maxA,maxB)
    rig.Hip.position.set(0,hip*.5,0)
    bend(a,hip)
    bend(b,hip)

    rig.Body.rotation.set(.036*movement+.052*running-.065*jump, -.113*swing,
      .049*sway+(peace ? -.055 : 0))
    rig.Body.scale.y = 1+.006*breath
    rig.Head.rotation.set(-.03+.012*breath+.04*running+.033*sway,
      -.14+.092*swing+(pose ? 0 : .111*sin(time*.85)), (peace ? .193 : -.045)+.018*sway)

    // The cup stays in one hand when moving. Counter-rotate at the elbow so
    // it remains upright as the upper arm swings. At rest both hands meet.
    const apart = peace ? 1 : Math.max(movement,jump)
    const arm = rig.ArmA, fore = rig.ForeA
    arm.rotation.set(peace ? -.14 : .44*movement+.54*swing-.37*jump, 0,
      peace ? -1.05 : -.18*apart-.63*jump)
    fore.rotation.set(peace ? -1.19 : (.89*movement-.39*running+.54*swing)*(1-jump)-.31*jump,
      peace ? -.93 : -1.03*apart-.28*jump, 0)
    if(peace) {
      rig.Palm.rotation.set(-.11,.11,.14+.04*breath)
      rig.Palm.quaternion.premultiply(inv.copy(fore.quaternion).invert())
    }
    fore.quaternion.premultiply(inv.copy(arm.quaternion).invert())
    rig.Fist.visible = !peace
    rig.Victory.visible = peace
    rig.ArmB.rotation.set(.14*apart-.31*swing,0,.086*apart)
    rig.ForeB.rotation.set(-.03*apart-.055*swing,.57*apart+.043*sway,0)
    rig.ForeB.quaternion.premultiply(inv.copy(rig.ArmB.quaternion).invert())
  }
  update(0)
  function shade(renderer,altitude,night,enabled){
    const visible=shadow.visible
    shadow.visible=false
    project(renderer,altitude,night,enabled)
    shadow.visible=visible
  }
  return {root,update,shade,height:1.8}
}
