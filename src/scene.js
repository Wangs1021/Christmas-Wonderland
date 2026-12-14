import * as T from 'three'
import {gsap} from 'gsap'
import {makePine} from './pine.js'
import {makeWorld,studio} from './world.js'
import {makeParticles, makeBursts} from './particles.js'
import {makeDecor} from './decor.js'
import {makePost} from './post.js'
import {keys,clamp} from './config.js'

export function makeScene(canvas,s,music){
  const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance'})
  const gl=renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info')
  const software=info&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
  const low=software||navigator.hardwareConcurrency<=4||matchMedia('(pointer:coarse)').matches
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(36,1,.1,140)
  scene.add(camera)
  const mirror=new T.WebGLRenderTarget(360,210)
  scene.environment=studio(renderer);scene.environmentIntensity=.8
  const world=makeWorld(scene,mirror)
  const post=makePost(renderer,scene,camera,mirror,world)
  const tree=new T.Group();scene.add(tree)
  const pine=makePine(tree,low)
  const light=(x,y,z,color,intensity)=>{
    const l=new T.DirectionalLight(color,intensity);l.position.set(x,y,z);scene.add(l);return l
  }
  const key=light(-4,8,6,0xffecd2,2.35),rim=light(5,6,-4,0xacdcff,2.1)
  const hemi=new T.HemisphereLight(0xfff8e9,0x859ab0,1.25);scene.add(hemi)
  const p=Object.fromEntries(keys.map(k=>[k,new T.Color(s[k])]))
  const fx={formed:0,lit:1.2,cosmic:0,energy:0,flow:new T.Vector2(),cursor:new T.Vector2(0,0),force:0,rot:0}
  const decor=makeDecor(tree,camera,s,p)
  const particles=makeParticles(scene,tree,low),bursts=makeBursts(scene)
  let t=0,old,frames=0,elapsed=0,moving=0,beats=0,quality=low?0:1,scale=low?1:1.45
  let camAngle=s.angle,zoom=s.zoom,sway=0,rh=1
  function resize(){
    camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
    const maxPixels=software?830000:low?1400000:3000000
    const dpr=Math.min(scale,Math.sqrt(maxPixels/innerWidth/innerHeight))
    renderer.setPixelRatio(dpr);renderer.setSize(innerWidth,innerHeight)
    post.resize(canvas.width,canvas.height,quality)
    rh=canvas.height
  }
  resize();addEventListener('resize',resize)
  let gathering=null
  function form(value,duration=value?1.68:1.13,again=false){
    gathering?.kill()
    gathering=gsap.timeline().to(fx,{formed:value,duration,ease:'power2.inOut'})
    if(again)gathering.to(fx,{formed:1,duration:1.65,ease:'power2.inOut'},'+=.52')
  }
  function fire(){
    const pos=decor.peak
    bursts.emit(pos,p.particle,0);bursts.emit(pos,p.light,2)
    for(const i of [-1,1])gsap.delayedCall(.25+Math.random()*.45,()=>bursts.emit(pos.clone().add(new T.Vector3(3.53*i,-1.75+Math.random(),-1)),p.gold))
  }
  function heart(){bursts.emit(new T.Vector3(0,4.8,3.18),0xff406d,1);fire()}
  function setColor(key,immediate=false){
    gsap.to(p[key],{...new T.Color(s[key]),duration:immediate?.06:1.12,ease:'sine.inOut',overwrite:true})
  }
  function recolor(){keys.forEach(k=>setColor(k))}
  function animate(now){
    const raw=old?(now-old)/1000:1/60,dt=Math.min(raw,.096);old=now
    t+=dt;fx.flow.multiplyScalar(Math.exp(-dt*4));fx.force*=Math.exp(-dt*1.38)
    const sample=music.sample()
    fx.energy+=((s.beat?sample.energy:0)-fx.energy)*.31
    if(s.beat&&sample.beat&&++beats%10===0)bursts.emit(new T.Vector3((Math.random()-.5)*10,4.8+Math.random()*3,0),p.gold)
    const smooth=1-Math.exp(-dt*6)
    fx.cosmic+=((s.theme===6?1:0)-fx.cosmic)*smooth
    camAngle+=(s.angle-camAngle)*smooth;zoom+=(s.zoom-zoom)*smooth
    sway+=((s.view==='cinema'?1:0)-sway)*smooth
    const angle=T.MathUtils.degToRad(camAngle+sway*(8+11*Math.sin(t*.25)))
    const h=s.height*.01,w=s.width*.01
    tree.scale.set(w,h,w)
    const narrow=Math.min(1,camera.aspect/.603)
    const center=4.105*h
    const distance=21.22*h**.68/narrow*100/zoom*(1+sway*(.1*Math.cos(t*.35)-.08))
    camera.position.set(0,center+distance*Math.sin(angle),distance*Math.cos(angle))
    camera.lookAt(0,center,0);camera.updateMatrixWorld()
    const spin=s.view==='free'?0:s.view==='cinema'?.155+.086*Math.sin(.34*t):.125
    fx.rot+=dt*(s.spin*.005+spin)
    tree.rotation.y+= (fx.rot-tree.rotation.y)*(1-Math.exp(-dt*13));tree.updateMatrixWorld()
    world.update(t,p,s,fx.formed)
    particles(dt,t,s,p,fx,rh,quality);bursts.tick(dt,rh)
    pine.update(t,p.pine,s.density/100,fx.formed,fx.lit,fx.cosmic)
    decor.update(dt,t,fx)
    const intensity=clamp(fx.lit+.14,.09,1)
    key.intensity=1.45*intensity;rim.intensity=1.54*intensity;hemi.intensity=1.24*intensity;scene.environmentIntensity=.6*intensity
    post.draw(center)
    if(!gathering)form(1,2.16)
    // Adjust slowly with hysteresis. Avoid reacting to shader compilation and background tabs.
    if(t>3&&raw<.35&&!document.hidden){
      elapsed+=raw;frames++
      if(elapsed>2.5){
        const fps=frames/elapsed
        if(fps<39&&scale>.75){scale=Math.max(.75,scale-.19);quality=scale>.95&&!low?1:0;resize();moving=0}
        else if(fps>57&&!low&&scale<1.45&&++moving>=4){scale=Math.min(1.45,scale+.13);quality=scale>.95?1:0;resize();moving=0}
        frames=0;elapsed=0
      }
    }
  }
  renderer.setAnimationLoop(animate)
  return {renderer,fx,tree,scene,camera,decor,p,form,fire,heart,setColor,recolor,bursts,
    draw:()=>post.draw(4.105*s.height/100),
    cursor(x,y){
      const nx=2*x/innerWidth-1,ny=1-2*y/innerHeight
      fx.flow.set(nx-fx.cursor.x,ny-fx.cursor.y).clampLength(0,.085)
      fx.cursor.set(nx,ny);fx.force=1
    },
    project(v){const q=v.clone().project(camera);return [(q.x+1)*innerWidth/2,(1-q.y)*innerHeight/2]}
  }
}
